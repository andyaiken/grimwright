import type { AlignmentType } from '../enums/alignment-type';
import type { RoleType } from '../enums/role-type';
import type { ShowPlayerType } from '../enums/show-player-type';

interface _ShowPlayer {
	id: string;
	// Shown to the player, eg 'Your grandchild is'
	text: string;
	// For the Storyteller only
	note: string;
}

// Text only, with nothing else shown
export interface ShowPlayerPrompt extends _ShowPlayer {
	type: ShowPlayerType.Prompt;
	// fromReminder: fills in the secret text on this reminder of the waking character (eg the Mezepheles' word)
	// answer: how to work out the true answer from the grimoire, if it can be (eg the Shugenja's direction)
	// null if there's nothing to fill in or work out
	data: {
		fromReminder?: string;
		answer?: AnswerRule | null;
	} | null
}

export interface ShowPlayerYouAre extends _ShowPlayer {
	type: ShowPlayerType.YouAre;
	data: {
		includeAlignment: boolean;
	}
}

export interface ShowPlayerCharacter extends _ShowPlayer {
	type: ShowPlayerType.Character;
	data: {
		// Pre-fills the character from whoever holds this reminder of the waking character; null if there's nothing to go on
		fromReminder: string | null;
		// For a step a reminder wakes someone for: pre-fills the character the reminder belongs to (eg the Demon learning the King)
		fromOwner?: boolean;
		// How to work out the true answer from the grimoire, if it can be
		answer?: AnswerRule | null;
	}
}

export interface ShowPlayerPlayer extends _ShowPlayer {
	type: ShowPlayerType.Player;
	data: {
		// Pre-fills the players from whoever holds these reminders of the waking character, in seat order
		// so the correct player isn't always shown first
		fromReminders: string[];
		// For a step a reminder wakes someone for: pre-fills the player whose character the reminder belongs to (eg the Demon learning the King)
		fromOwner?: boolean;
		// How many players this step shows, eg the Washerwoman's two
		count: number;
	}
}

export interface ShowPlayerRole extends _ShowPlayer {
	type: ShowPlayerType.Role;
	data: null
}

export interface ShowPlayerAlignment extends _ShowPlayer {
	type: ShowPlayerType.Alignment;
	// How to work out the true answer from the grimoire, if it can be; null on steps saved before this existed
	data: { answer: AnswerRule | null } | null
}

export interface ShowPlayerGrimoire extends _ShowPlayer {
	type: ShowPlayerType.Grimoire;
	data: null
}

export interface ShowPlayerYesNo extends _ShowPlayer {
	type: ShowPlayerType.YesNo;
	// How to work out the true answer from the grimoire, if it can be
	data: { answer: AnswerRule | null } | null
}

export interface ShowPlayerNumber extends _ShowPlayer {
	type: ShowPlayerType.Number;
	// How to work out the true answer from the grimoire, if it can be
	data: { answer: AnswerRule | null } | null
}

export interface ShowPlayerDemonIs extends _ShowPlayer {
	type: ShowPlayerType.DemonIs;
	data: null
}

export interface ShowPlayerMinionsAre extends _ShowPlayer {
	type: ShowPlayerType.MinionsAre;
	data: null
}

export interface ShowPlayerBluffsAre extends _ShowPlayer {
	type: ShowPlayerType.BluffsAre;
	data: null
}

// The player chooses between min and max players
export interface ShowPlayerChoosePlayers extends _ShowPlayer {
	type: ShowPlayerType.ChoosePlayers;
	data: {
		min: number;
		max: number;
		// not_previous: not whoever they chose last night (eg the Devil's Advocate)
		restrictions: ChoiceRestriction[];
		// An optional outcome the Storyteller can apply to the choice (or other players)
		outcome: ChoiceOutcome | null;
		// An optional change of character the choice leads to (eg the Snake Charmer's swap); missing on older steps
		change?: CharacterChange | null;
	}
}

// The player chooses between min and max characters
export interface ShowPlayerChooseCharacters extends _ShowPlayer {
	type: ShowPlayerType.ChooseCharacters;
	data: {
		min: number;
		max: number;
		types: (AlignmentType | RoleType)[];
		// If true, only in-play characters; if false, only out-of-play characters; if null, any character
		inPlay: boolean | null;
		// An optional outcome for the players who have the chosen characters (eg the Courtier's Drunk);
		// missing on steps saved before this existed
		outcome?: ChoiceOutcome | null;
		// An optional change of character the choice leads to (eg the Pit-Hag's); missing on older steps
		change?: CharacterChange | null;
	}
}

