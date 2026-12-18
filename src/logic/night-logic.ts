import type { ChoiceOutcome, ChoiceOutcomeAction, ShowPlayer } from '../models/show-player';
import type { Night, NightStepRecord } from '../models/night';
import type { AlignmentType } from '../enums/alignment-type';
import { AnswerLogic } from './answer-logic';
import type { Character } from '../models/character';
import { CharacterLogic } from './character-logic';
import { EffectType } from '../enums/effect-type';
import { Factory } from './factory';
import type { Game } from '../models/game';
import { GameLogic } from './game-logic';
import { PhaseLogic } from './phase-logic';
import { PhaseType } from '../enums/phase-type';
import type { Player } from '../models/player';
import type { PlayerModifier } from '../models/modifier';
import { PlayerState } from '../enums/player-state';
import type { RevealItem } from '../models/reveal';
import { RevealLogic } from './reveal-logic';
import { RoleType } from '../enums/role-type';
import { ShowPlayerType } from '../enums/show-player-type';

// One entry in tonight's night order: a player (or group of players) being woken
export interface Wake {
	key: string;
	title: string;
	// The character whose ability this is; null for Minion / Demon info
	character: Character | null;
	// The players being woken
	players: Player[];
	// The player the night records are filed against; null for group wakes
	playerID: string | null;
	// The character the player believes they are, if it's not their real character (eg the Drunk)
	believedCharacterID: string | null;
	// For a player woken by another character's reminder on them (eg the Demon by the Lunatic's), that character's player:
	// it's their reminders that fill in the steps
	reminderOwnerID?: string;
	steps: ShowPlayer[];
}

export class NightLogic {
	// The side of the players being woken, for showing the right artwork; null if they're on different sides (or there are none)
	static getWakeAlignment = (wake: Wake): AlignmentType | null => {
		const first = wake.players[ 0 ]?.alignment ?? null;
		return wake.players.every(p => p.alignment === first) ? first : null;
	};

	// The night being run, or during the day, the night that comes next
	static getNightNumber = (game: Game) => {
		if (game.phase.type === PhaseType.Day) {
			return game.phase.number + 1;
		}
		return Math.max(1, game.phase.number);
	};

	static isFirstNight = (game: Game) => {
		return NightLogic.getNightNumber(game) === 1;
	};

	static getWakes = (game: Game): Wake[] => {
		const firstNight = NightLogic.isFirstNight(game);
		const order = CharacterLogic.getNightOrder(firstNight);
		// Living players, and dead ones who keep their ability (eg a Minion the Vigormortis killed)
		const alive = game.players.filter(p => GameLogic.isActive(game, p));
		const night = NightLogic.getNightNumber(game);

		const wakes: Wake[] = [];
		order.forEach(entry => {
			switch (entry) {
				case '_minion_info': {
					// A Poppy Grower with their ability stops evil learning each other
					if (!NightLogic.hasAbility(game, 'poppygrower')) {
						wakes.push(...NightLogic.getEvilInfoWakes(game, night, 'minions'));
					}
					return;
				}
				case '_demon_info': {
					if (!NightLogic.hasAbility(game, 'poppygrower')) {
						wakes.push(...NightLogic.getEvilInfoWakes(game, night, 'demon'));
					}
					return;
				}
				case 'snitch': {
					// The Snitch doesn't wake: each Minion is shown their own bluffs instead
					if (NightLogic.hasAbility(game, 'snitch')) {
						const snitch = CharacterLogic.getCharacter('snitch');
						alive
							.filter(p => p.character?.role === RoleType.Minion)
							.forEach(p => wakes.push({
								key: `${night}-snitch-${p.id}`,
								title: 'Minion bluffs',
								character: snitch,
								players: [ p ],
								playerID: p.id,
								believedCharacterID: null,
								steps: snitch.wakesFirstNight
							}));
					}
					return;
				}
				case 'poppygrower': {
					if (firstNight) {
						break;
					}
					// Once the Poppy Grower has died, evil learns each other at this point in the next night, if they haven't already;
					// a Poppy Grower killed later tonight (eg by the Demon) has already been passed, so that waits until tomorrow night
					const diedTonight = (p: Player) => (p.death?.phase.type === PhaseType.Night) && (p.death.phase.number === night);
					const died = game.players.some(p => (p.character?.id === 'poppygrower') && (p.state !== PlayerState.Alive) && !diedTonight(p));
					if (died && !NightLogic.hasEvilInfo(game, night)) {
						wakes.push(...NightLogic.getEvilInfoWakes(game, night, 'minions'), ...NightLogic.getEvilInfoWakes(game, night, 'demon'));
					}
					return;
				}
			}

			if (entry.startsWith('_')) {
				return;
			}

			const character = CharacterLogic.getCharacter(entry);
			const steps = firstNight ? character.wakesFirstNight : character.wakesOtherNights;
			if (steps.length === 0) {
				wakes.push(...NightLogic.getReminderWakes(game, entry, firstNight, night, false));
				return;
			}

			// Anyone who only believes they are this character goes first, so whoever learns their choices
			// (eg the Demon, from the Lunatic) does so before the real character acts
			alive
				.filter(p => NightLogic.getBelievedCharacterID(game, p) === entry)
				.forEach(p => wakes.push({
					key: `${night}-${entry}-${p.id}`,
					title: character.name,
					character: character,
					players: [ p ],
					playerID: p.id,
					believedCharacterID: entry,
					steps: steps
				}));

			wakes.push(...NightLogic.getReminderWakes(game, entry, firstNight, night, true));

			// Someone whose ability is about their own death (eg the Ravenkeeper) still wakes once they've died tonight,
			// or during the day just gone
			const diedJustNow = (p: Player) => !!p.death
				&& (((p.death.phase.type === PhaseType.Night) && (p.death.phase.number === night))
					|| ((p.death.phase.type === PhaseType.Day) && (p.death.phase.number === night - 1)));
			const waking = character.wakesAfterDeath
				? game.players.filter(p => alive.includes(p) || diedJustNow(p))
				: alive;

			waking
				.filter(p => p.character?.id === entry)
				// A Demon the Exorcist chose tonight doesn't wake to use their ability
				.filter(p => (character.role !== RoleType.Demon) || !NightLogic.isExorcised(game, p, night))
				.forEach(p => wakes.push({
					key: `${night}-${entry}-${p.id}`,
					title: character.name,
					character: character,
					players: [ p ],
					playerID: p.id,
					believedCharacterID: null,
					steps: steps
				}));

			wakes.push(...NightLogic.getReminderWakes(game, entry, firstNight, night, false));
		});

		return wakes;
	};

