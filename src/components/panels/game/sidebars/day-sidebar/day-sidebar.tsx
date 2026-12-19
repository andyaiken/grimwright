import * as stylex from '@stylexjs/stylex';
import { CircleCheck, Gavel, LockOpen, Megaphone, X } from 'lucide-react';
import { font, palette, space } from '../../../../../tokens.stylex.ts';
import { AlertLogic } from '../../../../../logic/alert-logic.ts';
import { Button } from '../../../../controls/button.tsx';
import { Callout } from '../../../../controls/callout.tsx';
import type { DayAction } from '../../../../../models/day-action.ts';
import { DayLogic } from '../../../../../logic/day-logic.ts';
import { DayTimer } from './day-timer.tsx';
import type { DayTimer as DayTimerState } from '../../../../../hooks/use-day-timer.ts';
import { Divider } from '../../../../controls/divider.tsx';
import { Expander } from '../../../../controls/expander.tsx';
import type { Game } from '../../../../../models/game.ts';
import { GameLogic } from '../../../../../logic/game-logic.ts';
import { Group } from '../../../../controls/group.tsx';
import type { Nomination } from '../../../../../models/day.ts';
import { Spacer } from '../../../../controls/spacer.tsx';
import { Stepper } from '../../../../controls/stepper.tsx';
import { Text } from '../../../../controls/text.tsx';
import { WinLogic } from '../../../../../logic/win-logic.ts';

interface Props {
	game: Game;
	// The nomination being set up, or the vote being counted, on the circle
	action: DayAction | null;
	timer: DayTimerState;
	onChange: (game: Game) => void;
	onActionChange: (action: DayAction | null) => void;
	onTimerChange: (timer: DayTimerState) => void;
}

const styles = stylex.create({
	daySidebar: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.md
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: space.md
	},
	buttons: {
		display: 'flex',
		flexWrap: 'wrap',
		gap: space.sm
	},
	count: {
		display: 'flex',
		alignItems: 'center',
		gap: space.md
	},
	// Whether the vote has what it needs: green with a tick once it does
	standing: {
		display: 'flex',
		alignItems: 'center',
		gap: space.xs,
		fontSize: font.md,
		fontWeight: '600',
		color: palette.textDimmed
	},
	standingEnough: {
		color: palette.ok
	},
	voteModifiers: {
		margin: 0,
		paddingLeft: space.xl,
		display: 'flex',
		flexDirection: 'column',
		gap: space.xxs,
		fontSize: font.sm,
		color: palette.textDimmed
	}
});

