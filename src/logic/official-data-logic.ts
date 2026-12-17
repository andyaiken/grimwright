import type { Character, Jinx } from '../models/character';
import { CharacterLogic } from './character-logic';
import { Factory } from './factory';
import { NightOrder } from '../data/night-order';
import { RoleType } from '../enums/role-type';
import type { Script } from '../models/script';
import { ScriptSource } from '../enums/script-source';
import { ScriptType } from '../enums/script-type';

// The Pandemonium Institute's published data for toolmakers. The app holds no official wording itself: character data,
// night order and official scripts are filled in from here when the app starts.
// The GitHub copy is tried first, as it allows requests from any site; release.botc.app hosts the same files.
const sources = [
	'https://raw.githubusercontent.com/ThePandemoniumInstitute/botc-release/main/resources/data',
	'https://release.botc.app/resources/data'
];

// Where the official character icons are kept, as <edition>/<id><suffix>.webp
const imageSource = 'https://release.botc.app/resources/characters';

// The last data fetched, so the app opens offline (and without waiting) once it has been fetched once
const cacheKey = 'grimwright-official-data';

// The scripts each edition becomes, in the order they're listed
const editions: { edition: string, id: string, name: string, almanac: string }[] = [
	{ edition: 'tb', id: 'tb', name: 'Trouble Brewing', almanac: 'https://wiki.bloodontheclocktower.com/Trouble_Brewing' },
	{ edition: 'bmr', id: 'bmr', name: 'Bad Moon Rising', almanac: 'https://wiki.bloodontheclocktower.com/Bad_Moon_Rising' },
	{ edition: 'snv', id: 'snv', name: 'Sects & Violets', almanac: 'https://wiki.bloodontheclocktower.com/Sects_%26_Violets' }
];

// The files the official data comes in; onLoaded hears each one as it arrives
export type OfficialFile = 'roles' | 'jinxes' | 'nightsheet';

// An entry in roles.json; only the fields we use
interface OfficialRole {
	id: string;
	name: string;
	edition: string;
	ability: string;
}

// An entry in jinxes.json: the character, and the jinxes listed under it
interface OfficialJinxes {
	id: string;
	jinx: { id: string, reason: string }[];
}

export interface OfficialData {
	roles: OfficialRole[];
	jinxes: OfficialJinxes[];
	nightOrder?: { firstNight: string[], otherNights: string[] };
}

// Filled in by hydrate(), and kept as the same array so anything holding it sees the update
const officialScripts: Script[] = [];

const isObject = (value: unknown): value is Record<string, unknown> => (typeof value === 'object') && (value !== null);

export class OfficialDataLogic {
	// The official scripts (Trouble Brewing, Bad Moon Rising, Sects & Violets); empty until the data has been loaded
	static getScripts = (): Script[] => {
		return officialScripts;
	};

	// Fills in the official characters and scripts from the cached data, if there is any. Returns whether there was.
	static loadCached = (): boolean => {
		try {
			const stored = window.localStorage.getItem(cacheKey);
			const data = stored ? OfficialDataLogic.parse(JSON.parse(stored)) : null;
			if (data?.nightOrder) {
				OfficialDataLogic.hydrate(data);
				return true;
			}
		} catch {
			// A missing or damaged cache just means fetching it again
		}
		return false;
	};

	// Fetches the latest data, caches it and fills in the official characters and scripts. Throws if it can't be fetched.
	static refresh = async (onLoaded?: (file: OfficialFile) => void): Promise<void> => {
		const data = await OfficialDataLogic.fetchData(onLoaded);
		try {
			window.localStorage.setItem(cacheKey, JSON.stringify(data));
		} catch {
			// Not being able to cache it only means fetching it again next time
		}
		OfficialDataLogic.hydrate(data);
	};

	static fetchData = async (onLoaded?: (file: OfficialFile) => void): Promise<OfficialData> => {
		let error: unknown = null;
		for (const source of sources) {
			try {
				const get = async (file: OfficialFile) => {
					const response = await fetch(`${source}/${file}.json`, { cache: 'no-cache' });
					if (!response.ok) {
						throw new Error(`${file}.json: ${response.status}`);
					}
					const json = await response.json() as unknown;
					onLoaded?.(file);
					return json;
				};
				const [ roles, jinxes, nightsheet ] = await Promise.all([ get('roles'), get('jinxes'), get('nightsheet') ]);
				const data = OfficialDataLogic.parse({ roles: roles, jinxes: jinxes, nightOrder: nightsheet });
				if (data?.nightOrder) {
					return data;
				}
				error = new Error(`${source} didn't return character and night order data`);
			} catch (e) {
				error = e;
			}
		}
		throw error instanceof Error ? error : new Error('The official game data couldn\'t be fetched');
	};

