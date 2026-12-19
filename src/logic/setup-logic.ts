import type { Game, RoleCountChanges } from '../models/game';
import { AlignmentType } from '../enums/alignment-type';
import { BagAdjustmentType } from '../enums/bag-adjustment-type';
import type { Character } from '../models/character';
import { CharacterLogic } from './character-logic';
import type { DraftSettings } from '../models/draft';
import { EffectType } from '../enums/effect-type';
import { Factory } from './factory';
import { GameLogic } from './game-logic';
import { GameMode } from '../enums/game-mode';
import { HistoryLogic } from './history-logic';
import { ModifierType } from '../enums/modifier-type';
import { PhaseLogic } from './phase-logic';
import { PhaseType } from '../enums/phase-type';
import type { Player } from '../models/player';
import type { PlayerModifier } from '../models/modifier';
import { RoleType } from '../enums/role-type';
import type { Script } from '../models/script';
import { ScriptLogic } from './script-logic';
import { ScriptType } from '../enums/script-type';
import { SeatingLogic } from './seating-logic';
import type { SetupSelection } from '../models/setup-selection';
import { Utility } from '../utils/utility';

export type BagChoices = Record<string, string>[];

// What the setup page hands over to start a game
export interface NewGameData {
	players: number;
	script: Script;
	// Empty in the buffet modes, where the players pick their own characters
	bagIDs: string[];
	bluffIDs: string[];
	otherCharacterIDs: string[];
	bagChoices: BagChoices;
	// In the buffet modes, these change how many seats are dealt each type
	roleCountChanges?: RoleCountChanges;
	mode?: GameMode;
	// Sushi Buffet: how the draft runs
	draftSettings?: DraftSettings;
}

// A head start for a new setup:
// 'rerack': the players, script and everything else, so setup starts on the bag
// 'rematch': just the players, who choose a new script
// 'script': just the script, from browsing it
export interface SetupStart {
	kind: 'rerack' | 'rematch' | 'script';
	playerNames: string[] | null;
	scriptID: string | null;
	otherCharacterIDs: string[];
	roleCountChanges: RoleCountChanges;
	mode: GameMode;
	draftSettings: DraftSettings | null;
}

// Everything before the first night: building the bag, then placing characters and setup reminders on the seats
export class SetupLogic {
	// A seat still has the name it was given when the game was created, eg 'Seat 3'
	static isDefaultName = (name: string) => /^Seat \d+$/.test(name);

	// Names shared by more than one player (ignoring case and spaces), which make players hard to tell apart
	static getDuplicateNames = (game: Game) => {
		const names = game.players.map(p => p.name.trim()).filter(n => !SetupLogic.isDefaultName(n));
		return names.filter((n, i) => names.findIndex(m => m.toLowerCase() === n.toLowerCase()) !== i)
			.filter((n, i, list) => list.findIndex(m => m.toLowerCase() === n.toLowerCase()) === i);
	};

	// Whether a script's type suits this many players
	// allowFullScripts: a small (Teensyville-sized) game may also use a full script
	static isScriptSuitable = (script: Script, players: number, allowFullScripts = false) => {
		const type = ScriptLogic.getScriptTypeForPlayerCount(players);
		return (script.type === type) || (allowFullScripts && (type === ScriptType.Teensy) && (script.type === ScriptType.RavenswoodBluff));
	};

	static getScriptsForPlayers = (scripts: Script[], players: number, allowFullScripts = false) => {
		return scripts.filter(s => SetupLogic.isScriptSuitable(s, players, allowFullScripts));
	};

	// Whether full scripts can be offered as well as Teensyville ones: only in a game small enough for Teensyville
	static canOfferFullScripts = (players: number) => {
		return ScriptLogic.getScriptTypeForPlayerCount(players) === ScriptType.Teensy;
	};

	// Evil only learns each other in games of 7 or more, so smaller (Teensyville) games have no bluffs
	static getBluffCount = (players: number) => {
		return players >= 7 ? 3 : 0;
	};

	// The bag is full, with its bluffs if the game has any
	static isBagReady = (script: Script | null, players: number, bagIDs: string[], bluffIDs: string[]) => {
		if (!script) {
			return false;
		}
		if (bluffIDs.length !== SetupLogic.getBluffCount(players)) {
			return false;
		}
		return bagIDs.length === players;
	};