	// Where in the night order a player wakes: as the character they believe they are, if that character wakes tonight
	// (eg the Lunatic, as their Demon), or else at their own character's place
	private static getWakeSlot = (game: Game, player: Player, firstNight: boolean) => {
		const believedID = NightLogic.getBelievedCharacterID(game, player);
		const believed = believedID ? CharacterLogic.getCharacters().find(c => c.id === believedID) : null;
		const wakes = believed && ((firstNight ? believed.wakesFirstNight : believed.wakesOtherNights).length > 0);
		return wakes ? believedID : (player.character?.id ?? null);
	};

	// Players woken because a character's reminder is on them (eg the Demon, who learns who the Lunatic is),
	// straight after that character's player wakes. A reminder that stays on a player wakes them only once,
	// unless it's one that marks tonight's choice
	// believers: whether these are for players who only believe they are the character at this entry, or for real ones
	private static getReminderWakes = (game: Game, entry: string, firstNight: boolean, night: number, believers: boolean): Wake[] => {
		const earlier = game.history.nights.filter(n => n.number < night);
		return GameLogic.getPlayerModifiers(game)
			.filter(({ player: owner }) => GameLogic.isActive(game, owner) && (NightLogic.getWakeSlot(game, owner, firstNight) === entry)
				&& ((NightLogic.getBelievedCharacterID(game, owner) === entry) === believers))
			.flatMap(({ player: owner, modifier }) => modifier.data.effects.flatMap(effect => {
				if ((effect.type !== EffectType.IsWoken) || (effect.data.show.length === 0)
					|| (effect.data.nights === (firstNight ? 'other' : 'first'))) {
					return [];
				}
				const stepIDs = effect.data.show.map(s => s.id);
				return GameLogic.getPlacedPlayers(game, modifier)
					.filter(p => p.state === PlayerState.Alive)
					.filter(p => effect.data.repeats || !earlier.some(n => n.steps.some(r => stepIDs.includes(r.stepID) && (r.playerID === p.id) && !r.ignored)))
					.map(p => ({
						key: `${night}-${modifier.id}-${p.id}`,
						title: `${owner.character?.name ?? '?'}: ${modifier.label}`,
						character: owner.character,
						players: [ p ],
						playerID: p.id,
						believedCharacterID: null,
						reminderOwnerID: owner.id,
						steps: effect.data.show
					}));
			}));
	};

	// Whether a sober, healthy Exorcist with their ability chose this player tonight
	private static isExorcised = (game: Game, player: Player, night: number) => {
		const stepIDs = CharacterLogic.getCharacter('exorcist').wakesOtherNights
			.filter(s => s.type === ShowPlayerType.ChoosePlayers)
			.map(s => s.id);
		const records = game.history.nights.find(n => n.number === night)?.steps ?? [];
		return records
			.filter(r => stepIDs.includes(r.stepID) && !r.ignored && r.playerIDs.includes(player.id))
			.some(r => {
				const exorcist = GameLogic.findPlayer(game, r.playerID);
				return !!exorcist && GameLogic.isActive(game, exorcist)
					&& !GameLogic.getEffectsOnPlayer(game, exorcist).some(e => (e.type === EffectType.IsDrunk) || (e.type === EffectType.IsPoisoned));
			});
	};

	// Whether a living player (or a dead one who keeps their ability) really is this character and isn't drunk or poisoned
	static hasAbility = (game: Game, characterID: string) => {
		return game.players
			.filter(p => GameLogic.isActive(game, p) && (p.character?.id === characterID))
			.some(p => !GameLogic.getEffectsOnPlayer(game, p).some(e => (e.type === EffectType.IsDrunk) || (e.type === EffectType.IsPoisoned)));
	};

	static reconsideredStepID = '_reconsidered';

	// Whale Buffet: on Night 1, evil learns which characters players were asked to reconsider; null if there are none
	private static getReconsideredStep = (game: Game, night: number) => {
		return (night === 1) && (game.reconsidered.length > 0)
			? Factory.createShowPlayerCharacter({ id: NightLogic.reconsideredStepID, text: NightLogic.groupStepTexts[ NightLogic.reconsideredStepID ], note: 'Players were asked to pick again instead' })
			: null;
	};

