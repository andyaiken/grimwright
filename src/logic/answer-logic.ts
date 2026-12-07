import type { AnswerRule, ShowPlayer } from '../models/show-player';
import type { RevealContent, RevealItem } from '../models/reveal';
import { AlignmentType } from '../enums/alignment-type';
import { CharacterLogic } from './character-logic';
import { DayLogic } from './day-logic';
import { EffectType } from '../enums/effect-type';
import type { Game } from '../models/game';
import { GameLogic } from './game-logic';
import { PhaseType } from '../enums/phase-type';
import type { Player } from '../models/player';
import { PlayerState } from '../enums/player-state';
import { RoleType } from '../enums/role-type';
import { ShowPlayerType } from '../enums/show-player-type';
import type { Wake } from './night-logic';
import { WarningLogic } from './warning-logic';

// The true answer to an information step, worked out from the grimoire
export interface WorkedAnswer {
	// The content to show the player: a number, yes / no, or a character
	content: RevealContent;
	// How the answer was reached, one line per fact, eg 'Hugo (left): good'
	working: string[];
	// Reasons the Storyteller might give a different answer, eg the player is poisoned
	cautions: string[];
	// Only part of what to show: the Storyteller adds the rest (eg a character of the other alignment, for the Dreamer)
	partial?: boolean;
	// The answer in a few words, for answers that aren't shown as content (eg 'Clockwise', which the Storyteller points out)
	summary?: string;
}

export class AnswerLogic {
	static getRule = (step: ShowPlayer | undefined): AnswerRule | null => {
		switch (step?.type) {
			case ShowPlayerType.Prompt:
			case ShowPlayerType.Number:
			case ShowPlayerType.YesNo:
			case ShowPlayerType.Alignment:
				return step.data?.answer ?? null;
			case ShowPlayerType.Character:
				return step.data.answer ?? null;
		}
		return null;
	};

	// Whether the rule depends on a choice made earlier in the same wake
	static needsChoice = (rule: AnswerRule) => {
		return rule.type.startsWith('chosen_');
	};

	// The true answer to the step at this index, or null if it has no rule or can't be worked out yet
	static workOut = (game: Game, wake: Wake, items: (RevealItem | null)[], index: number): WorkedAnswer | null => {
		const rule = AnswerLogic.getRule(wake.steps[ index ]);
		const owner = wake.players.length === 1 ? wake.players[ 0 ] : null;
		if (!rule || !owner) {
			return null;
		}

		const result = AnswerLogic.evaluate(game, rule, owner, AnswerLogic.getChosen(game, items, index));
		if (!result) {
			return null;
		}

		// The waking player's own state: drunk, poisoned or mistaken about who they are
		const cautions = [ ...WarningLogic.getWarnings(game, owner) ];
		if (wake.believedCharacterID) {
			cautions.push(`${owner.name} only thinks they have this ability, so any answer will do.`);
		}
		// Anyone involved who might register as something else
		result.involved.forEach(p => {
			const note = WarningLogic.getRegistrationNote(game, p);
			if (note) {
				cautions.push(note);
			}
		});

		return {
			content: result.content,
			working: result.working,
			cautions: cautions.filter((c, n) => cautions.indexOf(c) === n),
			...(result.partial ? { partial: true } : {}),
			...(result.summary ? { summary: result.summary } : {})
		};
	};

	// The players picked in the nearest earlier choice in this wake
	static getChosen = (game: Game, items: (RevealItem | null)[], index: number): Player[] | null => {
		for (let i = index - 1; i >= 0; i--) {
			const content = items[ i ]?.content;
			if (content?.type === 'choose_players') {
				return content.playerIDs.map(id => game.players.find(p => p.id === id)).filter(p => p !== undefined);
			}
		}
		return null;
	};

	private static isEvil = (player: Player) => player.alignment === AlignmentType.Evil;

	private static describe = (player: Player) => `${player.name}: ${AnswerLogic.isEvil(player) ? 'evil' : 'good'}`;

