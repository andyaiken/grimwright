import { Orden, ordenAlmanac } from '../data/characters/orden';
import type { Character } from '../models/character';
import { Factory } from './factory';
import type { Script } from '../models/script';
import { ScriptSource } from '../enums/script-source';
import { ScriptType } from '../enums/script-type';

// The Orden characters and scripts (Draw Steel on the Clocktower), which are only there while the 'orden' feature flag is on.
// The app keeps this up to date (as it does the homebrew library), so lookups by ID find them too
let enabled = false;

const author = 'Andy Aiken';

const scripts: Script[] = [
	Factory.createScript({
		id: 'orden_clocktower',
		name: 'Draw Steel on the Clocktower',
		type: ScriptType.RavenswoodBluff,
		source: ScriptSource.ThirdParty,
		author: author,
		almanac: ordenAlmanac,
		characterIDs: [
			// Townsfolk
			'beastheart',
			'censor',
			'conduit',
			'director',
			'elementalist',
			'fury',
			'null',
			'radenwight',
			'revenant',
			'shadow',
			'tactician',
			'talent',
			'troubadour',
			// Outsiders
			'devil',
			'memonek',
			'retainer',
			'wodeelf',
			// Minions
			'angulotl',
			'duskelf',
			'lightbender',
			'rival',
			// Demons
			'aurumvas',
			'blightphage',
			'hivequeen',
			'tyburaki',
			// Travellers
			'celestial',
			'dwarf',
			'hakaan',
			'polder',
			'timeraider',
			'voicelesstalker'
		]
	}),
	Factory.createScript({
		id: 'orden_wristwatch',
		name: 'Draw Steel on the Wristwatch',
		type: ScriptType.Teensy,
		source: ScriptSource.ThirdParty,
		author: author,
		almanac: ordenAlmanac,
		characterIDs: [
			// Townsfolk
			'conduit',
			'elementalist',
			'fury',
			'orc',
			'tactician',
			'troubadour',
			// Outsiders
			'npc',
			'wodeelf',
			// Minions
			'angulotl',
			'lightbender',
			// Demons
			'blightphage',
			'tyburaki'
		]
	})
];

// The order the Orden characters wake in: after Demon info on the first night, and before everyone else on other nights
const firstNight = [
	// Setup
	'devil',
	'rival',
	'retainer',
	// Modification
	'conduit',
	'timeraider',
	// Demons
	'aurumvas',
	// Info
	'talent',
	'troubadour'
];

const otherNights = [
	'hakaan',
	'wodeelf',
	// Grimoire
	'memonek',
	// Modification
	'timeraider',
	'angulotl',
	'orc',
	'conduit',
	'voicelesstalker',
	'censor',
	'tactician',
	// Demons
	'aurumvas',
	'blightphage',
	'hivequeen',
	'tyburaki',
	// Resurrection
	'revenant',
	'celestial',
	// Info
	'radenwight',
	'beastheart',
	'shadow',
	'polder',
	'troubadour'
];

export class OrdenLogic {
	static flagID = 'orden';

	static setEnabled = (value: boolean) => {
		enabled = value;
	};

	static getCharacters = (): Character[] => enabled ? Orden : [];

	static getScripts = (): Script[] => enabled ? scripts : [];

	// The order the Orden characters wake in, earliest first
	static getNightOrder = (isFirstNight: boolean): string[] => enabled ? (isFirstNight ? firstNight : otherNights) : [];
}