	// Minion info (who the Demon is, and the other Minions) or Demon info (who the Minions are, and the bluffs)
	// Evil only learns each other in games of 7 or more; in a smaller Whale Buffet game they're still told about reconsidered characters
	static getEvilInfoWakes = (game: Game, night: number, which: 'minions' | 'demon'): Wake[] => {
		const role = which === 'minions' ? RoleType.Minion : RoleType.Demon;
		const alive = game.players.filter(p => p.state === PlayerState.Alive);
		// Anyone who only believes they are a Minion (eg the Devil) wakes with the real Minions, as if they were one
		const believesMinion = (p: Player) => (which === 'minions') && (p.character?.role !== RoleType.Minion)
			&& (CharacterLogic.getCharacters().find(c => c.id === NightLogic.getBelievedCharacterID(game, p))?.role === RoleType.Minion);
		const players = alive.filter(p => (p.character?.role === role) || believesMinion(p));
		const reconsidered = NightLogic.getReconsideredStep(game, night);
		const small = game.players.length < 7;
		if (small && !reconsidered) {
			return [];
		}

		// Anyone who only believes they are a Demon (eg the Lunatic) gets Demon info of their own, which the Storyteller can make up.
		// Its steps aren't the real Demon's, so the bluffs they're shown don't become the game's bluffs.
		const believers: Wake[] = alive
			.filter(p => !small && (which === 'demon') && (p.character?.role !== RoleType.Demon))
			.map(p => ({ player: p, believed: CharacterLogic.getCharacters().find(c => c.id === NightLogic.getBelievedCharacterID(game, p)) }))
			.filter(b => b.believed?.role === RoleType.Demon)
			.map(b => ({
				key: `${night}-_demon_info-${b.player.id}`,
				title: 'Demon info',
				character: b.believed ?? null,
				players: [ b.player ],
				playerID: b.player.id,
				believedCharacterID: b.believed?.id ?? null,
				steps: [
					Factory.createShowPlayerMinionsAre({ id: '_believed_demon_info_minions', text: NightLogic.groupStepTexts._believed_demon_info_minions, note: 'Real or made-up Minions' }),
					Factory.createShowPlayerBluffsAre({ id: '_believed_demon_info_bluffs', text: NightLogic.groupStepTexts._believed_demon_info_bluffs })
				]
			}));

		if (players.length === 0) {
			return believers;
		}

		const entry = which === 'minions' ? '_minion_info' : '_demon_info';
		const info = which === 'minions' ?
			[
				Factory.createShowPlayerDemonIs({ id: '_minion_info_demon', text: NightLogic.groupStepTexts._minion_info_demon })
			]
			:
			[
				Factory.createShowPlayerMinionsAre({ id: '_demon_info_minions', text: NightLogic.groupStepTexts._demon_info_minions }),
				Factory.createShowPlayerBluffsAre({ id: NightLogic.demonBluffsStepID, text: NightLogic.groupStepTexts[ NightLogic.demonBluffsStepID ] })
			];
		return [ {
			key: `${night}-${entry}`,
			title: which === 'minions' ? 'Minion info' : 'Demon info',
			character: null,
			players: players,
			playerID: null,
			believedCharacterID: null,
			steps: [ ...(small ? [] : info), ...(reconsidered ? [ reconsidered ] : []) ]
		}, ...believers ];
	};

	static demonBluffsStepID = '_demon_info_bluffs';

	// What the steps of Minion and Demon info (which aren't any character's) say, so their records can be described later
	static groupStepTexts: Record<string, string> = {
		_minion_info_demon: 'This is your Demon',
		_demon_info_minions: 'These are your Minions',
		[ NightLogic.demonBluffsStepID ]: 'These characters are not in play',
		_believed_demon_info_minions: 'These are your Minions',
		_believed_demon_info_bluffs: 'These characters are not in play',
		[ NightLogic.reconsideredStepID ]: 'These characters were reconsidered'
	};

	// Whether a group wake's record (filed against no-one) was shown to this player:
	// Minion info to the Minions, Demon info to the Demon, and anything else they both learn to either
	static isGroupRecordFor = (record: NightStepRecord, player: Player) => {
		if (record.playerID !== null) {
			return false;
		}
		const role = player.character?.role;
		if (record.stepID.startsWith('_minion_info')) {
			return role === RoleType.Minion;
		}
		if (record.stepID.startsWith('_demon_info')) {
			return role === RoleType.Demon;
		}
		return (role === RoleType.Minion) || (role === RoleType.Demon);
	};

	// Whether Minion or Demon info was shown or skipped on an earlier night
	private static hasEvilInfo = (game: Game, night: number) => {
		const stepIDs = [ '_minion_info_demon', '_minion_info_minions', '_demon_info_minions', NightLogic.demonBluffsStepID ];
		return game.history.nights
			.filter(n => n.number < night)
			.some(n => n.steps.some(r => stepIDs.includes(r.stepID)));
	};

	static getBelievedCharacterID = (game: Game, player: Player) => {
		const effect = GameLogic.getEffectsOnPlayer(game, player)
			.find(e => e.type === EffectType.BelievesTheyAre);

		return (effect && effect.type === EffectType.BelievesTheyAre && effect.data.characterID) ? effect.data.characterID : null;
	};

	// Builds the reveal items for a wake, pre-filled from the game state, or from tonight's records if it has already been shown
	// Null entries are Storyteller-only steps
	static createItems = (game: Game, wake: Wake): (RevealItem | null)[] => {
		const player = wake.players.length === 1 ? wake.players[ 0 ] : null;
		const night = NightLogic.getNight(game);

		const items = wake.steps.map(step => {
			let item = RevealLogic.createItem(step, game, player);
			if (item && (step.id === NightLogic.reconsideredStepID) && (item.content.type === 'characters')) {
				item = { ...item, content: { ...item.content, characterIDs: [ ...game.reconsidered ] } };
			}
			if (item && (item.content.type === 'you_are') && wake.believedCharacterID) {
				// Show the player the character they believe they are, not their real one
				item = { ...item, content: { ...item.content, characterID: wake.believedCharacterID } };
			}
			if (item) {
				item = NightLogic.fillFromReminders(game, wake, step, item);
			}

			const record = night.steps.find(r => (r.stepID === step.id) && (r.playerID === wake.playerID));
			return item && record && (!record.ignored || NightLogic.isQuestion(item)) ? NightLogic.applyRecord(item, record) : item;
		});

		// Fill in answers the app can work out, unless there's a reason the Storyteller might give a different one,
		// or the step has already been recorded tonight. Answers that depend on a choice wait for it.
		return items.map((item, index) => {
			const step = wake.steps[ index ];
			const rule = AnswerLogic.getRule(step);
			if (!item || !rule || AnswerLogic.needsChoice(rule) || night.steps.some(r => (r.stepID === step.id) && (r.playerID === wake.playerID))) {
				return item;
			}
			const answer = AnswerLogic.workOut(game, wake, items, index);
			return (answer && (answer.cautions.length === 0)) ? AnswerLogic.apply(item, answer) : item;
		});
	};

