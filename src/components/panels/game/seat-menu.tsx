import * as stylex from '@stylexjs/stylex';
import { ArrowUpToLine, HeartPulse, PanelRightOpen, Presentation, Skull } from 'lucide-react';
import { AlertLogic } from '../../../logic/alert-logic';
import { Button } from '../../controls/button';
import { Callout } from '../../controls/callout';
import type { Game } from '../../../models/game';
import { PhaseLogic } from '../../../logic/phase-logic';
import type { Player } from '../../../models/player';
import { PlayerState } from '../../../enums/player-state';
import { Popover } from '../../controls/popover';
import { Text } from '../../controls/text';
import { space } from '../../../tokens.stylex';
import { useState } from 'react';

interface Props {
	game: Game;
	player: Player;
	// Where the seat was held
	x: number;
	y: number;
	onChange: (game: Game) => void;
	onDetails: () => void;
	onShowToPlayer: () => void;
	onClose: () => void;
}

const styles = stylex.create({
	title: {
		padding: `${space.xs} ${space.md} ${space.sm} ${space.md}`
	},
	alerts: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm,
		padding: `0 ${space.md} ${space.md} ${space.md}`,
		maxWidth: '360px'
	},
	buttons: {
		display: 'flex',
		gap: space.sm
	}
});

// Quick actions for a seat, opened by holding it
export const SeatMenu = (props: Props) => {
	const alive = props.player.state === PlayerState.Alive;
	const index = props.game.players.indexOf(props.player);

	// Abilities that might change this death (eg the Mayor's or the Sweetheart's), shown before it's marked
	const [ alerts, setAlerts ] = useState<string[] | null>(null);

	const act = (game: Game) => {
		props.onChange(game);
		props.onClose();
	};

	const markDead = () => act(PhaseLogic.setPlayerState(props.game, props.player.id, PlayerState.DeadWithGhostVote));

	const actions = (
		<>
			{
				alive ?
					<Button
						type='quiet'
						icon={Skull}
						label='Mark Dead'
						block={true}
						alignStart={true}
						onClick={() => {
							const found = AlertLogic.getManualDeathAlerts(props.game, props.player.id);
							if (found.length > 0) {
								setAlerts(found);
							} else {
								markDead();
							}
						}}
					/>
					: <Button type='quiet' icon={HeartPulse} label='Mark Alive' block={true} alignStart={true} onClick={() => act(PhaseLogic.setPlayerState(props.game, props.player.id, PlayerState.Alive))} />
			}
			<Button type='quiet' icon={ArrowUpToLine} label='Put At Top' block={true} alignStart={true} disabled={index === (props.game.topSeat ?? 0)} onClick={() => act({ ...props.game, topSeat: index })} />
			<Button
				type='quiet'
				icon={Presentation}
				label='Show To Player'
				block={true}
				alignStart={true}
				onClick={() => {
					props.onShowToPlayer();
					props.onClose();
				}}
			/>
			<Button
				type='quiet'
				icon={PanelRightOpen}
				label='Details'
				block={true}
				alignStart={true}
				onClick={() => {
					props.onDetails();
					props.onClose();
				}}
			/>
		</>
	);

	// Confirming a death that an ability might change
	const confirm = (
		<div {...stylex.props(styles.alerts)}>
			{(alerts ?? []).map(a => <Callout key={a} type='warning'><Text>{a}</Text></Callout>)}
			<div {...stylex.props(styles.buttons)}>
				<Button type='danger' icon={Skull} label='Mark Dead' onClick={markDead} />
				<Button label='Cancel' onClick={() => setAlerts(null)} />
			</div>
		</div>
	);

	return (
		<Popover open={true} at={{ x: props.x, y: props.y }} menu={true} label={`${props.player.name}, seat ${index + 1}`} onClose={props.onClose}>
			<div {...stylex.props(styles.title)}>
				<Text type='h3'>{props.player.name}</Text>
				{props.player.character ? <Text type='dimmed'>{props.player.character.name}</Text> : null}
			</div>
			{alerts ? confirm : actions}
		</Popover>
	);
};
