import { AbilityStyle } from '../enums/ability-style';
import type { Character } from '../models/character';
import { HomebrewCharacterLogic } from './homebrew-character-logic';
import { ModifierType } from '../enums/modifier-type';

// Something about how an ability is worded that differs from how official abilities are written
export interface AbilityHint {
	id: string;
	text: string;
	// The ability with this put right, when it can be done for the author; they still have to ask for it
	fix: string | null;
	// The ability style to set, when that's what would put it right
	style?: AbilityStyle;
}

// A wording to swap for the one official abilities use, whole words only
const swaps: { id: string, from: RegExp, to: string | null, text: string }[] = [
	{ id: 'choose', from: /\b(pick|select)(s?)\b/gi, to: 'choose$2', text: 'Official abilities say “choose”, not “pick” or “select”.' },
	{ id: 'learn', from: /\byou (are told|find out|discover)\b/gi, to: 'you learn', text: 'Official abilities say “you learn”.' },
	{ id: 'first', from: /\b(your|the) first\b/gi, to: '$1 1st', text: 'Official abilities write “1st”, not “first”.' },
	{ id: 'alive', from: /\bliving (players?)\b/gi, to: 'alive $1', text: 'Official abilities say “alive player”, not “living player”.' },
	// The verb after it changes too (“he or she is” to “they are”), so this one is left to the author
	{ id: 'they', from: /\b(he or she|she or he|he\/she|s\/he)\b/gi, to: null, text: 'Official abilities say “they”.' },
	{ id: 'their', from: /\b(his or her|her or his|his\/her)\b/gi, to: 'their', text: 'Official abilities say “their”.' }
];

