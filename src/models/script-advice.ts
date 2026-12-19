import type { ScriptTrait } from '../enums/script-trait';

// What must be true of the rest of a script for a character's advice to be raised
export type ScriptAdviceCondition =
	// Any of these characters is on the script
	| { type: 'with', characterIDs: string[] }
	// None of these characters is on the script
	| { type: 'without', characterIDs: string[] }
	// Fewer than this many of the script's other characters have any of these traits
	| { type: 'fewer_than', traits: ScriptTrait[], count: number }
	// At least this many of the script's other characters have any of these traits
	| { type: 'at_least', traits: ScriptTrait[], count: number };

// Something a script's author should know when this character is on a script, eg that the Acrobat needs ways for players to be drunk or poisoned
export interface ScriptAdvice {
	id: string;
	condition: ScriptAdviceCondition;
	severity: 'warning' | 'note';
	text: string;
}

// Something the script checker found:
// a problem stops the script working; a warning is worth a second look; a note is worth knowing; 'expect' describes what games on the script will be like
export type ScriptFindingKind = 'problem' | 'warning' | 'note' | 'expect';

export interface ScriptFinding {
	id: string;
	kind: ScriptFindingKind;
	title: string;
	// Why it matters
	text: string;
	// The characters on the script that it's about
	characterIDs: string[];
	// Characters that aren't on the script, any of which would help
	suggestionIDs: string[];
}