export const DaySidebar = (props: Props) => {
	const day = DayLogic.getDay(props.game);
	if (!day) {
		return (
			<div {...stylex.props(styles.daySidebar)}>
				<Callout type='information'><Text>Nominations happen during the day.</Text></Callout>
			</div>
		);
	}

	const hasTravellers = DayLogic.hasTravellers(props.game);
	const available = DayLogic.getVotesAvailable(props.game);
	const voteModifiers = DayLogic.getVoteModifiers(props.game);
	const endgame = WinLogic.getEndgameNote(props.game);
	const exiledIDs = DayLogic.getExiledPlayerIDs(day);
	const exiled = DayLogic.getExiledPlayers(props.game, day);
	const getName = (id: string) => DayLogic.getPlayerName(props.game, id);
	const openID = props.action?.type === 'vote' ? props.action.nominationID : null;

	// Picking the nominator and nominee by tapping their seats
	const getNominating = () => {
		const action = props.action;
		if (action?.type !== 'nominate') {
			return null;
		}

		const prompt = action.nominatorID === null
			? (action.isExile ? 'Tap the player calling for the exile.' : 'Tap the player who is nominating.')
			: (action.isExile ? 'Tap the Traveller to exile; the vote opens at once. Tap the caller again to change them.' : 'Tap the player being nominated; the vote opens at once. Tap the nominator again to change them.');

		return (
			<Group>
				<Spacer>
					<Text type='h3'>{action.isExile ? 'New exile call' : 'New nomination'}</Text>
					{
						action.nominatorID ?
							<Text>{getName(action.nominatorID)} {action.isExile ? 'calls for the exile of' : 'nominates'} …</Text>
							: null
					}
					<Callout type='information'>{prompt}</Callout>
					{
						// Abilities set off by who nominates, eg the Witch's curse; the nominee's show with the vote
						!action.isExile && action.nominatorID ?
							AlertLogic.getAlerts(props.game, [ 'nominates' ], [ action.nominatorID ]).map(a => <Callout key={a} type='warning'><Text>{a}</Text></Callout>)
							: null
					}
					<div {...stylex.props(styles.buttons)}>
						<Button type='quiet' label='Cancel' onClick={() => props.onActionChange(null)} />
					</div>
				</Spacer>
			</Group>
		);
	};

	const getNomination = (nomination: Nomination) => {
		const needed = DayLogic.getVotesNeeded(props.game, nomination.isExile);
		const open = nomination.id === openID;
		const hands = DayLogic.getVotingOrder(props.game, nomination).filter(p => nomination.voterIDs.includes(p.id));
		const modified = nomination.votes !== nomination.voterIDs.length;
		const standing = DayLogic.getVoteStanding(props.game, day, nomination);
		const standingLine = (
			<div role='status' {...stylex.props(styles.standing, standing.enough && styles.standingEnough)}>
				{standing.enough ? <CircleCheck size={18} aria-hidden='true' /> : null}
				{standing.text}
			</div>
		);
		// The vote goes clockwise from the nominee, so the count starts with the first player after them who can vote
		const first = DayLogic.getVoters(props.game, nomination)[ 0 ] ?? null;

		const canExile = nomination.isExile && (nomination.votes >= needed) && !exiledIDs.includes(nomination.nomineeID);
		const countText = `of ${needed} needed${modified ? ` (${nomination.voterIDs.length} hands, total adjusted)` : ''}`;
		const handsText = hands.length > 0 ? `Hands, in order round the circle: ${hands.map(p => DayLogic.getVoterLabel(p, nomination)).join(', ')}` : 'No hands yet';

		const remove = (
			<Button
				type='quiet'
				icon={X}
				iconOnly={true}
				label='Remove nomination'
				onClick={() => {
					if (open) {
						props.onActionChange(null);
					}
					props.onChange(DayLogic.removeNomination(props.game, nomination.id));
				}}
			/>
		);
		const exile = canExile ?
			<Button type={open ? 'default' : 'primary'} label={`Exile ${getName(nomination.nomineeID)}`} onClick={() => props.onChange(DayLogic.exile(props.game, nomination.nomineeID))} />
			: null;

		// A closed vote folds away to its result; open it to see the hands, reopen or remove it
		if (!open) {
			return (
				<Expander
					key={nomination.id}
					label={DayLogic.describeNomination(props.game, nomination)}
					secondary={`${nomination.votes} of ${needed} votes${nomination.votes >= needed ? ' ✓' : ''}`}
					startOpen={canExile}
				>
					<Spacer>
						{standingLine}
						{modified ? <Text type='dimmed'>{nomination.voterIDs.length} hands, total adjusted to {nomination.votes}</Text> : null}
						<Text type='dimmed'>{handsText}</Text>
						<div {...stylex.props(styles.buttons)}>
							<Button icon={LockOpen} label='Reopen The Vote' onClick={() => props.onActionChange({ type: 'vote', nominationID: nomination.id })} />
							{exile}
							{remove}
						</div>
					</Spacer>
				</Expander>
			);
		}

		// The vote being counted: hands are tapped on the circle, and the stepper adjusts the total for vote modifiers
		return (
			<Group key={nomination.id}>
				<Spacer>
					<div {...stylex.props(styles.row)}>
						<Text type='h3'>
							{DayLogic.describeNomination(props.game, nomination)}
						</Text>
						{remove}
					</div>
					{
						// Abilities set off by who nominates whom, eg the Virgin's or the Witch's curse
						!nomination.isExile ?
							[
								...AlertLogic.getAlerts(props.game, [ 'nominates' ], [ nomination.nominatorID ]),
								...AlertLogic.getAlerts(props.game, [ 'nominated' ], [ nomination.nomineeID ])
							].map(a => <Callout key={a} type='warning'><Text>{a}</Text></Callout>)
							: null
					}
					<Callout type='information'>{first ? `Starting with ${first.name}, tap` : 'Tap'} the seat of everyone with a hand up; tap again to lower it. {nomination.isExile ? 'Everyone can vote on an exile, dead or alive, and it doesn\'t use a ghost vote.' : 'A dead player\'s hand uses their ghost vote.'}{voteModifiers.length > 0 ? ' Use - and + to adjust the total for vote modifiers.' : ''}</Callout>
					<div {...stylex.props(styles.count)}>
						<Stepper label='Votes' value={nomination.votes} onChange={votes => props.onChange(DayLogic.setVotes(props.game, nomination.id, votes))} />
						<Text type='dimmed'>{countText}</Text>
					</div>
					{standingLine}
					<Text type='dimmed'>{handsText}</Text>
					<div {...stylex.props(styles.buttons)}>
						<Button type='primary' label='Close The Vote' onClick={() => props.onActionChange(null)} />
						{exile}
					</div>
				</Spacer>
			</Group>
		);
	};

	// While an exile is called or voted on, the numbers above are the exile's, not an execution's
	const exileOpen = (props.action?.type === 'nominate' && props.action.isExile) || day.nominations.some(n => (n.id === openID) && n.isExile);
	const nightDeaths = DayLogic.getNightDeaths(props.game);
	const executedToday = DayLogic.getExecutedPlayers(props.game, day);

	const getExileNumbers = () => (
		<>
			<Text>{DayLogic.getVotesNeeded(props.game, true)} votes needed to exile (half of all {props.game.players.length} players)</Text>
			<Text type='dimmed'>Everyone can vote, dead or alive; ghost votes aren't used</Text>
		</>
	);

	const getExecutionNumbers = () => (
		<>
			{
				executedToday.length > 0 ?
					<Text>{executedToday.map(p => p.name).join(', ')} {executedToday.length === 1 ? 'was' : 'were'} executed, so the day's executions are done. {DayLogic.getVotesNeeded(props.game, false)} votes were needed.</Text>
					:
					<Text>{DayLogic.getVotesNeeded(props.game, false)} votes needed to execute ({GameLogic.getAlivePlayers(props.game).length} alive)</Text>
			}
			<Text type='dimmed'>{available.total} {available.total === 1 ? 'vote' : 'votes'} available{available.ghosts > 0 ? `, including ${available.ghosts} ghost ${available.ghosts === 1 ? 'vote' : 'votes'}` : ''}{voteModifiers.length > 0 ? ', before vote modifiers:' : ''}</Text>
			{
				voteModifiers.length > 0 ?
					<ul {...stylex.props(styles.voteModifiers)}>
						{voteModifiers.map(line => <li key={line}>{line}</li>)}
					</ul>
					: null
			}
		</>
	);

	return (
		<div {...stylex.props(styles.daySidebar)}>
			<Text type='h2'>Day {day.number}</Text>
			<Group>
				<DayTimer timer={props.timer} onTimerChange={props.onTimerChange} />
			</Group>
			{endgame && (DayLogic.getExecutedPlayerIDs(day).length === 0) ? <Callout type='warning'><Text><strong>{endgame.title}.</strong> {endgame.text}</Text></Callout> : null}
			<Text type='dimmed'>{nightDeaths.length > 0 ? `Died in the night: ${nightDeaths.map(p => p.name).join(', ')}` : 'Nobody died in the night'}</Text>
			{exileOpen ? getExileNumbers() : getExecutionNumbers()}
			{exiled.length > 0 ? <Text>{exiled.map(p => p.name).join(', ')} {exiled.length === 1 ? 'was' : 'were'} exiled today.</Text> : null}
			<Divider />
			{
				props.action?.type === 'nominate' ?
					getNominating()
					:
					(
						// Hidden while a vote is open, so the count and Close stay in view
						openID ?
							null
							:
							<div {...stylex.props(styles.buttons)}>
								<Button icon={Gavel} label='New Nomination' onClick={() => props.onActionChange({ type: 'nominate', isExile: false, nominatorID: null })} />
								{hasTravellers ? <Button icon={Megaphone} label='Call For Exile' onClick={() => props.onActionChange({ type: 'nominate', isExile: true, nominatorID: null })} /> : null}
							</div>
					)
			}
			{[ ...day.nominations ].reverse().map(getNomination)}
		</div>
	);
};