const numbers = [ 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine' ];
const roles = [ 'Townsfolk', 'Outsider', 'Minion', 'Demon', 'Traveller' ];

// Compares a homebrew character's ability with how official abilities are worded.
// The hints are only about style: nothing here says whether the ability is a good one
export class AbilityCheckLogic {
	static check = (character: Character): AbilityHint[] => {
		const ability = character.ability.trim();
		if (ability === '') {
			return [];
		}
		const hints: AbilityHint[] = [];
		const add = (id: string, text: string, fix: string | null = null) => hints.push({ id, text, fix: fix === ability ? null : fix });

		swaps.forEach(swap => {
			if (ability.search(swap.from) !== -1) {
				add(swap.id, swap.text, swap.to === null ? null : AbilityCheckLogic.keepCapital(ability, swap.from, swap.to));
			}
		});

		// 'two players' rather than '2 players'
		const spelled = new RegExp(`\\b(${numbers.join('|')})\\b(?= (alive |living |dead |good |evil |other )*(players?|characters?|Townsfolk|Outsiders?|Minions?|Demons?|nights?|days?|times?|votes?)\\b)`, 'gi');
		if (ability.search(spelled) !== -1) {
			add('digits', 'Official abilities write numbers as digits, eg “2 players”.', ability.replace(spelled, word => `${numbers.indexOf(word.toLowerCase()) + 1}`));
		}

		// 'demon' rather than 'Demon'
		const lower = new RegExp(`\\b(${roles.map(r => r.toLowerCase()).join('|')})(s?)\\b`, 'g');
		if (ability.search(lower) !== -1) {
			add('roles', 'Character types take a capital letter: Townsfolk, Outsider, Minion, Demon, Traveller.', ability.replace(lower, (_, role: string, plural: string) => `${role[ 0 ].toUpperCase()}${role.slice(1)}${plural}`));
		}

		if (/^[a-z]/.test(ability)) {
			add('capital', 'Abilities start with a capital letter.', `${ability[ 0 ].toUpperCase()}${ability.slice(1)}`);
		}
		if (!/[.!?\]]$/.test(ability)) {
			add('stop', 'Abilities end with a full stop.', `${ability}.`);
		}

		// A setup change belongs in square brackets, and in the Setup tab, where the bag can be changed to match
		const setup = /[+\-−]\s?\d+ (Outsiders?|Townsfolk|Minions?|Demons?)/i;
		const bracketed = /\[[^\]]*\]/g;
		const hasBagModifier = character.modifiers.some(m => m.type === ModifierType.BagModifier);
		if (setup.test(ability.replace(bracketed, ''))) {
			add('setup', hasBagModifier
				? 'A change to the bag is written in square brackets, eg [+1 Outsider]. The Setup tab already adds it to the script sheet, so it can come out of the ability.'
				: 'A change to the bag is written in square brackets, eg [+1 Outsider]. Add it in the Setup tab instead, and the bag is changed for you.');
		} else if (bracketed.test(ability) && hasBagModifier) {
			add('setup-twice', 'The Setup tab already adds the bag change to the script sheet in square brackets, so it will show twice.');
		}

		// An ability used every night that kills nearly always skips the first night
		if (/\beach night\b(?!\*)/i.test(ability) && /\b(dies?|kills?|killed)\b/i.test(ability)) {
			add('star', 'An ability that kills each night usually skips the first night: “Each night*”.', ability.replace(/\b(each night)\b(?!\*)/i, '$1*'));
		}

		// The ability style should say what the ability's opening words do
		const style = AbilityCheckLogic.getStyle(ability);
		if (style && (style !== character.abilityStyle)) {
			hints.push({
				id: 'style',
				text: character.abilityStyle ? `The ability reads as “${style}”, but its ability style is “${character.abilityStyle}”.` : `The ability reads as “${style}”, but no ability style is set.`,
				fix: null,
				style: style
			});
		}

		// An ability used at night needs the character to wake, or it never comes up in the night order
		const first = (style === AbilityStyle.FirstNight) || (style === AbilityStyle.EachNight);
		const other = (style === AbilityStyle.EachNight) || (style === AbilityStyle.EachNightStar);
		const missing = [
			...(first && !HomebrewCharacterLogic.wakes(character, true) ? [ 'First night' ] : []),
			...(other && !HomebrewCharacterLogic.wakes(character, false) ? [ 'Other nights' ] : [])
		];
		if (missing.length > 0) {
			add('wakes', `The ability is used at night, but the character doesn't wake: switch it on under ${missing.join(' and ')}.`);
		}

		if (ability.length > 200) {
			add('long', 'This is longer than nearly every official ability. Players read it across a table, so shorter is better.');
		}

		return hints;
	};

	// The ability with every wording that can be put right for the author put right
	static fixAll = (character: Character): string => {
		let current = character;
		// Each fix can change what the next one sees, so they're applied one at a time
		for (let n = 0; n < 20; n++) {
			const next = AbilityCheckLogic.check(current).find(h => h.fix !== null);
			if (!next || (next.fix === null)) {
				break;
			}
			current = { ...current, ability: next.fix };
		}
		return current.ability;
	};

	// The ability style an ability's opening words give away, if they do
	private static getStyle = (ability: string): AbilityStyle | null => {
		if (/^each night\*/i.test(ability)) {
			return AbilityStyle.EachNightStar;
		}
		if (/^each night\b/i.test(ability)) {
			return AbilityStyle.EachNight;
		}
		if (/^you start knowing\b/i.test(ability)) {
			return AbilityStyle.FirstNight;
		}
		if (/^once per game\b/i.test(ability)) {
			return AbilityStyle.OncePerGame;
		}
		return null;
	};

	// Swaps a wording, keeping a capital letter where the old wording started a sentence with one
	private static keepCapital = (ability: string, from: RegExp, to: string) => {
		return ability.replace(from, (match: string, ...groups: unknown[]) => {
			const captures = groups.filter(g => (typeof g === 'string') || (g === undefined)) as (string | undefined)[];
			const swapped = to.replace(/\$(\d)/g, (_, n: string) => captures[ Number(n) - 1 ] ?? '');
			return /^[A-Z]/.test(match) ? `${swapped[ 0 ].toUpperCase()}${swapped.slice(1)}` : swapped;
		});
	};
}
