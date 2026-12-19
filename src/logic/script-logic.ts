import { HomebrewCharacterLogic, type OfficialCharacter } from './homebrew-character-logic';
import type { Character } from '../models/character';
import { CharacterLogic } from './character-logic';
import { Factory } from './factory';
import { OfficialDataLogic } from './official-data-logic';
import { OrdenLogic } from './orden-logic';
import { RoleType } from '../enums/role-type';
import type { Script } from '../models/script';
import { ScriptSource } from '../enums/script-source';
import { ScriptType } from '../enums/script-type';
import { ThirdPartyDataLogic } from './third-party-data-logic';
import { Utility } from '../utils/utility';

interface OfficialScriptMeta {
	id: '_meta';
	name: string;
	author?: string;
	almanac?: string;
	bootlegger?: string[];
	// Grimwright's full definitions of the script's homebrew characters: the official format can't hold their steps, effects
	// and bag changes, and other tools ignore extra fields here (though not on the characters themselves)
	grimwright?: { characters: Character[] };
}

export class ScriptLogic {
	// The roles a script can contain; Fabled and Loric are chosen per game
	static scriptRoles = [ RoleType.Townsfolk, RoleType.Outsider, RoleType.Minion, RoleType.Demon, RoleType.Traveller ];

	// The longest a custom rule can be
	static ruleLength = 500;

	static getScriptTypeForPlayerCount = (count: number): ScriptType | null => {
		if ((count === 5) || (count === 6)) {
			return ScriptType.Teensy;
		}

		if (count > 6) {
			return ScriptType.RavenswoodBluff;
		}

		return null;
	};

	// How many of each role a script usually has
	static getSuggestedCounts = (type: ScriptType): Partial<Record<RoleType, { min: number, max: number }>> => {
		switch (type) {
			case ScriptType.Teensy:
				return {
					[ RoleType.Townsfolk ]: { min: 6, max: 6 },
					[ RoleType.Outsider ]: { min: 2, max: 2 },
					[ RoleType.Minion ]: { min: 2, max: 2 },
					[ RoleType.Demon ]: { min: 1, max: 2 }
				};
			case ScriptType.RavenswoodBluff:
				return {
					[ RoleType.Townsfolk ]: { min: 13, max: 13 },
					[ RoleType.Outsider ]: { min: 4, max: 4 },
					[ RoleType.Minion ]: { min: 4, max: 4 },
					[ RoleType.Demon ]: { min: 4, max: 4 }
				};
		}
	};

	// The official scripts (from the official character data) and the third-party scripts, both loaded when the app starts,
	// and the Orden scripts while their feature flag is on
	static getBuiltInScripts = (): Script[] => {
		return [ ...OfficialDataLogic.getScripts(), ...ThirdPartyDataLogic.getScripts(), ...OrdenLogic.getScripts() ];
	};

	static getScripts = (homebrew: Script[]): Script[] => {
		return [ ...ScriptLogic.getBuiltInScripts(), ...homebrew ];
	};