	private static evaluate = (game: Game, rule: AnswerRule, owner: Player, chosen: Player[] | null): { content: RevealContent, working: string[], involved: Player[], partial?: boolean, summary?: string } | null => {
		const players = game.players;
		const count = players.length;

		switch (rule.type) {
			case 'evil_living_neighbours': {
				const neighbours = GameLogic.getLivingNeighbours(game, owner);
				return {
					content: { type: 'number', value: neighbours.filter(AnswerLogic.isEvil).length },
					working: neighbours.map(AnswerLogic.describe),
					involved: neighbours
				};
			}
			case 'evil_pairs': {
				const pairs: string[] = [];
				if (count > 2) {
					players.forEach((p, i) => {
						const next = players[ (i + 1) % count ];
						if (AnswerLogic.isEvil(p) && AnswerLogic.isEvil(next)) {
							pairs.push(`${p.name} and ${next.name}`);
						}
					});
				}
				return {
					content: { type: 'number', value: pairs.length },
					working: pairs.length > 0 ? pairs : [ 'No evil players sit next to each other' ],
					involved: players.filter(p => p.id !== owner.id)
				};
			}
			case 'dead_evil': {
				const dead = players.filter(p => p.state !== PlayerState.Alive);
				const evil = dead.filter(AnswerLogic.isEvil);
				return {
					content: { type: 'number', value: evil.length },
					working: dead.length > 0 ? dead.map(AnswerLogic.describe) : [ 'Nobody is dead' ],
					involved: dead
				};
			}
			case 'demon_to_minion': {
				const demons = players.filter(p => p.character?.role === RoleType.Demon);
				const minions = players.filter(p => p.character?.role === RoleType.Minion);
				if ((demons.length === 0) || (minions.length === 0)) {
					return null;
				}
				let best: { steps: number, demon: Player, minion: Player } | null = null;
				demons.forEach(d => minions.forEach(m => {
					const gap = Math.abs(players.indexOf(d) - players.indexOf(m));
					const steps = Math.min(gap, count - gap);
					if (!best || (steps < best.steps)) {
						best = { steps, demon: d, minion: m };
					}
				}));
				const found = best as { steps: number, demon: Player, minion: Player } | null;
				return found
					? {
						content: { type: 'number', value: found.steps },
						working: [ `${found.demon.name} (${found.demon.character?.name}) to ${found.minion.name} (${found.minion.character?.name})` ],
						involved: [ ...demons, ...minions ]
					}
					: null;
			}
			case 'executed_character': {
				const day = AnswerLogic.getDayJustGone(game);
				const executed = (day ? DayLogic.getExecutedPlayerIDs(day) : [])
					.flatMap(id => players.filter(p => (p.id === id) && p.character));
				if (executed.length === 0) {
					return { content: { type: 'characters', characterIDs: [] }, working: [ 'Nobody was executed today' ], involved: [] };
				}
				return {
					content: { type: 'characters', characterIDs: executed.map(p => p.character!.id) },
					working: executed.map(p => `${p.name} was executed: ${p.character!.name}`),
					involved: executed
				};
			}
			case 'chosen_character': {
				const target = chosen?.[ 0 ];
				if (!target?.character) {
					return null;
				}
				return {
					content: { type: 'characters', characterIDs: [ target.character.id ] },
					working: [ `${target.name} is the ${target.character.name}` ],
					involved: [ target ]
				};
			}
			case 'chosen_character_with_other': {
				const target = chosen?.[ 0 ];
				if (!target?.character) {
					return null;
				}
				const good = (target.character.role === RoleType.Townsfolk) || (target.character.role === RoleType.Outsider);
				const evil = (target.character.role === RoleType.Minion) || (target.character.role === RoleType.Demon);
				const other = good ? 'evil' : (evil ? 'good' : 'other');
				return {
					content: { type: 'characters', characterIDs: [ target.character.id ] },
					working: [ `${target.name} is the ${target.character.name}`, `Add a character of the ${other} alignment` ],
					involved: [ target ],
					partial: true,
					summary: `${target.character.name}, and one ${other === 'other' ? 'of the other alignment' : other}`
				};
			}
			case 'chosen_woke_tonight': {
				if (!chosen || (chosen.length === 0)) {
					return null;
				}
				const records = AnswerLogic.getTonight(game)?.steps ?? [];
				const working = chosen.map(p => {
					// Steps of their own character, or the one they believe they are (eg the Drunk's), not anyone else's reminder
					const believed = GameLogic.getEffectsOnPlayer(game, p).find(e => e.type === EffectType.BelievesTheyAre);
					const believedID = believed?.type === EffectType.BelievesTheyAre ? believed.data.characterID : null;
					const own = [ p.character, believedID ? CharacterLogic.getCharacters().find(c => c.id === believedID) : null ]
						.flatMap(c => c ? [ ...c.wakesFirstNight, ...c.wakesOtherNights ] : [])
						.map(s => s.id);
					const woke = records.some(r => (r.playerID === p.id) && !r.ignored && own.includes(r.stepID));
					return { woke, text: `${p.name} (${p.character?.name ?? 'no character'}): ${woke ? 'woke' : 'has not woken'}` };
				});
				return {
					content: { type: 'number', value: working.filter(w => w.woke).length },
					working: working.map(w => w.text),
					involved: chosen
				};
			}
			case 'reminder_count': {
				const modifier = GameLogic.findPlayerModifier(game, owner.id, rule.modifierID);
				if (!modifier) {
					return null;
				}
				const holders = GameLogic.getPlacedPlayers(game, modifier);
				const label = modifier.label || 'this reminder';
				return {
					content: { type: 'number', value: holders.length },
					working: holders.length > 0 ? holders.map(p => `${p.name} has ${label}`) : [ `Nobody has ${label}` ],
					involved: []
				};
			}
			case 'nearest_evil_direction': {
				const index = players.findIndex(p => p.id === owner.id);
				const find = (step: number) => {
					for (let i = 1; i < count; i++) {
						const p = players[ (((index + (step * i)) % count) + count) % count ];
						if (AnswerLogic.isEvil(p)) {
							return { player: p, seats: i };
						}
					}
					return null;
				};
				const clockwise = find(1);
				const anticlockwise = find(-1);
				if (!clockwise || !anticlockwise) {
					return null;
				}
				const summary = clockwise.seats < anticlockwise.seats
					? 'Clockwise'
					: (anticlockwise.seats < clockwise.seats ? 'Anticlockwise' : 'Equally close: either way');
				const seats = (n: number) => `${n} ${n === 1 ? 'seat' : 'seats'}`;
				return {
					content: { type: 'none' },
					working: [
						`Clockwise: ${clockwise.player.name}, ${seats(clockwise.seats)} away`,
						`Anticlockwise: ${anticlockwise.player.name}, ${seats(anticlockwise.seats)} away`
					],
					involved: [ clockwise.player, anticlockwise.player ].filter((p, n, all) => all.indexOf(p) === n),
					summary: summary
				};
			}
			case 'chosen_include': {
				if (!chosen || (chosen.length === 0)) {
					return null;
				}
				const working = chosen.map(p => {
					// Reminders this player's own ability placed, that make someone register as the role to them alone (eg a red herring)
					const toOwner = GameLogic.getModifiersOnPlayer(game, p)
						.filter(pm => pm.player.id === owner.id)
						.flatMap(pm => pm.modifier.data.effects)
						.some(e => (e.type === EffectType.CanRegisterAs) && e.data.onlyToOwner && e.data.registerAs.includes(rule.role));
					const is = p.character?.role === rule.role;
					return { player: p, counts: is || toOwner, text: `${p.name}: ${p.character?.name ?? 'no character'}${toOwner && !is ? ` (registers as a ${rule.role} to ${owner.name})` : ''}` };
				});
				return {
					content: { type: 'yes_no', value: working.some(w => w.counts) },
					working: working.map(w => w.text),
					involved: chosen
				};
			}
			case 'chosen_alignment': {
				const target = chosen?.[ 0 ];
				if (!target) {
					return null;
				}
				return {
					content: { type: 'alignment', alignment: target.alignment },
					working: [ AnswerLogic.describe(target) ],
					involved: [ target ]
				};
			}
			case 'nominated_today':
			case 'voted_today': {
				const day = AnswerLogic.getDayJustGone(game);
				if (!day) {
					return null;
				}
				// Exiles aren't nominations, and their votes aren't counted
				const nominations = day.nominations.filter(n => !n.isExile);
				const ids = rule.type === 'nominated_today'
					? nominations.map(n => n.nominatorID)
					: nominations.flatMap(n => n.voterIDs);
				const acted = players.filter(p => ids.includes(p.id));
				const matching = acted.filter(p => p.character?.role === rule.role);
				const verb = rule.type === 'nominated_today' ? 'nominated' : 'voted';
				return {
					content: { type: 'yes_no', value: matching.length > 0 },
					working: acted.length > 0
						? acted.map(p => `${p.name} ${verb}: ${p.character?.name ?? 'no character'}`)
						: [ `Nobody ${verb} today` ],
					involved: acted
				};
			}
			case 'in_play': {
				const found = players.filter(p => p.character?.role === rule.role);
				return {
					content: { type: 'characters', characterIDs: found.map(p => p.character!.id).filter((id, n, all) => all.indexOf(id) === n) },
					working: found.length > 0 ? found.map(p => `${p.name}: ${p.character?.name}`) : [ `No ${rule.role} characters are in play` ],
					involved: found
				};
			}
			case 'chosen_same_alignment': {
				if (!chosen || (chosen.length < 2)) {
					return null;
				}
				return {
					content: { type: 'yes_no', value: chosen.every(p => p.alignment === chosen[ 0 ].alignment) },
					working: chosen.map(AnswerLogic.describe),
					involved: chosen
				};
			}
		}
	};

