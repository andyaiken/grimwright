import { ArrowUpToLine, Plus, RotateCcw, RotateCw } from 'lucide-react';
import { AlertLogic } from '../../../../logic/alert-logic.ts';
import { AlignmentType } from '../../../../enums/alignment-type.ts';
import { Button } from '../../../controls/button.tsx';
import { Callout } from '../../../controls/callout.tsx';
import { CharacterPanel } from '../../character-panel.tsx';
import { Chips } from '../../../controls/chips.tsx';
import { ConfirmButton } from '../../../controls/confirm-button.tsx';
import { DayLogic } from '../../../../logic/day-logic.ts';
import { Divider } from '../../../controls/divider.tsx';
import { Expander } from '../../../controls/expander.tsx';
import type { Game } from '../../../../models/game.ts';
import { GameLogic } from '../../../../logic/game-logic.ts';
import { HistoryLogic } from '../../../../logic/history-logic.ts';
import { PhaseLogic } from '../../../../logic/phase-logic.ts';
import { PhaseType } from '../../../../enums/phase-type.ts';
import type { Player } from '../../../../models/player.ts';
import { PlayerRemindersPanel } from '../player-reminders-panel.tsx';
import { PlayerState } from '../../../../enums/player-state.ts';
import { RoleType } from '../../../../enums/role-type.ts';
import { Segmented } from '../../../controls/segmented.tsx';
import { SetupLogic } from '../../../../logic/setup-logic.ts';
import { Spacer } from '../../../controls/spacer.tsx';
import { Text } from '../../../controls/text.tsx';
import { TextBox } from '../../../controls/textbox.tsx';
import { useState } from 'react';

interface Props {
	game: Game;
	player: Player;
	editing: boolean;
	onChange: (game: Game) => void;
}