	// How many copies of a character the bag can hold: one, unless a bag modifier allows more,
	// eg up to three Village Idiots, a majority of Legion, or (with the Pope) duplicates of in-play Townsfolk and Outsiders
	static getMaxCopies = (players: number, character: Character, bagCharacters: Character[], others: Character[]) => {
		const adjustments = [ ...bagCharacters, ...others ]
			.filter((c, n, all) => all.findIndex(x => x.id === c.id) === n)
			.flatMap(c => c.modifiers)
			.flatMap(m => m.type === ModifierType.BagModifier ? m.data.adjustments : []);

		let max = 1;
		adjustments.forEach(a => {
			if ((a.type === BagAdjustmentType.AddCharacter) && (a.data.characterID === character.id)) {
				max = Math.max(max, a.data.copies === 'majority' ? Math.floor(players / 2) + 1 : Math.max(...a.data.copies));
			}
			if ((a.type === BagAdjustmentType.AllowDuplicates) && a.data.copy.includes(character.role) && bagCharacters.some(c => c.id === character.id)) {
				max = players;
			}
		});
		return max;
	};

	// The script characters of a role that can still go in the bag: not a bluff, and not yet at their most copies
	static getAddableCharacters = (characters: Character[], role: RoleType, bagIDs: string[], bluffIDs: string[], getMaxCopies: (c: Character) => number) => {
		return characters.filter(c => (c.role === role) && !bluffIDs.includes(c.id) && (SetupLogic.countCopies(bagIDs, c.id) < getMaxCopies(c)));
	};

	static countCopies = (ids: string[], id: string) => {
		return ids.filter(x => x === id).length;
	};

	// The characters among these IDs, optionally of one role, once each
	static getSelectedCharacters = (characters: Character[], ids: string[], role?: RoleType) => {
		return characters.filter(c => ids.includes(c.id) && ((role === undefined) || (c.role === role)));
	};

	// The characters in the bag, optionally of one role, with one entry for each copy
	static getBagCharacters = (characters: Character[], bagIDs: string[], role?: RoleType) => {
		return bagIDs
			.map(id => characters.find(c => c.id === id))
			.filter(c => (c !== undefined) && ((role === undefined) || (c.role === role))) as Character[];
	};

	// More characters of a role are in the bag than there is room for, eg after adding a Baron when the Townsfolk were already full
	static isRoleOverfull = (characters: Character[], bagIDs: string[], role: RoleType, count: number) => {
		return SetupLogic.getBagCharacters(characters, bagIDs, role).length > count;
	};

	// Bluffs are good characters that aren't in play
	static bluffRoles = [ RoleType.Townsfolk, RoleType.Outsider ];

	static addToBag = (bagIDs: string[], id: string, maxCopies = 1) => {
		return SetupLogic.countCopies(bagIDs, id) >= maxCopies ? bagIDs : [ ...bagIDs, id ];
	};

	// Takes one copy of a character out of the bag (or the bluffs)
	static removeOne = (ids: string[], id: string) => {
		const index = ids.lastIndexOf(id);
		return index === -1 ? ids : ids.filter((_, n) => n !== index);
	};

	static addToBluffs = (players: number, bluffIDs: string[], id: string) => {
		return (bluffIDs.length >= SetupLogic.getBluffCount(players)) || bluffIDs.includes(id) ? bluffIDs : [ ...bluffIDs, id ];
	};