	// Tonight's records, or during the day, those of the night to come
	private static getTonight = (game: Game) => {
		const night = game.phase.type === PhaseType.Night ? Math.max(1, game.phase.number) : game.phase.number + 1;
		return game.history.nights.find(n => n.number === night) ?? null;
	};

	// The day before tonight (the night after Day N is Night N + 1), or the current day
	private static getDayJustGone = (game: Game) => {
		const night = game.phase.type === PhaseType.Night ? game.phase.number : game.phase.number + 1;
		return game.history.days.find(d => d.number === night - 1) ?? null;
	};

	// Whether the answer can be put into the item, rather than only told to the Storyteller (eg a direction to point in)
	static canApply = (answer: WorkedAnswer) => answer.content.type !== 'none';

	// Whether the item already shows this answer
	static matches = (item: RevealItem, answer: WorkedAnswer) => {
		const a = item.content;
		const b = answer.content;
		if ((a.type === 'characters') && (b.type === 'characters') && answer.partial) {
			return b.characterIDs.every(id => a.characterIDs.includes(id));
		}
		if ((a.type === 'number') && (b.type === 'number')) {
			return a.value === b.value;
		}
		if ((a.type === 'yes_no') && (b.type === 'yes_no')) {
			return a.value === b.value;
		}
		if ((a.type === 'characters') && (b.type === 'characters')) {
			return JSON.stringify(a.characterIDs) === JSON.stringify(b.characterIDs);
		}
		if ((a.type === 'alignment') && (b.type === 'alignment')) {
			return a.alignment === b.alignment;
		}
		return false;
	};