	// Keeps only well-formed entries; null if there are no characters at all
	static parse = (data: unknown): OfficialData | null => {
		if (!isObject(data) || !Array.isArray(data.roles)) {
			return null;
		}
		const roles = data.roles
			.filter(isObject)
			.filter(r => (typeof r.id === 'string') && (typeof r.name === 'string') && (typeof r.ability === 'string'))
			.map(r => ({
				id: r.id as string,
				name: r.name as string,
				edition: typeof r.edition === 'string' ? r.edition : '',
				ability: (r.ability as string).replace(/\s*\[[^\]]*\]\s*$/, '')
			}));
		const jinxes = (Array.isArray(data.jinxes) ? data.jinxes : [])
			.filter(isObject)
			.filter(j => (typeof j.id === 'string') && Array.isArray(j.jinx))
			.map(j => ({
				id: j.id as string,
				jinx: (j.jinx as unknown[])
					.filter(isObject)
					.filter(x => (typeof x.id === 'string') && (typeof x.reason === 'string'))
					.map(x => ({ id: x.id as string, reason: x.reason as string }))
			}));
		const nightOrder = OfficialDataLogic.parseNightOrder(data.nightOrder);
		return roles.length > 0 ? { roles: roles, jinxes: jinxes, ...(nightOrder ? { nightOrder: nightOrder } : {}) } : null;
	};

	static parseNightOrder = (value: unknown): { firstNight: string[], otherNights: string[] } | null => {
		if (!isObject(value) || !Array.isArray(value.firstNight)) {
			return null;
		}
		const otherNight = Array.isArray(value.otherNight) ? value.otherNight : value.otherNights;
		if (!Array.isArray(otherNight)) {
			return null;
		}
		const parseList = (list: unknown[]) => list
			.filter((id): id is string => typeof id === 'string')
			.map(id => {
				switch (id) {
					case 'dusk':
						return null;
					case 'dawn':
						return '_dawn';
					case 'minioninfo':
						return '_minion_info';
					case 'demoninfo':
						return '_demon_info';
					default:
						return id;
				}
			})
			.filter((id): id is string => id !== null);
		const firstNight = parseList(value.firstNight);
		const otherNights = parseList(otherNight);
		return (firstNight.length > 0) && (otherNights.length > 0)
			? { firstNight: firstNight, otherNights: otherNights }
			: null;
	};

	// Updates the shared official characters, night order and scripts in place
	static hydrate = (data: OfficialData) => {
		if (data.nightOrder) {
			NightOrder.firstNight.splice(0, NightOrder.firstNight.length, ...data.nightOrder.firstNight);
			NightOrder.otherNights.splice(0, NightOrder.otherNights.length, ...data.nightOrder.otherNights);
		}

		const characters = CharacterLogic.getOfficialCharacters();
		const roles = new Map(data.roles.map(r => [ r.id, r ]));
		const jinxes = new Map(data.jinxes.map(j => [ j.id, j.jinx ]));

		characters.forEach(c => {
			const role = roles.get(c.id);
			c.name = role?.name ?? OfficialDataLogic.getFallbackName(c);
			c.ability = role?.ability ?? '';
			c.jinxes = (jinxes.get(c.id) ?? []).map((j): Jinx => Factory.createJinx({ characterID: j.id, text: j.reason }));
			c.images = role ? OfficialDataLogic.getImages(c, role.edition) : undefined;
		});

		// Each edition's characters, in the same order as the character data (so by role, then as listed)
		const scriptRoles = [ RoleType.Townsfolk, RoleType.Outsider, RoleType.Minion, RoleType.Demon, RoleType.Traveller ];
		const scripts = editions
			.map(e => Factory.createScript({
				id: e.id,
				name: e.name,
				type: ScriptType.RavenswoodBluff,
				source: ScriptSource.Official,
				author: 'The Pandemonium Institute',
				almanac: e.almanac,
				characterIDs: characters
					.filter(c => scriptRoles.includes(c.role) && (roles.get(c.id)?.edition === e.edition))
					.map(c => c.id)
			}))
			.filter(s => s.characterIDs.length > 0);
		officialScripts.splice(0, officialScripts.length, ...scripts);
	};

	// The icons' names aren't in the data, but follow from the character's type: Fabled and Loric have one,
	// Travellers have a neutral, a good and an evil one, and everyone else a good and an evil one
	static getImages = (character: Character, edition: string) => {
		if (!edition) {
			return undefined;
		}
		const suffixes = [ RoleType.Fabled, RoleType.Loric ].includes(character.role)
			? [ '' ]
			: character.role === RoleType.Traveller ? [ '', '_g', '_e' ] : [ '_g', '_e' ];
		return suffixes.map(s => `${imageSource}/${edition}/${character.id}${s}.webp`);
	};

	// Only used if the official data doesn't list one of our characters: 'fortuneteller' becomes 'Fortuneteller'
	static getFallbackName = (character: Character) => {
		return character.id.charAt(0).toUpperCase() + character.id.slice(1);
	};
}
