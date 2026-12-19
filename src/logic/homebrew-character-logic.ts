import type { AnswerRule, CharacterChange, ChoiceOutcome, ShowPlayer } from '../models/show-player';
import type { BagModifier, PlayerModifier } from '../models/modifier';
import { AbilityStyle } from '../enums/ability-style';
import { BagAdjustmentType } from '../enums/bag-adjustment-type';
import type { Character } from '../models/character';
import { CharacterLogic } from './character-logic';
import { EffectType } from '../enums/effect-type';
import { Factory } from './factory';
import type { Game } from '../models/game';
import { ModifierType } from '../enums/modifier-type';
import { RoleType } from '../enums/role-type';
import type { Script } from '../models/script';
import { ScriptCheckLogic } from './script-check-logic';
import { ShowPlayerType } from '../enums/show-player-type';
import { Utility } from '../utils/utility';

// A homebrew character in the official script JSON format (script-schema.json in ThePandemoniumInstitute/botc-release)
export interface OfficialCharacter {
	id: string;
	name: string;
	team: string;
	ability: string;
	firstNight: number;
	firstNightReminder: string;
	otherNight: number;
	otherNightReminder: string;
	reminders: string[];
	setup: boolean;
	jinxes?: { id: string, reason: string }[];
}

const teams: Record<string, RoleType> = {
	townsfolk: RoleType.Townsfolk,
	outsider: RoleType.Outsider,
	minion: RoleType.Minion,
	demon: RoleType.Demon,
	traveller: RoleType.Traveller,
	traveler: RoleType.Traveller,
	fabled: RoleType.Fabled,
	loric: RoleType.Loric
};

export class HomebrewCharacterLogic {
	static nameLength = 30;
	static abilityLength = 250;
	static textLength = 250;

	// The official format allows only lowercase letters and digits in a character's ID
	static newID = () => Utility.guid().replace(/-/g, '');

	// An ID as the official format allows it; night order markers like '_demon_info' are left as they are
	static tidyID = (id: string) => id.startsWith('_') ? id : id.toLowerCase().replace(/[^a-z0-9]/g, '');

	// Every place a character refers to a character by ID: itself, its jinxes, its alerts, its script advice, where it wakes, and its bag changes
	static remapIDs = (character: Character, map: (id: string) => string): Character => {
		return {
			...character,
			id: map(character.id),
			jinxes: character.jinxes.map(j => ({ ...j, characterID: map(j.characterID) })),
			alerts: character.alerts?.map(a => a.subject.type === 'character' ? { ...a, subject: { ...a.subject, characterID: map(a.subject.characterID) } } : a),
			...(character.advice
				? { advice: character.advice.map(a => 'characterIDs' in a.condition ? { ...a, condition: { ...a.condition, characterIDs: a.condition.characterIDs.map(map) } } : a) }
				: {}),
			nightOrder: character.nightOrder
				? {
					firstNight: character.nightOrder.firstNight === null ? null : map(character.nightOrder.firstNight),
					otherNights: character.nightOrder.otherNights === null ? null : map(character.nightOrder.otherNights)
				}
				: character.nightOrder,
			modifiers: character.modifiers.map(m => m.type !== ModifierType.BagModifier
				? m
				: {
					...m,
					data: {
						...m.data,
						adjustments: m.data.adjustments.map(a => (a.type === BagAdjustmentType.AddCharacter) || (a.type === BagAdjustmentType.ReplaceRole)
							? { ...a, data: { ...a.data, characterID: map(a.data.characterID) } } as typeof a
							: a)
					}
				})
		};
	};

	static create = (): Character => {
		return Factory.createCharacter({
			id: HomebrewCharacterLogic.newID(),
			name: 'New Character',
			isHomebrew: true
		});
	};

	// #region Waking

	static wakes = (character: Character, firstNight: boolean) => {
		return HomebrewCharacterLogic.getWakeAfter(character, firstNight) !== null;
	};

	static getWakeAfter = (character: Character, firstNight: boolean): string | null => {
		return (firstNight ? character.nightOrder?.firstNight : character.nightOrder?.otherNights) ?? null;
	};