// The player answers a yes / no question
export interface ShowPlayerChooseYesNo extends _ShowPlayer {
	type: ShowPlayerType.ChooseYesNo;
	// gate: if they answer no, the rest of the wake is skipped, eg 'Do you want to use your ability?';
	// null on homebrew steps saved before this existed
	data: { gate: boolean } | null
}

// Something the Storyteller does without waking anyone
export interface ShowPlayerStorytellerAction extends _ShowPlayer {
	type: ShowPlayerType.StorytellerAction;
	data: {
		action: string;
	}
}

export type ShowPlayer = ShowPlayerPrompt | ShowPlayerYouAre | ShowPlayerCharacter | ShowPlayerPlayer | ShowPlayerRole | ShowPlayerAlignment | ShowPlayerGrimoire | ShowPlayerYesNo | ShowPlayerNumber | ShowPlayerDemonIs | ShowPlayerMinionsAre | ShowPlayerBluffsAre | ShowPlayerChoosePlayers | ShowPlayerChooseCharacters | ShowPlayerStorytellerAction | ShowPlayerChooseYesNo;

// A generic question about the grimoire whose true answer the app can work out for an information step.
// 'Chosen' means the players picked in the nearest earlier choice in the same wake.
export type AnswerRule =
	// How many of the waking player's two nearest living neighbours are evil
	| { type: 'evil_living_neighbours' }
	// How many pairs of evil players sit next to each other
	| { type: 'evil_pairs' }
	// How many dead players are evil
	| { type: 'dead_evil' }
	// How many steps from a Demon to its nearest Minion
	| { type: 'demon_to_minion' }
	// The character of the player executed in the day just gone
	| { type: 'executed_character' }
	// The character of the chosen player
	| { type: 'chosen_character' }
	// The character of the chosen player, for the Storyteller to show alongside a character of the other alignment (eg the Dreamer's)
	| { type: 'chosen_character_with_other' }
	// How many of the chosen players woke tonight for their own ability, before now (eg the Chambermaid's)
	| { type: 'chosen_woke_tonight' }
	// How many players hold this reminder of the waking character (eg the Juggler's Correct)
	| { type: 'reminder_count', modifierID: string }
	// Which way round the circle the nearest evil player sits (eg the Shugenja's)
	| { type: 'nearest_evil_direction' }
	// Whether any chosen player is of this role (counting reminders that make them register as it to the waking player)
	| { type: 'chosen_include', role: RoleType }
	// Whether the chosen players are all the same alignment
	| { type: 'chosen_same_alignment' }
	// The chosen player's alignment
	| { type: 'chosen_alignment' }
	// Whether a player of this role nominated in the day just gone (eg the Town Crier's Minion)
	| { type: 'nominated_today', role: RoleType }
	// Whether a player of this role voted in the day just gone (eg the Flowergirl's Demon)
	| { type: 'voted_today', role: RoleType }
	// The in-play characters of this role (eg the Godfather's Outsiders)
	| { type: 'in_play', role: RoleType };

// What a choice outcome does to the players it's applied to, besides placing its reminder
export type ChoiceOutcomeAction = 'place' | 'kill' | 'revive';

// A change of character a choice leads to
export type CharacterChange =
	// The players picked in the nearest earlier choice become the characters picked here, in order (eg the Pit-Hag's),
	// keeping their alignment or taking this one
	// ifDemonMade: a note for the Storyteller if this makes a new Demon (eg the Pit-Hag's arbitrary deaths)
	| { type: 'become', alignment: 'keep' | AlignmentType, ifDemonMade?: string }
	// If the player picked is a Demon, they and the chooser swap characters and alignments (the Snake Charmer),
	// and the old Demon gets this reminder of the chooser's character, if any
	| { type: 'swap_with_demon', modifierID: string | null };

// Who a player can't choose: themselves, the dead, the living, or whoever they chose last night
export type ChoiceRestriction = 'not_self' | 'alive' | 'dead' | 'not_previous';

// A reminder placed on whoever a choice picks, killing or reviving them as it does
export interface ChoiceOutcome {
	modifierID: string;
	action: ChoiceOutcomeAction;
	// Offers the chooser as well, for abilities like the Sailor's ('either you or they are drunk')
	orSelf?: boolean;
	// Different reminders for the second, third... players picked, in the order they were picked
	// (eg the Harpy's Mad then 2nd); the first player gets modifierID
	inOrder?: string[];
}