	// Fills in the later steps whose answers depend on the choice at this index, unless there's a reason to give a different answer
	static fillChosenAnswers = (game: Game, wake: Wake, items: (RevealItem | null)[], index: number): (RevealItem | null)[] => {
		return items.map((item, i) => {
			const rule = AnswerLogic.getRule(wake.steps[ i ]);
			if (!item || (i <= index) || !rule || !AnswerLogic.needsChoice(rule)) {
				return item;
			}
			const answer = AnswerLogic.workOut(game, wake, items, i);
			return (answer && (answer.cautions.length === 0)) ? AnswerLogic.apply(item, answer) : item;
		});
	};

	// Fills Prompt, Character and Player steps from the setup reminders the waking character placed (eg the Washerwoman's Townsfolk and Wrong),
	// or from the character whose reminder woke them (eg the Demon learning the King)
	static fillFromReminders = (game: Game, wake: Wake, step: ShowPlayer, item: RevealItem): RevealItem => {
		// Someone who only believes they are this character placed no reminders, so there's nothing to go on
		if (!wake.playerID || wake.believedCharacterID) {
			return item;
		}

		const ownerID = wake.reminderOwnerID ?? wake.playerID;
		const getModifier = (modifierID: string) => GameLogic.findPlayerModifier(game, ownerID, modifierID);
		// A reminder that goes on its own character counts as being on its owner (eg the Lunatic's)
		const holds = (player: Player, modifierID: string) => {
			const modifier = getModifier(modifierID);
			return !!modifier && (modifier.data.playerIDs.includes(player.id) || ((modifier.data.type === 'self') && (player.id === ownerID)));
		};

		if ((step.type === ShowPlayerType.Prompt) && step.data?.fromReminder) {
			const secret = GameLogic.getSecretText(getModifier(step.data.fromReminder));
			// eg 'Your secret word is…' becomes 'Your secret word is “banana”'
			return secret ? { ...item, text: `${item.text.replace(/(…|\.\.\.|:)\s*$/, '').trimEnd()} “${secret}”` } : item;
		}

		// The character a reminder belongs to, for someone that reminder wakes (eg the King, for the Demon)
		const owner = wake.reminderOwnerID ? GameLogic.findPlayer(game, wake.reminderOwnerID) : null;
		if ((step.type === ShowPlayerType.Character) && step.data?.fromOwner && (item.content.type === 'characters')) {
			return owner?.character ? { ...item, content: { ...item.content, characterIDs: [ owner.character.id ] } } : item;
		}

		if ((step.type === ShowPlayerType.Character) && step.data?.fromReminder && (item.content.type === 'characters')) {
			const modifier = getModifier(step.data.fromReminder);
			const holder = game.players.find(p => modifier?.data.playerIDs.includes(p.id));
			const roles = (modifier?.data.restrictions ?? []).filter(r => Object.values(RoleType).includes(r as RoleType));
			// A misregistering holder (eg a Recluse shown as a Minion) needs the Storyteller to pick the character
			if (holder?.character && ((roles.length === 0) || roles.includes(holder.character.role))) {
				return { ...item, content: { ...item.content, characterIDs: [ holder.character.id ] } };
			}
			return item;
		}

		if ((step.type === ShowPlayerType.Player) && (((step.data?.fromReminders.length ?? 0) > 0) || step.data?.fromOwner) && (item.content.type === 'players')) {
			const modifierIDs = step.data.fromReminders;
			// Seat order, so the correct player isn't always the first one shown
			const holders = game.players.filter(p => (step.data.fromOwner && (p.id === owner?.id)) || modifierIDs.some(id => holds(p, id)));
			const shown = holders.slice(0, step.data.count);
			return shown.length > 0 ? { ...item, content: { ...item.content, playerIDs: shown.map(p => p.id) } } : item;
		}

		return item;
	};

	static applyRecord = (item: RevealItem, record: NightStepRecord): RevealItem => {
		const content = item.content;
		switch (content.type) {
			case 'you_are':
				return { ...item, content: { ...content, characterID: record.characterIDs[ 0 ] ?? null, alignment: record.alignment } };
			case 'characters':
			case 'choose_characters':
				return { ...item, content: { ...content, characterIDs: record.characterIDs } };
			case 'players':
			case 'choose_players':
				return { ...item, content: { ...content, playerIDs: record.playerIDs } };
			case 'alignment':
				return { ...item, content: { ...content, alignment: record.alignment ?? content.alignment } };
			case 'number':
				return { ...item, content: { ...content, value: record.number ?? content.value } };
			case 'yes_no':
				return { ...item, content: { ...content, value: record.yesNo ?? content.value } };
			case 'choose_yes_no':
				return { ...item, content: { ...content, value: record.yesNo } };
			default:
				return item;
		}
	};

	static getNight = (game: Game): Night => {
		const number = NightLogic.getNightNumber(game);
		return game.history.nights.find(n => n.number === number) ?? Factory.createNight({ number: number });
	};

	static isQuestion = (item: RevealItem | null): boolean => {
		switch (item?.content.type) {
			case 'choose_players':
			case 'choose_characters':
			case 'choose_yes_no':
				return true;
			default:
				return false;
		}
	};