	// What the Storyteller does when the character wakes, in words (the official format's night reminder)
	static getWakeInstruction = (character: Character, firstNight: boolean): string => {
		return (firstNight ? character.wakesFirstNight : character.wakesOtherNights)
			.map(step => step.type === ShowPlayerType.StorytellerAction ? step.data.action : (step.note || step.text))
			.map(text => text.trim())
			.filter(text => text.length > 0)
			.join(' ');
	};

	static getSteps = (character: Character, firstNight: boolean) => {
		return firstNight ? character.wakesFirstNight : character.wakesOtherNights;
	};

	// Replaces what happens when the character wakes, keeping where it wakes
	static setSteps = (character: Character, firstNight: boolean, steps: ShowPlayer[]): Character => {
		return firstNight ? { ...character, wakesFirstNight: steps } : { ...character, wakesOtherNights: steps };
	};

	// The entries a character can wake after: the whole night order apart from itself and dawn
	static getWakeAfterOptions = (character: Character, firstNight: boolean): string[] => {
		return CharacterLogic.getNightOrder(firstNight).filter(id => (id !== character.id) && (id !== '_dawn'));
	};

	static setWakes = (character: Character, firstNight: boolean, wakes: boolean): Character => {
		if (!wakes) {
			return HomebrewCharacterLogic.setWake(character, firstNight, null, '');
		}
		// Starts as the last to wake before dawn
		const options = HomebrewCharacterLogic.getWakeAfterOptions(character, firstNight);
		return HomebrewCharacterLogic.setWake(character, firstNight, options[ options.length - 1 ], '');
	};

	// Keeps what happens when it wakes
	static setWakeAfter = (character: Character, firstNight: boolean, after: string | null): Character => {
		const nightOrder = { firstNight: character.nightOrder?.firstNight ?? null, otherNights: character.nightOrder?.otherNights ?? null };
		return { ...character, nightOrder: firstNight ? { ...nightOrder, firstNight: after } : { ...nightOrder, otherNights: after } };
	};

	// Sets the wake to one Storyteller instruction, eg from an imported character's night reminder
	static setWakeInstruction = (character: Character, firstNight: boolean, instruction: string): Character => {
		return HomebrewCharacterLogic.setWake(character, firstNight, HomebrewCharacterLogic.getWakeAfter(character, firstNight), instruction);
	};

	// Wakes after the given entry in the night order with one Storyteller instruction, or (given null) doesn't wake
	private static setWake = (character: Character, firstNight: boolean, after: string | null, instruction: string): Character => {
		const steps = after === null
			? []
			: [ Factory.createShowPlayerStorytellerAction({ id: `${character.id}_${firstNight ? 'first' : 'other'}`, action: instruction }) ];
		return HomebrewCharacterLogic.setSteps(HomebrewCharacterLogic.setWakeAfter(character, firstNight, after), firstNight, steps);
	};

	// #endregion

	// #region Reminders and setup

	static getReminders = (character: Character): PlayerModifier[] => {
		return character.modifiers.filter(m => m.type === ModifierType.PlayerModifier);
	};

	static addReminder = (character: Character): Character => {
		const reminder = Factory.createPlayerModifier({ id: Utility.guid(), label: '', type: 'assigned', text: '', max: null });
		return { ...character, modifiers: [ ...character.modifiers, reminder ] };
	};

	// A reminder's label is its whole text
	static updateReminder = (character: Character, id: string, text: string): Character => {
		return {
			...character,
			modifiers: character.modifiers.map(m => (m.id === id) && (m.type === ModifierType.PlayerModifier) ? { ...m, label: text, data: { ...m.data, text: text } } : m)
		};
	};