	// Scripts sorted into official, third-party and homebrew, leaving out any group with none in it.
	// Official scripts keep their own order (Trouble Brewing first); the others are alphabetical
	static getGroups = (list: Script[]): { label: string, scripts: Script[] }[] => {
		const alphabetical = (source: ScriptSource) => list
			.filter(s => s.source === source)
			.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true }));
		return [
			{ label: 'Official scripts', scripts: list.filter(s => s.source === ScriptSource.Official) },
			{ label: 'Third-party scripts', scripts: alphabetical(ScriptSource.ThirdParty) },
			{ label: 'Homebrew scripts', scripts: alphabetical(ScriptSource.Homebrew) }
		].filter(g => g.scripts.length > 0);
	};

	// Whether a search matches a script: its name, its author, or the name of any character on it.
	// An empty search matches everything
	static matchesSearch = (script: Script, search: string) => {
		const term = ScriptLogic.normaliseSearch(search);
		if (!term) {
			return true;
		}
		return [ script.name, script.author ?? '', ...ScriptLogic.getCharacters(script).map(c => c.name) ]
			.some(text => ScriptLogic.normaliseSearch(text).includes(term));
	};

	// Lower case, without accents or extra spaces, so 'pixie' finds the Pixie
	static normaliseSearch = (text: string) => {
		return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
	};

	// A one-line description for a list of scripts: who wrote it, and whether it's a Teensyville script
	static getSummary = (script: Script) => {
		const parts = [ script.author?.trim() || 'No author given' ];
		if (script.type === ScriptType.Teensy) {
			parts.push(script.type);
		}
		return parts.join(' · ');
	};

	static allCharactersID = '_all_characters';

	// Every character a player could be, official and homebrew (no Travellers, Fabled or Loric), as a pool for the buffet modes.
	// It's built when needed, so it's never kept in the script library and always includes the latest homebrew
	static getAllCharactersScript = (): Script => {
		const roles = [ RoleType.Townsfolk, RoleType.Outsider, RoleType.Minion, RoleType.Demon ];
		return Factory.createScript({
			id: ScriptLogic.allCharactersID,
			name: 'All characters',
			source: ScriptSource.Official,
			author: 'Every official and homebrew character',
			characterIDs: CharacterLogic.getCharacters().filter(c => roles.includes(c.role)).map(c => c.id)
		});
	};

	static isAllCharacters = (script: Script) => {
		return script.id === ScriptLogic.allCharactersID;
	};

	// The script's characters, in the order they're listed. Any ID we no longer know is skipped rather than failing.
	static getCharacters = (script: Script): Character[] => {
		const known = CharacterLogic.getCharacters();
		return script.characterIDs.map(id => known.find(c => c.id === id)).filter(c => c !== undefined);
	};

	// The Fabled and Loric the script calls for. Any ID we no longer know is skipped rather than failing.
	static getOtherCharacters = (script: Script): Character[] => {
		const known = CharacterLogic.getCharacters();
		return (script.otherCharacterIDs ?? []).map(id => known.find(c => c.id === id)).filter(c => c !== undefined);
	};

	static toggleOtherCharacter = (script: Script, characterID: string): Script => {
		const ids = script.otherCharacterIDs ?? [];
		return { ...script, otherCharacterIDs: ids.includes(characterID) ? ids.filter(id => id !== characterID) : ScriptLogic.sortCharacterIDs([ ...ids, characterID ]) };
	};

	static createHomebrew = (): Script => {
		return Factory.createScript({
			id: Utility.guid(),
			name: 'New Script',
			type: ScriptType.RavenswoodBluff,
			source: ScriptSource.Homebrew
		});
	};

	static copyAsHomebrew = (script: Script): Script => {
		return Factory.createScript({
			id: Utility.guid(),
			name: `${script.name} (copy)`,
			type: script.type,
			source: ScriptSource.Homebrew,
			author: script.author,
			almanac: script.almanac,
			rules: [ ...ScriptLogic.getRules(script) ],
			characterIDs: [ ...script.characterIDs ],
			otherCharacterIDs: [ ...(script.otherCharacterIDs ?? []) ]
		});
	};

	// Only web links are opened, so a pasted 'javascript:' URL can't run anything
	static getAlmanacLink = (script: Script): string | null => {
		const url = script.almanac?.trim() ?? '';
		return /^https?:\/\//i.test(url) ? url : null;
	};

	// The script's custom rules that have something written in them
	static getRules = (script: Script): string[] => {
		return (script.rules ?? []).map(r => r.trim()).filter(r => r.length > 0);
	};

	static addRule = (script: Script): Script => {
		return { ...script, rules: [ ...(script.rules ?? []), '' ] };
	};

	static updateRule = (script: Script, index: number, text: string): Script => {
		return { ...script, rules: (script.rules ?? []).map((r, n) => n === index ? text : r) };
	};

	static removeRule = (script: Script, index: number): Script => {
		return { ...script, rules: (script.rules ?? []).filter((_, n) => n !== index) };
	};

	// Fabled and Loric the script calls for, added to those already chosen: those it lists, the Bootlegger to tell the players
	// there are custom rules, and the Djinn that there are jinxes (both characters of a jinx are on the script)
	static addSuggestedOtherCharacters = (script: Script, ids: string[]): string[] => {
		const suggested = [
			...ScriptLogic.getOtherCharacters(script).map(c => c.id),
			...(ScriptLogic.getRules(script).length > 0 ? [ 'bootlegger' ] : []),
			...(CharacterLogic.getJinxes(ScriptLogic.getCharacters(script)).length > 0 ? [ 'djinn' ] : [])
		];
		return [ ...ids, ...suggested.filter(id => !ids.includes(id)) ];
	};

	// The official script JSON format (script-schema.json in ThePandemoniumInstitute/botc-release):
	// a _meta object, then each official character as a bare ID string and each homebrew character in full
	static toOfficialJSON = (script: Script): (OfficialScriptMeta | OfficialCharacter | string)[] => {
		const meta: OfficialScriptMeta = { id: '_meta', name: script.name.trim().slice(0, 50) || 'Untitled script' };
		const author = script.author?.trim().slice(0, 50);
		if (author) {
			meta.author = author;
		}
		const almanac = ScriptLogic.getAlmanacLink(script);
		if (almanac && almanac.length <= 250) {
			meta.almanac = almanac;
		}
		const rules = ScriptLogic.getRules(script).map(r => r.slice(0, ScriptLogic.ruleLength));
		if (rules.length > 0) {
			meta.bootlegger = rules;
		}
		// The official format lists Fabled and Loric with the other characters
		const characters = [ ...ScriptLogic.getCharacters(script), ...ScriptLogic.getOtherCharacters(script) ];
		const homebrew = characters.filter(c => c.isHomebrew);
		if (homebrew.length > 0) {
			meta.grimwright = { characters: homebrew.map(HomebrewCharacterLogic.toDefinition) };
		}
		return [ meta, ...characters.map(c => c.isHomebrew ? HomebrewCharacterLogic.toOfficial(c) : c.id) ];
	};

	// Reads a script in the official JSON format. Official characters we know are added, and homebrew characters are added
	// to the script and returned in 'characters' for the library (unless the library already has them); the rest are listed in 'skipped'.
	// Throws an Error with a readable message if the data isn't a script at all.
	static fromOfficialJSON = (data: unknown): { script: Script, characters: Character[], skipped: string[] } => {
		if (!Array.isArray(data)) {
			throw new Error('This file isn\'t a script: it should be a list of characters.');
		}

		const library = CharacterLogic.getHomebrewCharacters();
		const official = CharacterLogic.getOfficialCharacters();
		const script = ScriptLogic.createHomebrew();
		const skipped: string[] = [];
		const others: string[] = [];
		let hasMeta = false;

		// A script shared from Grimwright carries each homebrew character's full definition in its _meta
		const metaEntry = data.find(e => (typeof e === 'object') && (e !== null) && ((e as { id?: unknown }).id === '_meta')) as { grimwright?: { characters?: unknown } } | undefined;
		const definitions = Array.isArray(metaEntry?.grimwright?.characters) ? metaEntry.grimwright.characters as { id?: unknown }[] : [];

		// Homebrew characters first, so references between them can be matched up. One the library already has is reused;
		// one whose ID is taken by a different character gets a new ID. IDs are compared tidied, as the official format has them.
		const tidy = HomebrewCharacterLogic.tidyID;
		const characters: Character[] = [];
		const ids = new Map<string, string>();
		data.filter(HomebrewCharacterLogic.isOfficialCharacter).forEach(entry => {
			const fileID = entry.id as string;
			if ((fileID === '_meta') || ids.has(fileID)) {
				return;
			}
			const read = HomebrewCharacterLogic.applyDefinition(HomebrewCharacterLogic.fromOfficial(entry, fileID), definitions.find(d => d?.id === fileID));
			const existing = library.find(c => (tidy(c.id) === tidy(fileID)) && HomebrewCharacterLogic.isSame(c, read));
			if (existing) {
				ids.set(fileID, existing.id);
				return;
			}
			const taken = [ ...official, ...library, ...characters ].some(c => tidy(c.id) === tidy(fileID));
			const id = taken ? `${tidy(fileID)}${HomebrewCharacterLogic.newID().slice(0, 8)}` : tidy(fileID);
			ids.set(fileID, id);
			characters.push({ ...read, id: id });
		});
		// References to characters in the file, to the library, or to official characters (eg 'Fortune_Teller')
		const resolve = (id: string) => ids.get(id) ?? library.find(c => tidy(c.id) === id)?.id ?? tidy(id);
		characters.forEach((c, n) => {
			characters[ n ] = { ...HomebrewCharacterLogic.remapIDs(c, resolve), id: c.id };
		});
		const known = [ ...official, ...library, ...characters ];

		data.forEach((entry: unknown) => {
			// Official characters are bare IDs; older scripts wrap them as { "id": "..." }
			const id = typeof entry === 'string'
				? entry
				: (typeof entry === 'object') && (entry !== null) && (typeof (entry as { id?: unknown }).id === 'string')
					? (entry as { id: string }).id
					: null;
			if (id === null) {
				skipped.push('An entry that isn\'t a character');
				return;
			}

			if (id === '_meta') {
				const meta = entry as { name?: unknown, author?: unknown, almanac?: unknown, bootlegger?: unknown };
				hasMeta = true;
				script.name = typeof meta.name === 'string' && meta.name.trim() ? meta.name.trim().slice(0, 50) : script.name;
				script.author = typeof meta.author === 'string' ? meta.author.trim().slice(0, 50) : '';
				script.almanac = typeof meta.almanac === 'string' ? meta.almanac.trim().slice(0, 250) : '';
				script.rules = Array.isArray(meta.bootlegger)
					? meta.bootlegger.filter(r => typeof r === 'string').map(r => r.trim().slice(0, ScriptLogic.ruleLength)).filter(r => r.length > 0)
					: [];
				return;
			}

			// A full character object (with an ability) is a homebrew character, read above
			const name = (typeof entry === 'object') && (typeof (entry as { name?: unknown }).name === 'string') ? (entry as { name: string }).name : id;
			const homebrewID = HomebrewCharacterLogic.isOfficialCharacter(entry) ? ids.get(id) : undefined;

			// Our IDs are the official ones; tidying the ID also accepts forms like 'Fortune_Teller'
			const officialID = homebrewID ?? id.toLowerCase().replace(/[^a-z0-9]/g, '');
			const character = known.find(c => c.id === officialID);
			if (!character) {
				skipped.push(`${name} (unknown character)`);
			} else if ((character.role === RoleType.Fabled) || (character.role === RoleType.Loric)) {
				if (!others.includes(character.id)) {
					others.push(character.id);
				}
			} else if (!ScriptLogic.scriptRoles.includes(character.role)) {
				skipped.push(`${character.name} (${CharacterLogic.getPlural(character.role)} are chosen for each game)`);
			} else if (!script.characterIDs.includes(character.id)) {
				script.characterIDs.push(character.id);
			}
		});

		if (!hasMeta && (script.characterIDs.length === 0)) {
			throw new Error('This file doesn\'t contain any characters we know.');
		}

		script.characterIDs = ScriptLogic.sortCharacterIDs(script.characterIDs);
		script.otherCharacterIDs = ScriptLogic.sortCharacterIDs(others);
		return { script: script, characters: characters, skipped: skipped };
	};

	// Puts character IDs in the same order as the character data (so by role, then as listed)
	static getCharactersOfRole = (script: Script, role: RoleType): Character[] => {
		return ScriptLogic.getCharacters(script).filter(c => c.role === role);
	};

	// eg '13 of 13', against the suggested number for this script type; just the count when there's no suggestion
	static getCountLabel = (type: ScriptType, role: RoleType, count: number) => {
		const range = ScriptLogic.getSuggestedCounts(type)[ role ];
		if (!range) {
			return `${count}`;
		}
		return `${count} of ${range.min === range.max ? range.min : `${range.min}–${range.max}`}`;
	};

	// More characters of this role than this script type usually has
	static isOverSuggested = (type: ScriptType, role: RoleType, count: number) => {
		const range = ScriptLogic.getSuggestedCounts(type)[ role ];
		return range ? (count > range.max) : false;
	};

	// Characters that could be added to a homebrew script
	static getAddableCharacters = (script: Script): Character[] => {
		return CharacterLogic.getCharacters()
			.filter(c => ScriptLogic.scriptRoles.includes(c.role))
			.filter(c => !script.characterIDs.includes(c.id));
	};

	static addCharacter = (script: Script, characterID: string): Script => {
		return { ...script, characterIDs: ScriptLogic.sortCharacterIDs([ ...script.characterIDs, characterID ]) };
	};

	// Adds a character the script checker suggested: a Fabled or Loric joins those the script calls for, and anyone else joins its characters
	static addSuggestion = (script: Script, characterID: string): Script => {
		const character = CharacterLogic.getCharacters().find(c => c.id === characterID);
		if (!character || [ ...script.characterIDs, ...(script.otherCharacterIDs ?? []) ].includes(characterID)) {
			return script;
		}
		return ScriptLogic.scriptRoles.includes(character.role) ? ScriptLogic.addCharacter(script, characterID) : ScriptLogic.toggleOtherCharacter(script, characterID);
	};

	static removeCharacter = (script: Script, characterID: string): Script => {
		return { ...script, characterIDs: script.characterIDs.filter(id => id !== characterID) };
	};

	static findScript = (homebrew: Script[], id: string | null): Script | null => {
		return ScriptLogic.getScripts(homebrew).find(s => s.id === id) ?? null;
	};

	// Replaces a homebrew script with its edited version
	static updateHomebrew = (homebrew: Script[], script: Script): Script[] => {
		return homebrew.map(h => h.id === script.id ? script : h);
	};

	static removeHomebrew = (homebrew: Script[], id: string): Script[] => {
		return homebrew.filter(h => h.id !== id);
	};

	// A script as an official-format JSON file
	static getExport = (script: Script) => {
		return {
			filename: `${Utility.toFilename(script.name, 'script')}.json`,
			json: JSON.stringify(ScriptLogic.toOfficialJSON(script), null, '\t')
		};
	};

	// Reads an official-format JSON file; the message says what was left out, or why it couldn't be read
	static importJSON = (filename: string, text: string): { script: Script | null, characters: Character[], message: { type: 'warning' | 'error', text: string } | null } => {
		try {
			const { script, characters, skipped } = ScriptLogic.fromOfficialJSON(JSON.parse(text));
			return {
				script: script,
				characters: characters,
				message: skipped.length > 0
					? { type: 'warning', text: `Imported ${script.name}, but left out: ${skipped.join(', ')}. The script type is set to ${script.type}; change it if needed.` }
					: null
			};
		} catch (e) {
			const reason = e instanceof SyntaxError ? 'This file isn\'t valid JSON.' : e instanceof Error ? e.message : 'This file couldn\'t be imported.';
			return { script: null, characters: [], message: { type: 'error', text: `Couldn't import ${filename}. ${reason}` } };
		}
	};

	static sortCharacterIDs = (ids: string[]): string[] => {
		// Anything not in the list yet (eg a homebrew character being imported) goes last
		const order = CharacterLogic.getCharacters().map(c => c.id);
		const index = (id: string) => order.includes(id) ? order.indexOf(id) : order.length;
		return [ ...ids ].sort((a, b) => index(a) - index(b));
	};
}