	// The item with the worked-out answer in place
	static apply = (item: RevealItem, answer: WorkedAnswer): RevealItem => {
		const a = item.content;
		const b = answer.content;
		if ((a.type === 'characters') && (b.type === 'characters') && answer.partial) {
			// Keeps whatever the Storyteller has added alongside, in character type order (good first),
			// so where the true answer sits doesn't give it away
			const order = [ RoleType.Townsfolk, RoleType.Outsider, RoleType.Minion, RoleType.Demon, RoleType.Traveller ];
			const rank = (id: string) => {
				const index = order.indexOf(CharacterLogic.getCharacter(id).role);
				return index === -1 ? order.length : index;
			};
			const ids = [ ...a.characterIDs, ...b.characterIDs.filter(id => !a.characterIDs.includes(id)) ];
			return { ...item, content: { ...a, characterIDs: [ ...ids ].sort((x, y) => rank(x) - rank(y)) } };
		}
		return (item.content.type === answer.content.type) ? { ...item, content: answer.content } : item;
	};

	// A short form of the answer, eg '1', 'Yes' or 'Imp'
	static describeAnswer = (answer: WorkedAnswer, characterName: (id: string) => string) => {
		if (answer.summary) {
			return answer.summary;
		}
		const c = answer.content;
		switch (c.type) {
			case 'number':
				return `${c.value}`;
			case 'yes_no':
				return c.value ? 'Yes' : 'No';
			case 'characters':
				return c.characterIDs.length > 0 ? c.characterIDs.map(characterName).join(', ') : 'Nothing to show';
			case 'alignment':
				return c.alignment;
		}
		return '';
	};
}