	// Takes the reminder away, along with every step that refers to it (on the character's own wakes,
	// and on the wakes of its other reminders) and every alert about the players marked with it
	static removeReminder = (character: Character, id: string): Character => {
		const clean = (steps: ShowPlayer[]) => steps.map(step => HomebrewCharacterLogic.removeStepReminder(step, id));
		return {
			...character,
			...(character.alerts ? { alerts: character.alerts.filter(a => !((a.subject.type === 'reminder') && (a.subject.modifierID === id))) } : {}),
			wakesFirstNight: clean(character.wakesFirstNight),
			wakesOtherNights: clean(character.wakesOtherNights),
			modifiers: character.modifiers
				.filter(m => m.id !== id)
				.map(m => m.type === ModifierType.PlayerModifier
					? { ...m, data: { ...m.data, effects: m.data.effects.map(e => e.type === EffectType.IsWoken ? { ...e, data: { ...e.data, show: clean(e.data.show) } } : e) } }
					: m)
		};
	};

	// A step with no reference to this reminder; a choice whose outcome placed it no longer has an outcome
	static removeStepReminder = (step: ShowPlayer, id: string): ShowPlayer => {
		const outcome = (o: ChoiceOutcome | null | undefined): ChoiceOutcome | null => {
			if (!o || (o.modifierID === id)) {
				return null;
			}
			return o.inOrder ? { ...o, inOrder: o.inOrder.filter(r => r !== id) } : o;
		};
		const change = (c: CharacterChange | null | undefined): CharacterChange | null =>
			(c?.type === 'swap_with_demon') && (c.modifierID === id) ? { ...c, modifierID: null } : (c ?? null);

		// A count of a reminder that's gone can't be worked out any more
		const answer = (rule: AnswerRule | null | undefined): AnswerRule | null =>
			(rule?.type === 'reminder_count') && (rule.modifierID === id) ? null : (rule ?? null);

		switch (step.type) {
			case ShowPlayerType.Prompt: {
				if (step.data?.fromReminder !== id) {
					return step;
				}
				const { fromReminder: _, ...rest } = step.data;
				return { ...step, data: rest.answer ? rest : null };
			}
			case ShowPlayerType.Number:
				return step.data?.answer ? { ...step, data: { answer: answer(step.data.answer) } } : step;
			case ShowPlayerType.Character:
				return step.data.fromReminder === id ? { ...step, data: { ...step.data, fromReminder: null } } : step;
			case ShowPlayerType.Player:
				return { ...step, data: { ...step.data, fromReminders: step.data.fromReminders.filter(r => r !== id) } };
			case ShowPlayerType.ChoosePlayers:
			case ShowPlayerType.ChooseCharacters:
				return { ...step, data: { ...step.data, outcome: outcome(step.data.outcome), change: change(step.data.change) } } as ShowPlayer;
			default:
				return step;
		}
	};

	static changesSetup = (character: Character) => {
		return character.modifiers.some(m => m.type === ModifierType.BagModifier);
	};

	// The change isn't codified: the Storyteller adjusts the bag by hand, as the ability says
	static setChangesSetup = (character: Character, value: boolean): Character => {
		const others = character.modifiers.filter(m => m.type !== ModifierType.BagModifier);
		const setup: BagModifier = Factory.createBagModifier({ id: `${character.id}_setup`, label: '', text: 'Changes setup: see the ability' });
		return { ...character, modifiers: value ? [ setup, ...others ] : others };
	};

	// #endregion

	// #region Jinxes

	static addJinx = (character: Character, otherID: string): Character => {
		return { ...character, jinxes: [ ...character.jinxes, Factory.createJinx({ characterID: otherID, text: '' }) ] };
	};

	static updateJinx = (character: Character, index: number, text: string): Character => {
		return { ...character, jinxes: character.jinxes.map((j, n) => n === index ? { ...j, text: text } : j) };
	};

	static removeJinx = (character: Character, index: number): Character => {
		return { ...character, jinxes: character.jinxes.filter((_, n) => n !== index) };
	};

	// Characters this one could have a jinx with: any but itself, and those it already has one with
	static getJinxOptions = (character: Character): Character[] => {
		return CharacterLogic.getCharacters().filter(c => (c.id !== character.id) && !character.jinxes.some(j => j.characterID === c.id));
	};

	// #endregion

	// #region Library

	static updateLibrary = (library: Character[], character: Character): Character[] => {
		return library.map(c => c.id === character.id ? character : c);
	};