	// Fills the bag's empty slots with random script characters, then the bluffs (if the game has any)
	// Characters are added one at a time, recounting after each, so bag modifiers (eg the Baron's extra Outsiders) are honoured
	static fillBag = (players: number, scriptCharacters: Character[], bagIDs: string[], bluffIDs: string[], others: Character[] = [], choices: BagChoices = [], changes: RoleCountChanges = {}) => {
		const bag = [ ...bagIDs ];
		const roles = [ RoleType.Demon, RoleType.Minion, RoleType.Outsider, RoleType.Townsfolk ];
		const getCharacters = (ids: string[]) => ids.map(id => scriptCharacters.find(c => c.id === id) ?? CharacterLogic.getCharacter(id));
		const countInBag = (ids: string[], role: RoleType) => getCharacters(ids).filter(c => c.role === role).length;
		const isAvailable = (c: Character) => !bag.includes(c.id) && !bluffIDs.includes(c.id);
		const reserved = new Set(getCharacters(bagIDs).flatMap((character, index) =>
			SetupLogic.getBagCharacterEffects(character).flatMap(({ effect }) => {
				const selected = choices[index]?.[effect.id];
				return (effect.data.restrictions.inPlay === false) && selected
					&& SetupLogic.getBagChoiceOptions(scriptCharacters, bagIDs, others.map(c => c.id), effect).some(c => c.id === selected)
					? [ selected ]
					: [];
			})));
		// Roles with no character left that fits are skipped, so the loop always ends
		const stuck: RoleType[] = [];

		while (bag.length < players) {
			const characters = getCharacters(bag);
			const counts = GameLogic.getRoleCounts(players, characters, others, changes).counts;

			// A character that a bag modifier requires, as many copies as it needs, eg the Damsel for the Huntsman, or a majority of Legion
			const required = characters
				.filter((c, n) => characters.findIndex(x => x.id === c.id) === n)
				.flatMap(c => c.modifiers)
				.flatMap(m => m.type === ModifierType.BagModifier ? m.data.adjustments : [])
				.flatMap(a => {
					if (a.type !== BagAdjustmentType.AddCharacter) {
						return [];
					}
					const copies = a.data.copies === 'majority' ? Math.floor(players / 2) + 1 : Math.min(...a.data.copies);
					return SetupLogic.countCopies(bag, a.data.characterID) < copies ? [ a.data.characterID ] : [];
				})
				// The setup page only shows script characters, so one that isn't on the script is left to the Storyteller
				.find(id => !bluffIDs.includes(id) && !reserved.has(id) && scriptCharacters.some(c => c.id === id));
			if (required) {
				bag.push(required);
				continue;
			}

			const role = roles.find(r => !stuck.includes(r) && (countInBag(bag, r) < counts[ r ]));
			if (!role) {
				break;
			}

			// A character is only added if it doesn't leave another role with more characters than it has room for
			const pick = Utility.shuffle(scriptCharacters.filter(c => (c.role === role) && isAvailable(c) && !reserved.has(c.id)))
				.find(c => {
					const ids = [ ...bag, c.id ];
					const newCounts = GameLogic.getRoleCounts(players, getCharacters(ids), others, changes).counts;
					return roles.every(r => countInBag(ids, r) <= newCounts[ r ]);
				});
			if (pick) {
				bag.push(pick.id);
			} else {
				stuck.push(role);
			}
		}

		// Bluffs are good characters that aren't in play
		const bluffs = [
			...bluffIDs,
			...Utility.shuffle(scriptCharacters.filter(c => ((c.role === RoleType.Townsfolk) || (c.role === RoleType.Outsider)) && isAvailable(c)))
				.slice(0, Math.max(0, SetupLogic.getBluffCount(players) - bluffIDs.length))
				.map(c => c.id)
		];

		return { bagIDs: bag, bluffIDs: bluffs };
	};

	static getBagCharacterEffects = (character: Character) => {
		return character.modifiers
			.flatMap(m => (m.type === ModifierType.PlayerModifier) && GameLogic.isChosenInBag(m)
				? GameLogic.getCharacterEffects(m).map(effect => ({ modifier: m, effect }))
				: []);
	};

	// The secret text to choose while building the bag (eg the Mezepheles' word); unlike a character, it may be left blank
	static getBagSecretEffects = (character: Character) => {
		return character.modifiers
			.flatMap(m => (m.type === ModifierType.PlayerModifier) && GameLogic.isChosenInBag(m)
				? GameLogic.getSecretEffects(m).map(effect => ({ modifier: m, effect }))
				: []);
	};

	static getBagChoiceOptions = (characters: Character[], bagIDs: string[], otherIDs: string[], effect: ReturnType<typeof GameLogic.getCharacterEffects>[number]) => {
		return GameLogic.filterCharactersByInPlay(characters, [ ...bagIDs, ...otherIDs ], effect.data.restrictions);
	};

	static areBagChoicesComplete = (characters: Character[], bag: Character[], otherIDs: string[], choices: BagChoices) => {
		const bagIDs = bag.map(c => c.id);
		return bag.every((character, index) => SetupLogic.getBagCharacterEffects(character).every(({ effect }) =>
			SetupLogic.getBagChoiceOptions(characters, bagIDs, otherIDs, effect).some(c => c.id === choices[index]?.[effect.id])));
	};