	static isAnswerValid = (item: RevealItem): boolean => {
		switch (item.content.type) {
			case 'choose_players':
				return item.content.playerIDs.length >= item.content.min && item.content.playerIDs.length <= item.content.max;
			case 'choose_characters':
				return item.content.characterIDs.length >= item.content.min && item.content.characterIDs.length <= item.content.max;
			case 'choose_yes_no':
				return item.content.value !== null;
			default:
				return false;
		}
	};

	// Whether a choice has as many picks as it can take (or a yes or no), so it's ready to be done
	static isAnswerFull = (item: RevealItem): boolean => {
		switch (item.content.type) {
			case 'choose_players':
				return item.content.playerIDs.length === item.content.max;
			case 'choose_characters':
				return item.content.characterIDs.length === item.content.max;
			case 'choose_yes_no':
				return item.content.value !== null;
			default:
				return false;
		}
	};

	static hasAnswer = (item: RevealItem): boolean => {
		switch (item.content.type) {
			case 'choose_players':
				return item.content.playerIDs.length > 0;
			case 'choose_characters':
				return item.content.characterIDs.length > 0;
			case 'choose_yes_no':
				return item.content.value !== null;
			default:
				return false;
		}
	};

	// The most things a reveal shows at once, so the reveal screen never has to scroll
	static maxShownAtOnce = 2;

	// Splits a wake into what's shown together: a stage ends at each step where the player chooses something,
	// so their answer is known before the next stage (eg the Fortune Teller's yes / no) is shown, and no stage shows more than two things
	static getStages = (items: (RevealItem | null)[]): number[][] => {
		const stages: number[][] = [];
		let current: number[] = [];
		const end = () => {
			if (current.length > 0) {
				stages.push(...NightLogic.splitStage(items, current));
			}
			current = [];
		};
		items.forEach((item, index) => {
			current.push(index);
			if (NightLogic.isQuestion(item)) {
				end();
			}
		});
		end();
		return stages;
	};

	// Splits a stage into screens of at most two things. It's counted from the end, so a question keeps the step before it,
	// and the last things shown stay together (eg the Lunatic's 'You are' on its own, then their Minions and bluffs).
	// Steps that show nothing (Storyteller actions) go with the screen after them.
	static splitStage = (items: (RevealItem | null)[], stage: number[]): number[][] => {
		const screens: number[][] = [];
		let screen: number[] = [];
		let shown = 0;
		[ ...stage ].reverse().forEach(index => {
			if (items[ index ] && (shown === NightLogic.maxShownAtOnce)) {
				screens.unshift(screen);
				screen = [];
				shown = 0;
			}
			screen.unshift(index);
			if (items[ index ]) {
				shown += 1;
			}
		});
		if (screen.length > 0) {
			screens.unshift(screen);
		}
		return screens;
	};

	// Whether any step of the wake (or of the given steps) has been shown tonight
	static isShown = (game: Game, wake: Wake, indices?: number[]) => {
		const night = NightLogic.getNight(game);
		return wake.steps
			.filter((_, index) => !indices || indices.includes(index))
			.some(step => night.steps.some(r => (r.stepID === step.id) && (r.playerID === wake.playerID) && !r.ignored));
	};

	static isStarted = (game: Game, wake: Wake, indices?: number[]) => {
		const night = NightLogic.getNight(game);
		return wake.steps
			.filter((_, index) => !indices || indices.includes(index))
			.some(step => night.steps.some(r => (r.stepID === step.id) && (r.playerID === wake.playerID)));
	};

	static isComplete = (game: Game, wake: Wake, indices: number[]) => {
		const night = NightLogic.getNight(game);
		return wake.steps
			.filter((_, index) => indices.includes(index))
			.every(step => night.steps.some(r => (r.stepID === step.id) && (r.playerID === wake.playerID) && (r.answerComplete !== false)));
	};

	// A stage is done once every step in it is complete and any choice outcome it led to has been placed or skipped
	static isStageDone = (game: Game, wake: Wake, indices: number[]) => {
		const night = NightLogic.getNight(game);
		return NightLogic.isComplete(game, wake, indices)
			&& wake.steps
				.filter((_, index) => indices.includes(index))
				.every(step => !night.steps.some(r => (r.stepID === step.id) && (r.playerID === wake.playerID) && (r.outcomeDone === false)));
	};

	static recordShown = (game: Game, wake: Wake, items: (RevealItem | null)[], indices?: number[]): Game => {
		return NightLogic.recordSteps(game, wake, items, indices, false);
	};

	static recordIgnored = (game: Game, wake: Wake, items: (RevealItem | null)[], indices: number[]): Game => {
		return NightLogic.recordSteps(game, wake, items, indices, true);
	};

	static recordAnswer = (game: Game, wake: Wake, items: (RevealItem | null)[], index: number): Game => {
		const step = wake.steps[ index ];
		const record = NightLogic.getNight(game).steps.find(r => (r.stepID === step.id) && (r.playerID === wake.playerID));
		if (!record || !NightLogic.isQuestion(items[ index ])) {
			throw new Error('Cannot record an answer before the question is shown or ignored');
		}
		const updated = NightLogic.recordSteps(game, wake, items, [ index ], record.ignored === true);
		return NightLogic.setAnswerComplete(updated, wake, index, false);
	};