// Everything about one player: their character, editing them, their reminders and showing them things
export const PlayerSidebar = (props: Props) => {
	const player = props.player;
	// A death waiting to be confirmed, because an ability might change it
	const [ pendingDeath, setPendingDeath ] = useState<{ state: PlayerState, alerts: string[] } | null>(null);

	if (props.editing) {
		return (
			<Spacer>
				<Text>Player name</Text>
				<TextBox
					value={player.name}
					onChange={name => props.onChange(PhaseLogic.setPlayerName(props.game, player.id, name))}
				/>
				<Expander label='Change character'>
					<Chips
						options={GameLogic.getAvailableCharacters(props.game).map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
						selectedIDs={player.character ? [ player.character.id ] : []}
						onToggle={id => props.onChange(PhaseLogic.changeCharacter(props.game, player.id, id))}
					/>
				</Expander>
				{
					// In the buffet modes, the Storyteller can change the type a seat was dealt until the game begins
					player.dealtRole && (props.game.phase.type === PhaseType.Setup) ?
						<>
							<Text>Dealt type</Text>
							<Segmented
								options={SetupLogic.dealtRoles.map(r => ({ id: r, label: r }))}
								selectedID={player.dealtRole}
								onChange={id => props.onChange(SetupLogic.setDealtRole(props.game, player.id, id as RoleType))}
							/>
						</>
						: null
				}
				<Text>Alignment</Text>
				<Segmented
					options={[ AlignmentType.Good, AlignmentType.Evil ].map(alignment => ({ id: alignment, label: alignment }))}
					selectedID={player.alignment}
					onChange={id => {
						if (id !== AlignmentType.Good && id !== AlignmentType.Evil) {
							throw new Error(`Unknown alignment: ${id}`);
						}
						props.onChange(PhaseLogic.setAlignment(props.game, player.id, id));
					}}
				/>
				<Text>State</Text>
				<Segmented
					block={true}
					options={[
						{
							id: PlayerState.Alive,
							label: <Text>Alive</Text>
						},
						{
							id: PlayerState.DeadWithGhostVote,
							label: <div><Text>Dead</Text><Text type='dimmed'>ghost vote</Text></div>
						},
						{
							id: PlayerState.DeadWithoutGhostVote,
							label: <div><Text>Dead</Text><Text type='dimmed'>vote used</Text></div>
						}
					]}
					selectedID={pendingDeath?.state ?? player.state}
					onChange={id => {
						// Abilities that might change this death (eg the Mayor's) are shown before it's marked
						const alerts = AlertLogic.getManualDeathAlerts(props.game, player.id);
						if ((id !== PlayerState.Alive) && (alerts.length > 0)) {
							setPendingDeath({ state: id as PlayerState, alerts: alerts });
						} else {
							setPendingDeath(null);
							props.onChange(PhaseLogic.setPlayerState(props.game, player.id, id as PlayerState));
						}
					}}
				/>
				{
					pendingDeath ?
						<>
							{pendingDeath.alerts.map(a => <Callout key={a} type='warning'><Text>{a}</Text></Callout>)}
							<Spacer orientation='horizontal'>
								<Button
									type='danger'
									label='Mark Dead'
									onClick={() => {
										props.onChange(PhaseLogic.setPlayerState(props.game, player.id, pendingDeath.state));
										setPendingDeath(null);
									}}
								/>
								<Button label='Cancel' onClick={() => setPendingDeath(null)} />
							</Spacer>
						</>
						: null
				}
				<Text>Seat</Text>
				<Button icon={ArrowUpToLine} label='Put At Top' disabled={props.game.players.indexOf(player) === (props.game.topSeat ?? 0)} onClick={() => props.onChange({ ...props.game, topSeat: props.game.players.indexOf(player) })} />
				<Spacer orientation='horizontal'>
					<Button icon={RotateCcw} label='Swap Left' disabled={props.game.players.length < 2} onClick={() => props.onChange(PhaseLogic.movePlayer(props.game, player.id, 'anticlockwise'))} />
					<Button icon={RotateCw} label='Swap Right' disabled={props.game.players.length < 2} onClick={() => props.onChange(PhaseLogic.movePlayer(props.game, player.id, 'clockwise'))} />
				</Spacer>
			</Spacer>
		);
	}

	// Anyone can be executed, beyond whoever is on the block (eg everyone tied, under custom rules)
	const day = DayLogic.getDay(props.game);
	const executedToday = day ? DayLogic.getExecutedPlayerIDs(day).length : 0;
	const told = HistoryLogic.getPlayerRecords(props.game, player);
	// Setup reminders of a character they were given once the game was under way (eg the Drunk's); during setup, the setup list covers them
	const unplaced = props.game.phase.type === PhaseType.Setup ? [] : SetupLogic.getUnplacedSetupModifiers(player);

	return (
		<Spacer>
			{
				player.character ?
					<CharacterPanel character={player.character} wakes={false} alignment={player.alignment} />
					: null
			}
			{
				unplaced.map(modifier => (
					<Callout key={modifier.id} type='warning'>
						<Spacer>
							<Text>
								{
									modifier.data.type === 'self'
										? `The ${player.character?.name} has a setup reminder: ${modifier.label || modifier.data.text}. Place it, then make any choice on it under Reminders.`
										: `The ${player.character?.name} has a setup reminder: ${modifier.label || modifier.data.text}. Choose who gets it.`
								}
							</Text>
							{
								modifier.data.type === 'self' ?
									<Button icon={Plus} label='Place Reminder' onClick={() => props.onChange(GameLogic.placeModifier(props.game, player.id, modifier.id, player.id))} />
									:
									<Chips
										options={props.game.players
											.filter(p => SetupLogic.isModifierEligible(props.game, player, modifier, p))
											.map(p => ({ id: p.id, label: p.name, role: p.character?.role ?? null, character: p.character, alignment: p.alignment }))}
										selectedIDs={modifier.data.playerIDs}
										onToggle={id => props.onChange(modifier.data.playerIDs.includes(id)
											? GameLogic.removeModifier(props.game, player.id, modifier.id, id)
											: GameLogic.placeModifier(props.game, player.id, modifier.id, id))}
									/>
							}
						</Spacer>
					</Callout>
				))
			}
			{
				player.character?.role === RoleType.Traveller ?
					<ConfirmButton
						label='Remove Traveller'
						confirmLabel={`Remove ${player.name}`}
						onConfirm={() => props.onChange(PhaseLogic.removePlayer(props.game, player.id))}
					/>
					: null
			}
			{
				player.death ?
					<>
						<Divider />
						<Text type='h3'>Death</Text>
						<Text>{PhaseLogic.getLabel(player.death.phase)}</Text>
						<TextBox
							value={player.death.cause}
							onChange={cause => props.onChange(PhaseLogic.setCauseOfDeath(props.game, player.id, cause))}
						/>
					</>
					: null
			}
			{
				player.bluffs ?
					<>
						<Divider />
						<Text type='h3'>Bluffs</Text>
						<Text>{player.bluffs.map(c => c.name).join(', ') || 'Shown no characters'}</Text>
					</>
					: null
			}
			{
				told.length > 0 ?
					<>
						<Divider />
						<Text type='h3'>What they've been told</Text>
						{
							told.map(night => (
								<Spacer key={night.number}>
									<Text type='label'>Night {night.number}</Text>
									{night.lines.map((line, n) => <Text key={n}>{line}</Text>)}
								</Spacer>
							))
						}
					</>
					: null
			}
			<Divider />
			<PlayerRemindersPanel game={props.game} player={player} onChange={props.onChange} />
			{
				// At the end, away from the character card, so it isn't tapped by mistake
				DayLogic.canExecute(props.game, player) ?
					<>
						<Divider />
						{AlertLogic.getAlerts(props.game, [ 'execution' ], [ player.id ]).map(a => <Callout key={a} type='warning'>{a}</Callout>)}
						<Button type='danger' label={executedToday > 0 ? `Also Execute ${player.name}` : `Execute ${player.name}`} onClick={() => props.onChange(DayLogic.execute(props.game, player.id))} />
					</>
					: null
			}
		</Spacer>
	);
};