	static removeFromLibrary = (library: Character[], id: string): Character[] => {
		return library.filter(c => c.id !== id);
	};

	static copyAsHomebrew = (character: Character): Character => {
		const id = HomebrewCharacterLogic.newID();
		const copy = HomebrewCharacterLogic.remapIDs(Utility.copy(character), existingID => existingID === character.id ? id : existingID);
		const suffix = ' (copy)';
		const name = (character.name.trim() || 'Unnamed character').slice(0, HomebrewCharacterLogic.nameLength - suffix.length);
		return { ...copy, name: `${name}${suffix}`, isHomebrew: true };
	};

	static getExport = (character: Character) => {
		const name = character.name.trim().slice(0, 50) || 'Unnamed character';
		const meta = {
			id: '_meta',
			name: name,
			...(character.isHomebrew ? { grimwright: { characters: [ HomebrewCharacterLogic.toDefinition(character) ] } } : {})
		};
		const entry = character.isHomebrew ? HomebrewCharacterLogic.toOfficial(character) : character.id;
		return {
			filename: `${Utility.toFilename(character.name, 'character')}.json`,
			json: JSON.stringify([ meta, entry ], null, '\t')
		};
	};

	// Where a character is used: a character can't be deleted while anything uses it
	static getUses = (character: Character, scripts: Script[], game: Game | null): string[] => {
		const uses = scripts.filter(s => [ ...s.characterIDs, ...(s.otherCharacterIDs ?? []) ].includes(character.id)).map(s => s.name || 'Unnamed script');
		const inGame = game && [
			...game.script.characterIDs,
			...game.players.flatMap(p => p.character ? [ p.character.id ] : []),
			...game.bag.map(c => c.id),
			...game.bluffs.map(c => c.id),
			...game.otherCharacters.map(c => c.id)
		].includes(character.id);
		return inGame ? [ ...uses, 'the current game' ] : uses;
	};

	// #endregion

	// #region Official format

	static toOfficial = (character: Character): OfficialCharacter => {
		const position = (firstNight: boolean) => {
			// The official format numbers each wake by its place in the night order
			const index = CharacterLogic.getNightOrder(firstNight).indexOf(character.id);
			return HomebrewCharacterLogic.wakes(character, firstNight) && (index !== -1) ? index + 1 : 0;
		};
		const team = Object.entries(teams).find(([ , role ]) => role === character.role)?.[ 0 ] ?? 'townsfolk';
		// Kept within the official format's limits, so other tools accept the file
		return {
			id: HomebrewCharacterLogic.tidyID(character.id),
			name: (character.name.trim() || 'Unnamed character').slice(0, 30),
			team: team,
			ability: character.ability.trim().slice(0, 250),
			firstNight: position(true),
			firstNightReminder: HomebrewCharacterLogic.getWakeInstruction(character, true).slice(0, 500),
			otherNight: position(false),
			otherNightReminder: HomebrewCharacterLogic.getWakeInstruction(character, false).slice(0, 500),
			reminders: HomebrewCharacterLogic.getReminders(character).map(r => r.label.trim().slice(0, 30)).filter(r => r.length > 0).slice(0, 20),
			setup: HomebrewCharacterLogic.changesSetup(character),
			...(character.jinxes.length > 0 ? { jinxes: character.jinxes.map(j => ({ id: HomebrewCharacterLogic.tidyID(j.characterID), reason: j.text.trim() })) } : {})
		};
	};

	// Whether an entry in a script file is a homebrew character (rather than an official one, which is a bare ID)
	static isOfficialCharacter = (entry: unknown): entry is Record<string, unknown> => {
		return (typeof entry === 'object') && (entry !== null) && (typeof (entry as { id?: unknown }).id === 'string') && ('ability' in entry);
	};