	static completeAnswer = (game: Game, wake: Wake, item: RevealItem, index: number): Game => {
		const night = NightLogic.getNight(game);
		const step = wake.steps[ index ];
		const record = night.steps.find(r => (r.stepID === step.id) && (r.playerID === wake.playerID));
		if (!record) {
			throw new Error('Cannot complete a question before it is shown or ignored');
		}
		// A question can be completed without an answer (eg the Ravenkeeper didn't die, or the player chose no-one),
		// but not with a partial one
		if (!NightLogic.isAnswerValid(item) && NightLogic.hasAnswer(item)) {
			throw new Error('Cannot complete a question without a valid answer');
		}
		const completed = NightLogic.setAnswerComplete(game, wake, index, true);
		// A choice that can place a reminder (or kill, or revive) now waits for the Storyteller to apply or skip it
		// A character choice may name nobody in play: then there's nothing to place (eg the Courtier's Drunk),
		// but a kill still waits, as the Storyteller chooses who dies instead (the Ojo)
		const choice = NightLogic.getChoiceOutcome(game, wake, index);
		const hasOutcome = (NightLogic.hasAnswer(item) && (choice !== null)
			&& ((NightLogic.getChosenForOutcome(game, item).length > 0) || (choice.outcome.action === 'kill')))
			|| (NightLogic.getCharacterChange(completed, wake, index) !== null);
		return hasOutcome ? NightLogic.setOutcomeDone(completed, wake, index, false) : completed;
	};

	// After a gate question (eg 'Do you want to use your ability?') is answered: a no skips the rest of the wake,
	// and a yes brings back anything an earlier no skipped. Steps the Storyteller already dealt with are left alone.
	static applyGate = (game: Game, wake: Wake, items: (RevealItem | null)[], index: number): Game => {
		const step = wake.steps[ index ];
		const item = items[ index ];
		if ((step?.type !== ShowPlayerType.ChooseYesNo) || !step.data?.gate || (item?.content.type !== 'choose_yes_no')) {
			return game;
		}

		const night = NightLogic.getNight(game);
		const recordOf = (i: number) => night.steps.find(r => (r.stepID === wake.steps[ i ].id) && (r.playerID === wake.playerID));
		const later = wake.steps.map((_, i) => i).filter(i => i > index);

		if (item.content.value === false) {
			const unrecorded = later.filter(i => !recordOf(i));
			let updated = NightLogic.recordSteps(game, wake, items, unrecorded, true);
			unrecorded.forEach(i => {
				updated = NightLogic.updateRecord(updated, wake, i, r => ({ ...r, skipped: true, answerComplete: NightLogic.isQuestion(items[ i ]) ? true : r.answerComplete }));
			});
			return updated;
		}

		const skippedIDs = later.filter(i => recordOf(i)?.skipped).map(i => wake.steps[ i ].id);
		if (skippedIDs.length === 0) {
			return game;
		}
		return {
			...game,
			history: {
				...game.history,
				nights: game.history.nights.map(n => n.number === night.number
					? { ...n, steps: n.steps.filter(r => !((r.playerID === wake.playerID) && skippedIDs.includes(r.stepID))) }
					: n)
			}
		};
	};

	// Whether these steps were skipped because the player chose not to use their ability
	static isSkipped = (game: Game, wake: Wake, indices: number[]) => {
		const night = NightLogic.getNight(game);
		return wake.steps
			.filter((_, index) => indices.includes(index))
			.every(step => night.steps.some(r => (r.stepID === step.id) && (r.playerID === wake.playerID) && r.skipped));
	};

	// The Storyteller chose not to apply a choice's outcome
	static skipChoiceOutcome = (game: Game, wake: Wake, index: number): Game => {
		return NightLogic.setOutcomeDone(game, wake, index, true);
	};

	private static setAnswerComplete = (game: Game, wake: Wake, index: number, complete: boolean): Game => {
		return NightLogic.updateRecord(game, wake, index, r => ({ ...r, answerComplete: complete }));
	};

	private static setOutcomeDone = (game: Game, wake: Wake, index: number, done: boolean): Game => {
		return NightLogic.updateRecord(game, wake, index, r => ({ ...r, outcomeDone: done }));
	};

	private static updateRecord = (game: Game, wake: Wake, index: number, update: (record: NightStepRecord) => NightStepRecord): Game => {
		const night = NightLogic.getNight(game);
		const step = wake.steps[ index ];
		return {
			...game,
			history: {
				...game.history,
				nights: game.history.nights.map(n => n.number === night.number
					? { ...n, steps: n.steps.map(r => (r.stepID === step.id) && (r.playerID === wake.playerID) ? update(r) : r) }
					: n)
			}
		};
	};

	private static recordSteps = (game: Game, wake: Wake, items: (RevealItem | null)[], indices: number[] | undefined, ignored: boolean): Game => {
		const night = NightLogic.getNight(game);
		const steps = wake.steps.filter((_, index) => !indices || indices.includes(index));

		const records = steps.map(step => {
			const index = wake.steps.indexOf(step);
			const record: NightStepRecord = Factory.createNightStepRecord({ stepID: step.id, playerID: wake.playerID });
			const previous = night.steps.find(r => (r.stepID === step.id) && (r.playerID === wake.playerID));
			const item = items[ index ];
			if (NightLogic.isQuestion(item)) {
				record.answerComplete = previous ? previous.answerComplete ?? true : false;
			}
			if (previous?.outcomeDone !== undefined) {
				record.outcomeDone = previous.outcomeDone;
			}
			if (ignored) {
				record.ignored = true;
			}
			if (ignored && !NightLogic.isQuestion(item)) {
				return record;
			}
			switch (item?.content.type) {
				case 'you_are':
					record.characterIDs = item.content.characterID ? [ item.content.characterID ] : [];
					record.alignment = item.content.alignment;
					break;
				case 'characters':
				case 'choose_characters':
					record.characterIDs = item.content.characterIDs;
					break;
				case 'players':
				case 'choose_players':
					record.playerIDs = item.content.playerIDs;
					break;
				case 'alignment':
					record.alignment = item.content.alignment;
					break;
				case 'number':
					record.number = item.content.value;
					break;
				case 'yes_no':
				case 'choose_yes_no':
					record.yesNo = item.content.value;
					break;
			}
			return record;
		});

		const updatedNight: Night = {
			...night,
			steps: [
				...night.steps.filter(r => !(steps.some(s => s.id === r.stepID) && (r.playerID === wake.playerID))),
				...records
			]
		};

		return {
			...NightLogic.recordBluffs(game, wake, steps, records),
			history: {
				...game.history,
				nights: [
					...game.history.nights.filter(n => n.number !== night.number),
					updatedNight
				].sort((a, b) => a.number - b.number)
			}
		};
	};

