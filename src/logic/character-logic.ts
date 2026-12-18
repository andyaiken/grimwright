import { AlignmentType } from '../enums/alignment-type';
import type { Character } from '../models/character';
import { EffectType } from '../enums/effect-type';
import { ModifierType } from '../enums/modifier-type';
import { NightOrder } from '../data/night-order';
import { OrdenLogic } from './orden-logic';
import { RoleType } from '../enums/role-type';

import { Demons } from '../data/characters/demons';
import { Fabled } from '../data/characters/fabled';
import { Lorics } from '../data/characters/lorics';
import { Minions } from '../data/characters/minions';
import { Outsiders } from '../data/characters/outsiders';
import { Townsfolk } from '../data/characters/townsfolk';
import { Travellers } from '../data/characters/travellers';

// The user's homebrew character library; the app keeps this up to date, so lookups by ID find homebrew characters too
let homebrew: Character[] = [];

export class CharacterLogic {
	static setHomebrew = (characters: Character[]) => {
		homebrew = characters;
	};

	static getOfficialCharacters = () => {
		return [ ...Townsfolk, ...Outsiders, ...Minions, ...Demons, ...Travellers, ...Fabled, ...Lorics ];
	};

	static getHomebrewCharacters = () => {
		return homebrew;
	};

	// Official, then Orden (while its feature flag is on), then homebrew
	static getCharacters = () => {
		return [ ...CharacterLogic.getOfficialCharacters(), ...OrdenLogic.getCharacters(), ...homebrew ];
	};

	// Who wakes on the first night or on other nights, in order: the official order, with the Orden characters (while
	// their feature flag is on) after Demon info on the first night and first on other nights, then each homebrew character
	// placed after the entry it names (one whose entry is missing goes just before dawn)
	static getNightOrder = (firstNight: boolean): string[] => {
		const markers = new Set([ '_minion_info', '_demon_info', '_dawn' ]);
		const known = new Set(CharacterLogic.getOfficialCharacters().map(c => c.id));
		const order = (firstNight ? NightOrder.firstNight : NightOrder.otherNights)
			.filter(id => known.has(id) || markers.has(id));
		order.splice(firstNight ? order.indexOf('_demon_info') + 1 : 0, 0, ...OrdenLogic.getNightOrder(firstNight));

		let pending = homebrew.filter(c => !!(firstNight ? c.nightOrder?.firstNight : c.nightOrder?.otherNights));

		// Homebrew characters can wake after each other, so keep placing them while any can be placed
		let placed = true;
		while (placed && (pending.length > 0)) {
			placed = false;
			pending = pending.filter(c => {
				const after = (firstNight ? c.nightOrder?.firstNight : c.nightOrder?.otherNights) ?? '';
				const index = order.indexOf(after);
				if (index === -1) {
					return true;
				}
				order.splice(index + 1, 0, c.id);
				placed = true;
				return false;
			});
		}
		pending.forEach(c => {
			const dawn = order.indexOf('_dawn');
			order.splice(dawn === -1 ? order.length : dawn, 0, c.id);
		});

		return order;
	};

	// How a night order entry is shown, eg 'Minion info'
	static getNightOrderLabel = (entry: string) => {
		switch (entry) {
			case '_minion_info':
				return 'Minion info';
			case '_demon_info':
				return 'Demon info';
		}
		return CharacterLogic.getName(entry);
	};

	// Where to read about a character: the wiki page for an official one, the given page for a homebrew or Orden one.
	// Only web links are returned, so a pasted 'javascript:' URL can't run anything.
	// An official character's artwork, for their own alignment unless another is given (eg a Townsfolk turned evil);
	// a Traveller with no alignment given gets the neutral one. Null for homebrew characters, which have none
	static getImage = (character: Character, alignment?: AlignmentType | null): string | null => {
		// A game saves its own copy of each character, so one saved before artwork existed looks it up
		const images = character.images ?? (character.isHomebrew ? undefined : CharacterLogic.getOfficialCharacters().find(c => c.id === character.id)?.images) ?? [];
		if (images.length < 2) {
			return images[ 0 ] ?? null;
		}
		// Most have good then evil; Travellers have neutral, good, then evil
		const [ good, evil ] = images.slice(-2);
		const side = alignment ?? CharacterLogic.getAlignment(character.role);
		return side === AlignmentType.Evil ? evil : (side === AlignmentType.Good ? good : images[ 0 ]);
	};