	// A new game from the bag, or in a buffet mode with each seat dealt a type; when re-racking, the players keep their names
	static createGame = (data: NewGameData & { playerNames: string[] | null }): Game => {
		const mode = data.mode ?? GameMode.Standard;
		if (GameLogic.isBuffet(mode) && (data.bagIDs.length > 0)) {
			throw new Error('Players pick their own characters in this mode, so the bag starts empty.');
		}
		const bag = data.bagIDs.map(CharacterLogic.getCharacter);
		if (!SetupLogic.areBagChoicesComplete(ScriptLogic.getCharacters(data.script), bag, data.otherCharacterIDs, data.bagChoices)) {
			throw new Error('Choose a valid character for each bag modifier before starting.');
		}
		const game = Factory.createGame({
			players: data.players,
			script: data.script,
			bag: bag.map((character, index) => ({
				...character,
				modifiers: character.modifiers.map(modifier =>
					(modifier.type === ModifierType.PlayerModifier) && GameLogic.isChosenInBag(modifier)
						? { ...modifier, data: { ...modifier.data, effects: modifier.data.effects.map(effect =>
							GameLogic.isCharacterEffect(effect)
								? { ...effect, data: { ...effect.data, characterID: data.bagChoices[index][effect.id] } }
								: effect.type === EffectType.HasSecret
									? { ...effect, data: { ...effect.data, text: (data.bagChoices[index]?.[effect.id] ?? '').trim() } }
									: effect) } }
						: modifier)
			})),
			bluffs: data.bluffIDs.map(CharacterLogic.getCharacter),
			otherCharacters: data.otherCharacterIDs.map(CharacterLogic.getCharacter),
			mode: mode
		});

		const changes = SetupLogic.hasRoleCountChanges(data.roleCountChanges) ? { roleCountChanges: { ...data.roleCountChanges } } : {};
		const names = data.playerNames;
		const named: Game = names
			? { ...game, ...changes, players: game.players.map((player, index) => ({ ...player, name: names[ index ] ?? player.name })) }
			: { ...game, ...changes };
		return GameLogic.isBuffet(mode)
			? SetupLogic.dealTypes(named, SetupLogic.getDealCounts(data.players, data.roleCountChanges))
			: named;
	};

	// How many seats are dealt each type in a buffet mode: the usual counts, with any changes the Storyteller made.
	// The characters' own bag changes don't come into it, as nobody has a character yet
	static getDealCounts = (players: number, changes: RoleCountChanges = {}) => {
		return GameLogic.getRoleCounts(players, [], [], changes).counts;
	};

	// The types a seat can be dealt
	static dealtRoles = [ RoleType.Townsfolk, RoleType.Outsider, RoleType.Minion, RoleType.Demon ];

	// Deals each seat a character type at random, so exactly counts[ type ] seats get each type; a seat's alignment follows its type
	static dealTypes = (game: Game, counts: Record<RoleType, number>): Game => {
		const types = Utility.shuffle(SetupLogic.dealtRoles.flatMap(r => Array.from({ length: Math.max(0, counts[ r ]) }, () => r)));
		if (types.length !== game.players.length) {
			throw new Error(`The type counts add up to ${types.length}, but there are ${game.players.length} players.`);
		}
		return {
			...game,
			players: game.players.map((p, n) => ({ ...p, dealtRole: types[ n ], alignment: CharacterLogic.getAlignment(types[ n ]) ?? p.alignment }))
		};
	};

	// The Storyteller can change the type a seat was dealt by hand; its alignment follows the new type
	static setDealtRole = (game: Game, playerID: string, role: RoleType): Game => {
		return {
			...game,
			players: game.players.map(p => p.id === playerID ? { ...p, dealtRole: role, alignment: CharacterLogic.getAlignment(role) ?? p.alignment } : p)
		};
	};

	// How many seats were dealt each type
	static countDealtRoles = (game: Game) => {
		return SetupLogic.dealtRoles.map(role => ({ role: role, count: game.players.filter(p => p.dealtRole === role).length }));
	};

	// Seats that don't have a character yet
	static getUncastPlayers = (game: Game) => {
		return game.players.filter(p => p.character === null);
	};