	// Remembers the bluffs each woken player was shown; the Demon's are also the game's bluffs
	private static recordBluffs = (game: Game, wake: Wake, steps: ShowPlayer[], records: NightStepRecord[]): Game => {
		let updated = game;
		steps.forEach((step, n) => {
			const record = records[ n ];
			if ((step.type !== ShowPlayerType.BluffsAre) || record.ignored) {
				return;
			}
			const bluffs = record.characterIDs.map(CharacterLogic.getCharacter);
			updated = {
				...updated,
				players: updated.players.map(p => wake.players.some(w => w.id === p.id) ? { ...p, bluffs: bluffs } : p),
				bluffs: step.id === NightLogic.demonBluffsStepID ? bluffs : updated.bluffs
			};
		});
		return updated;
	};

	// The outcome a choice step has: of choosing players, or of choosing characters (applied to whoever has them)
	private static getStepOutcome = (step: ShowPlayer | undefined): ChoiceOutcome | null => {
		switch (step?.type) {
			case ShowPlayerType.ChoosePlayers:
			case ShowPlayerType.ChooseCharacters:
				return step.data.outcome ?? null;
			default:
				return null;
		}
	};

	// The reminder a choice can place (killing or reviving as it does), if the waking character's choice can be acted on;
	// with the reminders for later picks, where they differ (eg the Harpy's 2nd)
	static getChoiceOutcome = (game: Game, wake: Wake, index: number) => {
		const outcome = NightLogic.getStepOutcome(wake.steps[ index ]);
		if (!outcome || !wake.playerID || wake.believedCharacterID) {
			return null;
		}

		const ownerID = wake.reminderOwnerID ?? wake.playerID;
		const modifier = GameLogic.findPlayerModifier(game, ownerID, outcome.modifierID);
		const inOrder = (outcome.inOrder ?? []).map(id => GameLogic.findPlayerModifier(game, ownerID, id));
		if (!modifier || (modifier.data.type !== 'assigned') || inOrder.some(m => !m || (m.data.type !== 'assigned'))) {
			return null;
		}

		return { outcome: outcome, modifier: modifier, inOrder: inOrder.filter(m => m !== null) };
	};

	// A change of character a choice leads to: who becomes what, and on what team. Worked out from tonight's records,
	// so it follows the answers as recorded. Null if the step has no change, or (for a swap) nothing happens
	static getCharacterChange = (game: Game, wake: Wake, index: number) => {
		const step = wake.steps[ index ];
		const change = ((step?.type === ShowPlayerType.ChoosePlayers) || (step?.type === ShowPlayerType.ChooseCharacters)) ? step.data.change ?? null : null;
		if (!change || !wake.playerID || wake.believedCharacterID) {
			return null;
		}

		const night = NightLogic.getNight(game);
		const recordOf = (i: number) => night.steps.find(r => (r.stepID === wake.steps[ i ].id) && (r.playerID === wake.playerID) && !r.ignored);
		const changes: { player: Player, characterID: string, alignment: AlignmentType }[] = [];

		if (change.type === 'become') {
			const characterIDs = recordOf(index)?.characterIDs ?? [];
			// The players picked in the nearest earlier choice in this wake
			let playerIDs: string[] = [];
			for (let i = index - 1; i >= 0; i--) {
				if (wake.steps[ i ].type === ShowPlayerType.ChoosePlayers) {
					playerIDs = recordOf(i)?.playerIDs ?? [];
					break;
				}
			}
			playerIDs.forEach((id, n) => {
				const player = GameLogic.findPlayer(game, id);
				if (player && characterIDs[ n ]) {
					changes.push({ player: player, characterID: characterIDs[ n ], alignment: change.alignment === 'keep' ? player.alignment : change.alignment });
				}
			});
		} else {
			const chooser = GameLogic.findPlayer(game, wake.playerID);
			const target = GameLogic.findPlayer(game, recordOf(index)?.playerIDs[ 0 ] ?? null);
			if (!chooser?.character || !target?.character || (target.character.role !== RoleType.Demon)) {
				return null;
			}
			changes.push({ player: chooser, characterID: target.character.id, alignment: target.alignment });
			changes.push({ player: target, characterID: chooser.character.id, alignment: chooser.alignment });
		}

		return changes.length > 0 ? { change: change, changes: changes } : null;
	};

	static applyCharacterChange = (game: Game, wake: Wake, index: number): Game => {
		const planned = NightLogic.getCharacterChange(game, wake, index);
		if ((game.phase.type !== PhaseType.Night) || !planned || !NightLogic.isComplete(game, wake, [ index ])) {
			throw new Error('Cannot apply this character change');
		}

		let updated = game;
		planned.changes.forEach(c => {
			updated = PhaseLogic.changeCharacter(updated, c.player.id, c.characterID);
			updated = PhaseLogic.setAlignment(updated, c.player.id, c.alignment);
		});
		// The old Demon, now with the chooser's character, gets its reminder (eg the Snake Charmer's poison)
		if ((planned.change.type === 'swap_with_demon') && planned.change.modifierID) {
			const oldDemon = planned.changes[ 1 ].player;
			updated = GameLogic.placeModifier(updated, oldDemon.id, planned.change.modifierID, oldDemon.id);
		}
		return NightLogic.setOutcomeDone(updated, wake, index, true);
	};

