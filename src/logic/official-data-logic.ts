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
// When the cached data was last updated and where from, and how the last update attempt went
const statusKey = 'grimwright-official-data-status';
// Another address to fetch the same files from, tried before the usual ones (eg a mirror, if the official feed moves)
const sourceKey = 'grimwright-official-source';

// A new copy that has lost more than this share of the characters, jinxes or night order is held back,
// so a broken or cut-down feed can't overwrite good data
const shrinkTolerance = 0.1;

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

export interface OfficialDataStatus {
	// When the data in use was saved (ISO), and where it came from: a web address, or 'file'
	updatedAt?: string;
	updatedFrom?: string;
	// The last attempt to fetch a newer copy
	lastCheck?: { at: string, ok: boolean, message?: string };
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
		// A missing or damaged cache just means fetching it again
		const data = OfficialDataLogic.readCache();
		if (data?.nightOrder) {
			OfficialDataLogic.hydrate(data);
			return true;
		}
		return false;
	};

	// Fetches the latest data, caches it and fills in the official characters and scripts.
	// Throws if it can't be fetched, or if it has lost much of what the saved copy has; the saved copy is kept either way.
	static refresh = async (onLoaded?: (file: OfficialFile) => void): Promise<void> => {
		try {
			const { data, source } = await OfficialDataLogic.fetchData(onLoaded);
			const cached = OfficialDataLogic.readCache();
			const loss = cached ? OfficialDataLogic.describeLoss(cached, data) : null;
			if (loss) {
				throw new Error(`The new data was held back, as it has ${loss} than the saved copy`);
			}
			OfficialDataLogic.save(data, source);
			OfficialDataLogic.setLastCheck(true);
		} catch (e) {
			OfficialDataLogic.setLastCheck(false, e instanceof Error ? e.message : String(e));
			throw e;
		}
	};

	// Loads the data from files the Storyteller picked (roles.json and nightsheet.json, and jinxes.json if they have it),
	// eg downloaded from a mirror. Throws if they don't hold characters and a night order.
	static importFiles = async (files: File[]): Promise<void> => {
		const find = (name: OfficialFile) => files.find(f => f.name.toLowerCase().includes(name));
		const read = async (name: OfficialFile): Promise<unknown> => {
			const file = find(name);
			return file ? JSON.parse(await file.text()) as unknown : undefined;
		};
		if (!find('roles') || !find('nightsheet')) {
			throw new Error('Choose roles.json and nightsheet.json (and jinxes.json, if you have it)');
		}
		const data = OfficialDataLogic.parse({ roles: await read('roles'), jinxes: await read('jinxes'), nightOrder: await read('nightsheet') });
		if (!data?.nightOrder) {
			throw new Error('Those files don\'t hold character and night order data');
		}
		// The Storyteller chose these files, so they replace the saved copy even if they hold less
		OfficialDataLogic.save(data, 'file');
	};

	// The address tried before the usual ones, if one has been set
	static getCustomSource = (): string => {
		try {
			return window.localStorage.getItem(sourceKey) ?? '';
		} catch {
			return '';
		}
	};

	// Sets (or with '' clears) the address tried before the usual ones; returns false if it isn't a web address
	static setCustomSource = (value: string): boolean => {
		const source = value.trim().replace(/\/+$/, '');
		if (source && !/^https?:\/\/\S+$/i.test(source)) {
			return false;
		}
		try {
			if (source) {
				window.localStorage.setItem(sourceKey, source);
			} else {
				window.localStorage.removeItem(sourceKey);
			}
		} catch {
			return false;
		}
		return true;
	};

	static getStatus = (): OfficialDataStatus => {
		try {
			const stored = window.localStorage.getItem(statusKey);
			const status = stored ? JSON.parse(stored) as unknown : null;
			return isObject(status) ? status as OfficialDataStatus : {};
		} catch {
			return {};
		}
	};

	static setStatus = (status: OfficialDataStatus) => {
		try {
			window.localStorage.setItem(statusKey, JSON.stringify(status));
		} catch {
			// Only the record of when it was updated is lost
		}
	};

	static setLastCheck = (ok: boolean, message?: string) => {
		OfficialDataLogic.setStatus({
			...OfficialDataLogic.getStatus(),
			lastCheck: { at: new Date().toISOString(), ok: ok, ...(message ? { message: message } : {}) }
		});
	};

	// Caches the data, notes when and where it came from, and fills in the official characters and scripts
	static save = (data: OfficialData, from: string) => {
		try {
			window.localStorage.setItem(cacheKey, JSON.stringify(data));
		} catch {
			// Not being able to cache it only means fetching it again next time
		}
		const now = new Date().toISOString();
		OfficialDataLogic.setStatus({ updatedAt: now, updatedFrom: from, lastCheck: { at: now, ok: true } });
		OfficialDataLogic.hydrate(data);
	};

	static readCache = (): OfficialData | null => {
		try {
			const stored = window.localStorage.getItem(cacheKey);
			return stored ? OfficialDataLogic.parse(JSON.parse(stored)) : null;
		} catch {
			return null;
		}
	};

	// What a new copy has lost compared with the saved one, eg 'fewer characters', or null if it's about the same or more
	static describeLoss = (before: OfficialData, after: OfficialData): string | null => {
		const shrank = (a: number, b: number) => b < a * (1 - shrinkTolerance);
		const countJinxes = (data: OfficialData) => data.jinxes.reduce((n, j) => n + j.jinx.length, 0);
		const nightOrderShrank = shrank(before.nightOrder?.firstNight.length ?? 0, after.nightOrder?.firstNight.length ?? 0)
			|| shrank(before.nightOrder?.otherNights.length ?? 0, after.nightOrder?.otherNights.length ?? 0);
		const losses = [
			shrank(before.roles.length, after.roles.length) ? 'characters' : null,
			shrank(countJinxes(before), countJinxes(after)) ? 'jinxes' : null,
			nightOrderShrank ? 'night order steps' : null
		].filter(l => l !== null);
		return losses.length > 0 ? `fewer ${losses.join(' and ')}` : null;
	};

	static fetchData = async (onLoaded?: (file: OfficialFile) => void): Promise<{ data: OfficialData, source: string }> => {
		let error: unknown = null;
		const custom = OfficialDataLogic.getCustomSource();
		for (const source of custom ? [ custom, ...sources ] : sources) {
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
					return { data: data, source: source };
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