	// Reads a homebrew character from a script file, with the ID it should have in the library.
	// Its night positions are numbers in someone else's night order, so they're matched to ours as closely as possible.
	static fromOfficial = (entry: Record<string, unknown>, id: string): Character => {
		const text = (value: unknown, length: number) => typeof value === 'string' ? value.trim().slice(0, length) : '';
		const team = text(entry.team, 20).toLowerCase();
		let character = Factory.createCharacter({
			id: id,
			name: text(entry.name, HomebrewCharacterLogic.nameLength) || 'Unnamed character',
			role: teams[ team ] ?? RoleType.Townsfolk,
			ability: text(entry.ability, HomebrewCharacterLogic.abilityLength),
			isHomebrew: true
		});

		[ true, false ].forEach(firstNight => {
			const position = Number(firstNight ? entry.firstNight : entry.otherNight);
			if (!Number.isFinite(position) || (position <= 0)) {
				return;
			}
			const options = HomebrewCharacterLogic.getWakeAfterOptions(character, firstNight);
			const after = options[ Math.min(Math.max(Math.round(position) - 2, 0), options.length - 1) ];
			character = HomebrewCharacterLogic.setWake(character, firstNight, after, text(firstNight ? entry.firstNightReminder : entry.otherNightReminder, HomebrewCharacterLogic.textLength));
		});

		const reminders = [ ...(Array.isArray(entry.reminders) ? entry.reminders : []), ...(Array.isArray(entry.remindersGlobal) ? entry.remindersGlobal : []) ];
		reminders
			.map(r => text(r, HomebrewCharacterLogic.nameLength))
			.filter(r => r.length > 0)
			.forEach(r => {
				character = HomebrewCharacterLogic.addReminder(character);
				const added = character.modifiers[ character.modifiers.length - 1 ];
				character = HomebrewCharacterLogic.updateReminder(character, added.id, r);
			});

		if (entry.setup === true) {
			character = HomebrewCharacterLogic.setChangesSetup(character, true);
		}

		if (Array.isArray(entry.jinxes)) {
			character.jinxes = (entry.jinxes as unknown[])
				.filter((j): j is { id: string, reason?: unknown } => (typeof j === 'object') && (j !== null) && (typeof (j as { id?: unknown }).id === 'string'))
				.map(j => Factory.createJinx({ characterID: j.id, text: text(j.reason, HomebrewCharacterLogic.textLength) }));
		}

		return character;
	};

	// Grimwright's full definition of a character, for a shared script's _meta: everything the official format can't hold.
	// Its IDs are tidied to match the official entries.
	static toDefinition = (character: Character): Character => {
		return HomebrewCharacterLogic.remapIDs(Utility.copy(character), HomebrewCharacterLogic.tidyID);
	};

	// Takes the parts the official format can't hold from a shared full definition, if it looks like one of ours
	static applyDefinition = (character: Character, definition: unknown): Character => {
		const d = definition as Partial<Character> | null;
		const isList = (value: unknown) => Array.isArray(value);
		if (!d || (typeof d !== 'object') || !isList(d.wakesFirstNight) || !isList(d.wakesOtherNights) || !isList(d.modifiers) || !isList(d.jinxes)) {
			return character;
		}
		return {
			...character,
			almanac: typeof d.almanac === 'string' ? d.almanac : character.almanac,
			wakesFirstNight: d.wakesFirstNight!,
			wakesOtherNights: d.wakesOtherNights!,
			modifiers: d.modifiers!,
			jinxes: d.jinxes!,
			alerts: isList(d.alerts) ? d.alerts : character.alerts,
			nightOrder: d.nightOrder ?? character.nightOrder,
			...((d.buffet && (typeof d.buffet === 'object')) ? { buffet: d.buffet } : {}),
			...(Object.values(AbilityStyle).includes(d.abilityStyle as AbilityStyle) ? { abilityStyle: d.abilityStyle } : {}),
			...(ScriptCheckLogic.readTraits(d.traits) ? { traits: ScriptCheckLogic.readTraits(d.traits) } : {}),
			...(ScriptCheckLogic.readAdvice(d.advice)?.length ? { advice: ScriptCheckLogic.readAdvice(d.advice) } : {})
		};
	};

	// Whether two homebrew characters are the same, so an imported one can reuse the library's
	static isSame = (a: Character, b: Character) => {
		return (a.name === b.name) && (a.role === b.role) && (a.ability === b.ability);
	};

	// #endregion
}