	// Who a choice picked: the players chosen, in the order they were picked, or whoever has the characters chosen
	static getChosenForOutcome = (game: Game, item: RevealItem | null): string[] => {
		switch (item?.content.type) {
			case 'choose_players':
				return item.content.playerIDs;
			case 'choose_characters': {
				const ids = item.content.characterIDs;
				return game.players.filter(p => p.character && ids.includes(p.character.id)).map(p => p.id);
			}
			default:
				return [];
		}
	};

	// Only living players can be killed, and only dead ones revived
	static isOutcomeTarget = (player: Player, action: ChoiceOutcomeAction) => {
		return ((action !== 'kill') || (player.state === PlayerState.Alive)) && ((action !== 'revive') || (player.state !== PlayerState.Alive));
	};

	static getOutcomeTargets = (game: Game, action: ChoiceOutcomeAction) => {
		return game.players.filter(p => NightLogic.isOutcomeTarget(p, action));
	};

	// Reminders given in order go one to each player picked, so no more players than there are reminders
	static isOutcomeSelectionValid = (modifier: PlayerModifier, playerIDs: string[], inOrder: PlayerModifier[] = []) => {
		const max = inOrder.length > 0 ? inOrder.length + 1 : modifier.data.max;
		return (playerIDs.length > 0) && ((max === null) || (playerIDs.length <= max));
	};

	// The wording for applying a choice outcome
	static getOutcomeLabels = (action: ChoiceOutcomeAction, modifier: PlayerModifier) => {
		switch (action) {
			case 'kill':
				return { title: 'Confirm deaths', button: 'Kill Selected Players' };
			case 'revive':
				return { title: 'Confirm resurrection', button: 'Revive Selected Players' };
			case 'place':
				return { title: `Place ${modifier.label} reminder`, button: 'Place Reminder' };
		}
	};

	// Players picked in a wake, who might register as something else (eg the Recluse as a Minion)
	static getPickedPlayerIDs = (items: (RevealItem | null)[]) => {
		return items.flatMap(item => {
			switch (item?.content.type) {
				case 'players':
				case 'choose_players':
					return item.content.playerIDs;
				default:
					return [];
			}
		});
	};

	static isWakeShown = (game: Game, wake: Wake, items: (RevealItem | null)[]) => {
		return NightLogic.getStages(items).every(stage => NightLogic.isShown(game, wake, stage));
	};

	// The steps of the stages that have already been shown, whose records should follow any edits
	static getShownIndices = (game: Game, wake: Wake, items: (RevealItem | null)[]) => {
		return NightLogic.getStages(items).filter(stage => NightLogic.isShown(game, wake, stage)).flat();
	};

	// The items at these steps that have something to show
	static getItemsToShow = (items: (RevealItem | null)[], indices: number[]) => {
		return indices.map(i => items[ i ]).filter(i => i !== null);
	};

	// Whether a stage has anything to show the player, and which of its steps (if any) asks them a question
	static getStageInfo = (items: (RevealItem | null)[], stage: number[]) => {
		const questionIndex = stage.find(i => NightLogic.isQuestion(items[ i ]));
		return {
			hasAnythingToShow: stage.some(i => items[ i ] !== null),
			questionIndex: questionIndex ?? null
		};
	};

	// Whether an answered choice has an outcome the Storyteller can now apply
	static hasOutcomeToApply = (wake: Wake, index: number, item: RevealItem) => {
		return !!NightLogic.getStepOutcome(wake.steps[ index ]) && !wake.believedCharacterID && NightLogic.hasAnswer(item);
	};

	static isWakeComplete = (game: Game, wake: Wake, items: (RevealItem | null)[]) => {
		return NightLogic.getStages(items).every(stage => NightLogic.isStageDone(game, wake, stage));
	};

	// The wake to show: the one the Storyteller picked, or else the first that isn't done yet
	static getSelectedWake = (game: Game, wakes: Wake[], selectedKey: string | null, getItems: (wake: Wake) => (RevealItem | null)[]) => {
		return wakes.find(w => w.key === selectedKey)
			?? wakes.find(w => !NightLogic.isWakeComplete(game, w, getItems(w)))
			?? wakes[ 0 ]
			?? null;
	};

	static applyChoiceOutcome = (game: Game, wake: Wake, index: number, playerIDs: string[]): Game => {
		const choice = NightLogic.getChoiceOutcome(game, wake, index);
		if ((game.phase.type !== PhaseType.Night) || !wake.playerID || !choice || !NightLogic.isComplete(game, wake, [ index ])) {
			throw new Error('Cannot apply this night choice outcome');
		}

		const { outcome, modifier, inOrder } = choice;
		const action = outcome.action;
		const ownerID = wake.reminderOwnerID ?? wake.playerID;
		if (!NightLogic.isOutcomeSelectionValid(modifier, playerIDs, inOrder)
			|| new Set(playerIDs).size !== playerIDs.length
			|| playerIDs.some(id => !game.players.some(p => (p.id === id) && NightLogic.isOutcomeTarget(p, action)))) {
			throw new Error('Invalid players or modifier for night choice outcome');
		}

		let updated = game;
		playerIDs.forEach((id, n) => {
			updated = GameLogic.placeModifier(updated, ownerID, ((n === 0) || (inOrder.length === 0)) ? modifier.id : inOrder[ n - 1 ].id, id);
			if (action === 'kill') {
				updated = PhaseLogic.setPlayerState(updated, id, PlayerState.DeadWithGhostVote);
				updated = PhaseLogic.setCauseOfDeath(updated, id, `Killed by the ${wake.title}`);
			} else if (action === 'revive') {
				updated = PhaseLogic.setPlayerState(updated, id, PlayerState.Alive);
			}
		});
		return NightLogic.setOutcomeDone(updated, wake, index, true);
	};
}