	// What a seat can pick in a buffet mode: pool characters of the type it was dealt, or one only that type may pick
	// (eg the Summoner, for a Demon); never a banned character, or a hidden one (eg the Drunk), which the Storyteller makes a pick into
	static getPickOptions = (game: Game, player: Player) => {
		const role = player.dealtRole;
		if (!role) {
			return [];
		}
		return ScriptLogic.getCharacters(game.script).filter(c => !c.buffet?.banned && !CharacterLogic.isHidden(c)
			&& (c.buffet?.pickableBy ? c.buffet.pickableBy.includes(role) : (c.role === role)));
	};

	// Records the character a player picked in a buffet mode, or clears it; their alignment stays as dealt.
	// Once every seat has a character, the setup reminders that can only go one way are placed
	static pickCharacter = (game: Game, playerID: string, characterID: string | null): Game => {
		const source = characterID ? ScriptLogic.getCharacters(game.script).find(c => c.id === characterID) ?? CharacterLogic.getCharacters().find(c => c.id === characterID) : null;
		if (characterID && !source) {
			return game;
		}
		const updated: Game = {
			...game,
			players: game.players.map(p => p.id === playerID ? { ...p, character: source ? Utility.copy(source) : null } : p)
		};
		const finished = (SetupLogic.getUncastPlayers(game).length > 0) && (SetupLogic.getUncastPlayers(updated).length === 0);
		return finished ? SetupLogic.autoPlaceModifiers(updated) : updated;
	};

	// Whether the Storyteller has changed any of the usual character type counts
	static hasRoleCountChanges = (changes: RoleCountChanges | undefined): changes is RoleCountChanges => {
		return Object.values(changes ?? {}).some(n => (n ?? 0) !== 0);
	};

	// What carries over when a game is re-racked: the players, the mode, the script, the Fabled and Loric, and any changed counts
	static getReRackInfo = (game: Game): SetupStart => {
		return {
			kind: 'rerack',
			playerNames: game.players.map(p => p.name),
			scriptID: game.script.id,
			otherCharacterIDs: game.otherCharacters.map(c => c.id),
			roleCountChanges: game.roleCountChanges ?? {},
			mode: game.mode,
			draftSettings: game.draft?.settings ?? null
		};
	};

	// What carries over when the same players play again: just them, and the mode they played
	static getRematchInfo = (game: Game): SetupStart => {
		return {
			kind: 'rematch',
			playerNames: game.players.map(p => p.name),
			scriptID: null,
			otherCharacterIDs: [],
			roleCountChanges: {},
			mode: game.mode,
			draftSettings: null
		};
	};

	// A new game of a script picked while browsing
	static getScriptStart = (scriptID: string): SetupStart => {
		return {
			kind: 'script',
			playerNames: null,
			scriptID: scriptID,
			otherCharacterIDs: [],
			roleCountChanges: {},
			mode: GameMode.Standard,
			draftSettings: null
		};
	};

	// Player modifiers that are (or may be) placed during setup
	static getSetupModifiers = (game: Game) => {
		return GameLogic.getPlayerModifiers(game).filter(m => m.modifier.data.setup !== 'no');
	};

	static findSetupModifier = (game: Game, selection: SetupSelection | null) => {
		if (selection?.type !== 'modifier') {
			return null;
		}
		return SetupLogic.getSetupModifiers(game).find(m => (m.player.id === selection.playerID) && (m.modifier.id === selection.modifierID)) ?? null;
	};

	// Required setup modifiers that aren't yet on enough players, or still need a character picked
	static getUnplacedModifiers = (game: Game) => {
		return SetupLogic.getSetupModifiers(game)
			.filter(m => m.modifier.data.setup === 'yes')
			.filter(m =>
				(m.modifier.data.playerIDs.length < (m.modifier.data.max ?? 1))
				|| GameLogic.getCharacterEffects(m.modifier).some(e => e.data.characterID === ''));
	};

	// A setup modifier that needs nothing more: on as many players as it takes, with any character it needs picked
	static isModifierPlaced = (modifier: PlayerModifier) => {
		return (modifier.data.playerIDs.length >= (modifier.data.max ?? 1))
			&& GameLogic.getCharacterEffects(modifier).every(e => e.data.characterID !== '');
	};

