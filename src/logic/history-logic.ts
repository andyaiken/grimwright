import type { Game, InkStroke, PhaseSnapshot } from '../models/game';
import { CharacterLogic } from './character-logic';
import { NightLogic } from './night-logic';
import type { NightStepRecord } from '../models/night';
import type { Phase } from '../models/phase';
import { PhaseLogic } from './phase-logic';
import { PhaseType } from '../enums/phase-type';
import type { Player } from '../models/player';
import { PlayerState } from '../enums/player-state';

export class HistoryLogic {
	static getPhaseKey = (phase: Phase) => `${phase.type}-${phase.number}`;

	// Keeps a copy of the grimoire as it stands at the end of the current phase
	static recordSnapshot = (game: Game): Game => {
		const key = HistoryLogic.getPhaseKey(game.phase);
		const snapshot: PhaseSnapshot = {
			phase: game.phase,
			players: game.players,
			modifiers: game.modifiers,
			otherCharacters: game.otherCharacters
		};
		const snapshots = (game.history.snapshots ?? []).filter(s => HistoryLogic.getPhaseKey(s.phase) !== key);
		return { ...game, history: { ...game.history, snapshots: [ ...snapshots, snapshot ] } };
	};

	static getSnapshots = (game: Game) => game.history.snapshots ?? [];

	// The game as it stood at the end of a past phase, for showing read-only
	static getGameAt = (game: Game, snapshot: PhaseSnapshot): Game => {
		return {
			...game,
			phase: snapshot.phase,
			players: snapshot.players,
			modifiers: snapshot.modifiers,
			otherCharacters: snapshot.otherCharacters
		};
	};

	// What happened in a phase, from the log
	static getEvents = (game: Game, phase: Phase) => {
		const label = PhaseLogic.getLabel(phase);
		return game.history.log.filter(e => PhaseLogic.getLabel(e.phase) === label);
	};

	// What each wake of a night showed or recorded, one line each, eg 'Esme (Empath): Evil living neighbours: 1'
	static getNightRecords = (game: Game, number: number): string[] => {
		const night = game.history.nights.find(n => n.number === number);
		return night ? night.steps.map(record => HistoryLogic.describeRecord(game, record, true)) : [];
	};

	// What a player has been shown and has chosen, night by night, eg 'Choose a player: Ada';
	// steps that were ignored or skipped told them nothing, so they're left out
	static getPlayerRecords = (game: Game, player: Player): { number: number, lines: string[] }[] => {
		return game.history.nights
			.map(night => ({
				number: night.number,
				lines: night.steps
					.filter(r => !r.ignored && !r.skipped && ((r.playerID === player.id) || NightLogic.isGroupRecordFor(r, player)))
					.map(r => HistoryLogic.describeRecord(game, r, false))
			}))
			.filter(night => night.lines.length > 0);
	};

	// One line for a night record: what the step was, and what it showed or what was chosen;
	// with who, it starts with the player and their character
	private static describeRecord = (game: Game, record: NightStepRecord, withWho: boolean): string => {
		const name = (id: string) => game.players.find(p => p.id === id)?.name ?? '?';
		const character = (id: string) => CharacterLogic.getCharacters().find(c => c.id === id)?.name ?? '?';
		const found = CharacterLogic.getCharacters()
			.flatMap(c => [ ...c.wakesFirstNight, ...c.wakesOtherNights ].map(step => ({ step, character: c })))
			.find(s => s.step.id === record.stepID);
		const text = found ? (found.step.note || found.step.text) : (NightLogic.groupStepTexts[ record.stepID ] ?? record.stepID.replace(/_/g, ' ').trim());
		const who = record.playerID ? name(record.playerID) : 'Group';
		const label = withWho ? (found ? `${who} (${found.character.name}): ${text}` : `${who}: ${text}`) : text;
		if (record.ignored) {
			return `${label}: not shown`;
		}
		const values = [
			...record.playerIDs.map(name),
			...record.characterIDs.map(character),
			record.number !== null ? `${record.number}` : null,
			record.yesNo !== null ? (record.yesNo ? 'Yes' : 'No') : null,
			record.alignment
		].filter(v => (v !== null) && (v !== ''));
		return values.length > 0 ? `${label}: ${values.join(', ')}` : label;
	};

	static getInk = (game: Game, phase: Phase): InkStroke[] => game.ink?.[ HistoryLogic.getPhaseKey(phase) ] ?? [];

	static addInk = (game: Game, stroke: InkStroke): Game => {
		const key = HistoryLogic.getPhaseKey(game.phase);
		return { ...game, ink: { ...(game.ink ?? {}), [ key ]: [ ...(game.ink?.[ key ] ?? []), stroke ] } };
	};

	static clearInk = (game: Game): Game => {
		const key = HistoryLogic.getPhaseKey(game.phase);
		const ink = { ...(game.ink ?? {}) };
		delete ink[ key ];
		return { ...game, ink: ink };
	};

	// A plain-text account of the game so far, to share with the table
	static getSummary = (game: Game): string => {
		const lines: string[] = [];
		lines.push(`${game.script.name}: ${PhaseLogic.getLabel(game.phase)}`);
		lines.push('');
		lines.push('Players');
		game.players.forEach((p, n) => {
			const dead = p.state !== PlayerState.Alive ? ` (died ${p.death ? `${PhaseLogic.getLabel(p.death.phase)}: ${p.death.cause}` : ''})` : '';
			lines.push(`${n + 1}. ${p.name}: ${p.character?.name ?? 'no character'}, ${p.alignment}${dead}`);
		});
		if (game.bluffs.length > 0) {
			lines.push('');
			lines.push(`Bluffs: ${game.bluffs.map(c => c.name).join(', ')}`);
		}
		const demonIDs = game.bluffs.map(c => c.id).join(',');
		game.players
			.filter(p => p.bluffs && (p.bluffs.map(c => c.id).join(',') !== demonIDs))
			.forEach(p => lines.push(`${p.name}'s bluffs: ${(p.bluffs ?? []).map(c => c.name).join(', ') || 'none'}`));
		if (game.otherCharacters.length > 0) {
			lines.push(`Fabled and Loric: ${game.otherCharacters.map(c => c.name).join(', ')}`);
		}
		PhaseLogic.getLogGroups(game).forEach(group => {
			if (group.label === PhaseType.Setup) {
				return;
			}
			lines.push('');
			lines.push(group.label);
			group.entries.forEach(e => lines.push(`- ${e.text}`));
		});
		return lines.join('\n');
	};
}
