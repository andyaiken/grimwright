import type { AbilityStyle } from '../enums/ability-style';
import type { Alert } from './alert';
import type { Modifier } from './modifier';
import type { RoleType } from '../enums/role-type';
import type { ScriptAdvice } from './script-advice';
import type { ScriptTrait } from '../enums/script-trait';
import type { ShowPlayer } from './show-player';

export interface Character {
	id: string;
	// For official characters, the name, ability and jinxes aren't held in the app: they're filled in
	// from the official character data when the app starts (see OfficialDataLogic)
	name: string;
	role: RoleType;
	ability: string;
	wakesFirstNight: ShowPlayer[];
	wakesOtherNights: ShowPlayer[];
	modifiers: Modifier[];
	// Rule changes that apply when this character and another are both on the script
	jinxes: Jinx[];
	// Moments when the Storyteller should be reminded of this ability, eg the Mayor when the Demon attacks them
	// (missing from characters saved before alerts existed)
	alerts?: Alert[];
	// Whether their night steps are about their own death (eg the Ravenkeeper), so they still wake on the night they die,
	// or the night after dying during the day
	wakesAfterDeath?: boolean;
	// True for characters the user made or imported; only these can be edited
	isHomebrew?: boolean;
	// A homebrew character's almanac page; official characters link to the wiki by name
	almanac?: string;
	// For official characters, the URLs of their icons, filled in from the official data (see OfficialDataLogic):
	// good then evil for most, one for Fabled and Loric, and neutral, good then evil for Travellers
	images?: string[];
	// For homebrew characters: the night order entry each wakes after, or null if it doesn't wake that night
	nightOrder?: { firstNight: string | null, otherNights: string | null };
	// Rules for the modes where players pick their own characters; missing if none apply
	buffet?: BuffetRules;
	// How the ability is used (eg Each Night*); missing for characters that don't have one (Fabled, Loric)
	abilityStyle?: AbilityStyle;
	// What the character brings to a script, for the script checker. Official characters always have these;
	// a homebrew character's are worked out from its reminders and setup until its author chooses them (see ScriptCheckLogic.getTraits)
	traits?: ScriptTrait[];
	// Things a script's author should know when this character is on a script; missing if there are none
	advice?: ScriptAdvice[];
}

export interface BuffetRules {
	// Can't be picked or offered at all (eg the Atheist)
	banned?: boolean;
	// Only a player dealt one of these types may pick it (eg the Summoner, by a Demon); missing means anyone dealt its own type
	pickableBy?: RoleType[];
	// Can change someone's alignment (eg the Fang Gu or the Goon), so an Ivory draft allows at most one
	changesAlignment?: boolean;
	// Left out of the pool by default when Tor is on (eg the Magician)
	torExcluded?: boolean;
}

export interface Jinx {
	// The other character in the jinx
	characterID: string;
	text: string;
}