	// A player's own setup reminders that still need placing, eg the Drunk's when someone becomes the Drunk partway through the game;
	// the Storyteller places them, and then makes any choice on them (eg who the Drunk thinks they are)
	static getUnplacedSetupModifiers = (player: Player): PlayerModifier[] => {
		return (player.character?.modifiers ?? [])
			.filter(m => m.type === ModifierType.PlayerModifier)
			.filter(m => (m.data.setup === 'yes') && (m.data.playerIDs.length < (m.data.max ?? 1)));
	};

	// Places each required setup modifier that has no real choice of seat, eg the Drunk's own reminder,
	// or one whose only eligible players are exactly as many as it still needs
	static autoPlaceModifiers = (game: Game): Game => {
		let result = game;
		SetupLogic.getSetupModifiers(game)
			.filter(m => m.modifier.data.setup === 'yes')
			.forEach(({ player: owner, modifier: original }) => {
				// Re-read each one, as placing one reminder can change who another may go on
				const found = SetupLogic.getSetupModifiers(result).find(m => (m.player.id === owner.id) && (m.modifier.id === original.id));
				if (!found) {
					return;
				}
				const modifier = found.modifier;
				const needed = (modifier.data.max ?? 1) - modifier.data.playerIDs.length;
				const candidates = result.players.filter(p => !modifier.data.playerIDs.includes(p.id) && SetupLogic.isModifierEligible(result, found.player, modifier, p));
				if ((needed > 0) && (candidates.length > 0) && (candidates.length <= needed)) {
					result = GameLogic.setModifierPlayerIDs(result, owner.id, modifier.id, [ ...modifier.data.playerIDs, ...candidates.map(p => p.id) ]);
				}
			});
		return result;
	};

	// Seats the last characters, then places whatever setup reminders can only go one way
	static finishSeating = (before: Game, after: Game): Game => {
		return (before.bag.length > 0) && (after.bag.length === 0) ? SetupLogic.autoPlaceModifiers(after) : after;
	};

	// Every seat has a character, and every required setup modifier is on enough players, with any character it needs picked
	static isSetupComplete = (game: Game) => {
		return (SetupLogic.getUncastPlayers(game).length === 0) && (SetupLogic.getUnplacedModifiers(game).length === 0);
	};

	static beginGame = (game: Game): Game => {
		// Remember how the grimoire stood at the end of setup, for looking back
		const recorded = HistoryLogic.recordSnapshot(game);
		return PhaseLogic.addLog({
			...recorded,
			phase: { type: PhaseType.Night, number: 1 },
			history: {
				...recorded.history,
				nights: recorded.history.nights.length > 0 ? recorded.history.nights : [ Factory.createNight({ number: 1 }) ]
			}
		}, 'Night 1 begins');
	};

	// Puts a bag character in a seat; whoever was there goes back into the bag
	static assignCharacter = (game: Game, playerID: string, characterID: string): Game => {
		const character = game.bag.find(c => c.id === characterID);
		const player = game.players.find(p => p.id === playerID);
		if (!character || !player) {
			return game;
		}

		// Only this copy leaves the bag, if there's more than one (eg the Village Idiot)
		const bag = game.bag.filter(c => c !== character);
		if (player.character) {
			bag.push(player.character);
		}

		return {
			...game,
			bag: bag,
			players: game.players.map(p =>
				p.id === playerID
					? { ...p, character: character, alignment: CharacterLogic.getAlignment(character.role) ?? p.alignment }
					: p)
		};
	};

	// Passing the iPad round: the seats still to draw a character from the bag, clockwise from the seat at the top of the grimoire
	static getDrawOrder = (game: Game) => {
		const start = game.topSeat ?? 0;
		return game.players
			.map((_, n) => game.players[ (start + n) % game.players.length ])
			.filter(p => !p.character);
	};

	// A player draws from the bag. Whichever token they tap, their character comes from a seating of everyone still to draw
	// that keeps the seating modifiers possible (eg the Marionette next to the Demon), so the draw can't break them
	static drawCharacter = (game: Game, playerID: string): Game => {
		const character = SeatingLogic.assignRandomly(game).players.find(p => p.id === playerID)?.character ?? null;
		const player = game.players.find(p => p.id === playerID);
		if (!character || !player || player.character) {
			return game;
		}
		return SetupLogic.finishSeating(game, SetupLogic.assignCharacter(game, playerID, character.id));
	};