	static getAlmanacLink = (character: Character): string | null => {
		if (character.isHomebrew || (character.almanac !== undefined)) {
			const url = character.almanac?.trim() ?? '';
			return /^https?:\/\//i.test(url) ? url : null;
		}
		// eg 'Hell’s Librarian' to Hell's_Librarian
		const page = character.name.replace(/[’‘]/g, '\'').replace(/ /g, '_');
		return `https://wiki.bloodontheclocktower.com/${encodeURIComponent(page).replace(/%27/g, '\'')}`;
	};

	// A character's name, or its ID if it isn't known
	static getName = (id: string) => {
		return CharacterLogic.getCharacters().find(c => c.id === id)?.name ?? id;
	};

	static getCharacter = (id: string): Character => {
		const character = CharacterLogic.getCharacters().find(c => c.id === id);
		if (!character) {
			throw new Error(`Unknown character: ${id}`);
		}
		return character;
	};

	static getAlignment = (role: RoleType): AlignmentType | null => {
		switch (role) {
			case RoleType.Townsfolk:
			case RoleType.Outsider:
				return AlignmentType.Good;
			case RoleType.Minion:
			case RoleType.Demon:
				return AlignmentType.Evil;
		}

		return null;
	};

	// The jinxes between characters in this set, each listed once (on the character that holds it)
	static getJinxes = (characters: Character[]) => {
		const jinxes: { character: Character, other: Character, text: string }[] = [];
		characters.forEach(character => {
			// Characters copied into games saved before jinxes existed don't have them, so fall back to the built-in data
			const list = character.jinxes ?? CharacterLogic.getCharacters().find(c => c.id === character.id)?.jinxes ?? [];
			list.forEach(jinx => {
				const other = characters.find(c => c.id === jinx.characterID);
				if (other && !jinxes.some(j => (j.character.id === character.id) && (j.other.id === other.id))) {
					jinxes.push({ character: character, other: other, text: jinx.text });
				}
			});
		});
		return jinxes;
	};

	// A character that secretly takes the place of another (eg the Drunk): during setup it believes it's some other character.
	// Players never pick one in the buffet modes; the Storyteller turns a pick into one instead
	static isHidden = (character: Character) => {
		return character.modifiers.some(m => (m.type === ModifierType.PlayerModifier) && (m.data.type === 'self') && (m.data.setup === 'yes')
			&& m.data.effects.some(e => e.type === EffectType.BelievesTheyAre));
	};

	static filterByRole = (characters: Character[], role: RoleType) => {
		return characters.filter(c => c.role === role);
	};

	// Fabled and Loric can be added by the Storyteller at any time
	static getFabledAndLoric = () => {
		return CharacterLogic.getCharacters().filter(c => (c.role === RoleType.Fabled) || (c.role === RoleType.Loric));
	};

	// Two-word names take their initials (FT); one-word names take their first two letters (Oj). A hyphen splits words.
	static getMonogram = (name: string): string => {
		const words = CharacterLogic.getMonogramWords(name);
		if (words.length === 0) {
			return '?';
		}
		if (words.length > 1) {
			return (words[ 0 ][ 0 ] + words[ 1 ][ 0 ]).toUpperCase();
		}
		const word = words[ 0 ];
		return word[ 0 ].toUpperCase() + (word[ 1 ] ?? '').toLowerCase();
	};

	// A monogram for each of these characters, keyed by ID. When two would match, the later one keeps its
	// first letter and takes the next letter of its name that gives a monogram nobody has (eg Butler Bu, Bureaucrat Br).
	static getMonograms = (characters: Character[]): Map<string, string> => {
		const monograms = new Map<string, string>();
		const used = new Set<string>();

		characters.forEach(c => {
			if (monograms.has(c.id)) {
				return;
			}

			let monogram = CharacterLogic.getMonogram(c.name);
			if (used.has(monogram)) {
				const letters = CharacterLogic.getMonogramWords(c.name).join('');
				// A character with no name yet (eg a new homebrew one) has no letters to try
				const first = (letters[ 0 ] ?? '').toUpperCase();
				const free = letters.slice(1).split('')
					.map(l => first + l.toLowerCase())
					.find(m => !used.has(m));
				monogram = free ?? monogram;
			}

			monograms.set(c.id, monogram);
			used.add(monogram);
		});

		return monograms;
	};

	static getMonogramWords = (name: string) => {
		return name.replace(/[^A-Za-z\s-]/g, '').split(/[\s-]+/).filter(w => w.length > 0);
	};

	static getPlural = (role: RoleType): string => {
		switch (role) {
			case RoleType.Townsfolk:
			case RoleType.Fabled:
				return `${role}`;
		}

		return `${role}s`;
	};
}