	// What a player is told they drew: their character, or for a hidden character (eg the Drunk), the one they believe they are
	static getDrawnCharacter = (game: Game, player: Player): Character | null => {
		if (!player.character) {
			return null;
		}
		const believedID = player.character.modifiers
			.flatMap(m => m.type === ModifierType.PlayerModifier ? m.data.effects : [])
			.flatMap(e => (e.type === EffectType.BelievesTheyAre) && e.data.characterID ? [ e.data.characterID ] : [])[ 0 ] ?? null;
		const believed = believedID ? [ ...ScriptLogic.getCharacters(game.script), ...CharacterLogic.getCharacters() ].find(c => c.id === believedID) : null;
		return believed ?? player.character;
	};

	// Whether a modifier can go on this player; misregistering players (eg the Spy or Recluse) count as what they might register as
	static isModifierEligible = (game: Game, owner: Player, modifier: PlayerModifier, player: Player) => {
		if (modifier.data.type === 'self') {
			return player.id === owner.id;
		}

		return modifier.data.restrictions.every(restriction => {
			switch (restriction) {
				case 'not_self':
					return player.id !== owner.id;
				case AlignmentType.Good:
				case AlignmentType.Evil:
					return (player.alignment === restriction) || GameLogic.canRegisterAs(game, player, restriction);
				default:
					return (player.character?.role === restriction) || GameLogic.canRegisterAs(game, player, restriction);
			}
		});
	};

	// A seat already holding the modifier can be clicked to take it off; otherwise it must be eligible, with room for another
	static canToggleModifier = (game: Game, owner: Player, modifier: PlayerModifier, player: Player) => {
		if (!SetupLogic.isModifierEligible(game, owner, modifier, player)) {
			return false;
		}
		const data = modifier.data;
		return data.playerIDs.includes(player.id) || (data.max === null) || (data.playerIDs.length < data.max);
	};

	static toggleModifier = (game: Game, owner: Player, modifier: PlayerModifier, player: Player): Game => {
		if (!SetupLogic.canToggleModifier(game, owner, modifier, player)) {
			return game;
		}
		return modifier.data.playerIDs.includes(player.id)
			? GameLogic.removeModifier(game, owner.id, modifier.id, player.id)
			: GameLogic.setModifierPlayerIDs(game, owner.id, modifier.id, [ ...modifier.data.playerIDs, player.id ]);
	};

	// The seats where clicking would do something with the current selection
	// While placing a character, only the seats that keep seating modifiers achievable are included, though any seat can be clicked
	static getTargetPlayerIDs = (game: Game, selection: SetupSelection | null): string[] => {
		if ((game.bag.length > 0) && (selection?.type === 'character')) {
			return SeatingLogic.getSuggestedPlayerIDs(game, selection.characterID) ?? game.players.map(p => p.id);
		}

		const selected = game.bag.length === 0 ? SetupLogic.findSetupModifier(game, selection) : null;
		if (selected) {
			return game.players.filter(p => SetupLogic.canToggleModifier(game, selected.player, selected.modifier, p)).map(p => p.id);
		}

		return [];
	};

	// What clicking a seat does with the current selection: the updated game, and whether the selection is used up
	// Returns null when the click isn't a setup action, so it selects the player instead
	static selectSeat = (game: Game, selection: SetupSelection | null, player: Player): { game: Game, clearSelection: boolean } | null => {
		if ((game.bag.length > 0) && (selection?.type === 'character')) {
			return { game: SetupLogic.finishSeating(game, SetupLogic.assignCharacter(game, player.id, selection.characterID)), clearSelection: true };
		}

		const selected = game.bag.length === 0 ? SetupLogic.findSetupModifier(game, selection) : null;
		if (selected) {
			const updated = SetupLogic.toggleModifier(game, selected.player, selected.modifier, player);
			const modifier = SetupLogic.findSetupModifier(updated, selection);
			return {
				game: updated,
				clearSelection: (updated !== game) && !selected.modifier.data.playerIDs.includes(player.id)
					&& (modifier !== null) && SetupLogic.isModifierPlaced(modifier.modifier)
			};
		}

		return null;
	};
}
