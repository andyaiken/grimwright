import * as stylex from '@stylexjs/stylex';
import { type NightDrafts, NightSidebar } from './sidebars/night-sidebar/night-sidebar.tsx';
import { palette, radius, space } from '../../../tokens.stylex.ts';
import { AlertLogic } from '../../../logic/alert-logic.ts';
import { Button } from '../../controls/button.tsx';
import { Callout } from '../../controls/callout.tsx';
import type { DayAction } from '../../../models/day-action.ts';
import { DayLogic } from '../../../logic/day-logic.ts';
import { DaySidebar } from './sidebars/day-sidebar/day-sidebar.tsx';
import type { DayTimer } from '../../../hooks/use-day-timer.ts';
import { DebriefLogic } from '../../../logic/debrief-logic.ts';
import type { Game } from '../../../models/game.ts';
import { NightFooter } from './sidebars/day-sidebar/night-footer.tsx';
import { PhaseLogic } from '../../../logic/phase-logic.ts';
import { PhaseType } from '../../../enums/phase-type.ts';
import type { Reveal } from '../../../models/reveal.ts';
import type { SeatPick } from '../../../models/seat-pick.ts';
import { SetupLogic } from '../../../logic/setup-logic.ts';
import { SetupSection } from './sidebars/day-sidebar/setup-section.tsx';
import type { SetupSelection } from '../../../models/setup-selection.ts';
import { WatchOuts } from './sidebars/day-sidebar/watch-outs.tsx';
import { WinLogic } from '../../../logic/win-logic.ts';

interface Props {
	game: Game;
	setupSelection: SetupSelection | null;
	nightDrafts: NightDrafts;
	onNightDraftsChange: (drafts: NightDrafts) => void;
	onSetupSelectionChange: (selection: SetupSelection | null) => void;
	onChange: (game: Game) => void;
	onShowReveal: (reveal: Reveal) => void;
	onOpenRevealBuilder: () => void;
	onHighlightPlayersChange: (playerIDs: string[]) => void;
	dayAction: DayAction | null;
	onDayActionChange: (action: DayAction | null) => void;
	onSeatPickChange: (pick: SeatPick | null) => void;
	timer: DayTimer;
	onTimerChange: (timer: DayTimer) => void;
}

const styles = stylex.create({
	panel: {
		height: '100%',
		display: 'flex',
		flexDirection: 'column',
		overflow: 'hidden',
		borderRadius: radius.large,
		backgroundColor: palette.backgroundDark
	},
	header: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm,
		padding: `${space.md} ${space.md} 0 ${space.md}`
	},
	body: {
		flex: '1 1 0',
		overflowY: 'auto',
		padding: space.md
	},
	// Ending the phase is always in the same place
	footer: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm,
		padding: space.md,
		borderTopWidth: '1px',
		borderTopStyle: 'solid',
		borderTopColor: palette.controlBorder
	},
	dayFooterAction: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm
	}
});

// What the current phase needs: setup, then the night's wakes, then the day's nominations
export const PhasePanel = (props: Props) => {
	const phase = props.game.phase.type;
	const phaseKey = `${props.game.phase.type}-${props.game.phase.number}`;

	const getContent = () => {
		switch (phase) {
			case PhaseType.Setup:
				return (
					<SetupSection
						game={props.game}
						setupSelection={props.setupSelection}
						onSetupSelectionChange={props.onSetupSelectionChange}
						onChange={props.onChange}
					/>
				);
			case PhaseType.Night:
				return (
					<NightSidebar
						game={props.game}
						drafts={props.nightDrafts}
						onDraftsChange={props.onNightDraftsChange}
						onChange={props.onChange}
						onShowReveal={props.onShowReveal}
						onHighlightPlayersChange={props.onHighlightPlayersChange}
						onSeatPickChange={props.onSeatPickChange}
					/>
				);
			default:
				return <DaySidebar game={props.game} action={props.dayAction} timer={props.timer} onChange={props.onChange} onActionChange={props.onDayActionChange} onTimerChange={props.onTimerChange} />;
		}
	};

	const getFooter = () => {
		if (phase === PhaseType.Setup) {
			// Until every character is seated and every reminder placed, the setup steps say what's left
			// The game can begin once everyone has a character; reminders still to place are pointed out, but don't hold it up
			const seated = (props.game.bag.length === 0) && (SetupLogic.getUncastPlayers(props.game).length === 0);
			const unplaced = SetupLogic.getUnplacedModifiers(props.game).length;
			const uncast = SetupLogic.getUncastPlayers(props.game).length;
			return (
				<div {...stylex.props(styles.footer)}>
					{!seated && (uncast > 0) ? <Callout type='information'>{uncast} {uncast === 1 ? 'player still needs' : 'players still need'} a character</Callout> : null}
					{seated && (unplaced > 0) ? <Callout type='warning'>{unplaced} setup {unplaced === 1 ? 'reminder' : 'reminders'} still to place</Callout> : null}
					<Button
						type={seated && (unplaced === 0) ? 'primary' : 'default'}
						block={true}
						label='Begin Game'
						disabled={!seated}
						onClick={() => {
							props.onSetupSelectionChange(null);
							props.onChange(SetupLogic.beginGame(props.game));
						}}
					/>
				</div>
			);
		}

		const suggestion = WinLogic.getSuggestedResult(props.game);
		const number = props.game.phase.number;

		// While a nomination is set up or a vote counted, that's the main action, not the footer's
		const busy = props.dayAction !== null;
		// A reminder before ending the day with someone left on the block
		const day = DayLogic.getDay(props.game);
		const executed = day ? DayLogic.getExecutedPlayers(props.game, day) : [];
		const block = (day && (executed.length === 0)) ? DayLogic.getOnTheBlock(props.game, day) : null;
		const exiledToday = day ? DayLogic.getExiledPlayers(props.game, day) : [];
		const blockNote = day && block ? DayLogic.getBlockNote(props.game, day) : null;

		return (
			<div {...stylex.props(styles.footer)}>
				{
					phase === PhaseType.Day ?
						<div {...stylex.props(styles.dayFooterAction)}>
							{exiledToday.length > 0 ? <Callout type='information'>{exiledToday.map(p => p.name).join(', ')} {exiledToday.length === 1 ? 'was' : 'were'} exiled today</Callout> : null}
							{
								executed.length > 0 ?
									<Callout type='information'>{executed.map(p => p.name).join(', ')} {executed.length === 1 ? 'was' : 'were'} executed today</Callout>
									:
									(
										block ?
											<>
												<Callout type='warning'>On the block: {block.player.name} ({block.votes} votes)</Callout>
												{blockNote ? <Callout type='information'>{blockNote}</Callout> : null}
												{AlertLogic.getAlerts(props.game, [ 'execution' ], [ block.player.id ]).map(a => <Callout key={a} type='warning'>{a}</Callout>)}
												<Button type={busy ? 'default' : 'primary'} label={`Execute ${block.player.name}`} onClick={() => props.onChange(DayLogic.execute(props.game, block.player.id))} />
											</>
											:
											<Callout type='information'>{day && DayLogic.isTied(props.game, day) ? 'Tied: nobody is on the block' : 'Nobody is on the block'}</Callout>
									)
							}
						</div>
						: null
				}
				{
					suggestion ?
						<Callout type='information'>
							{suggestion.winner} wins: {suggestion.reason}.
							{suggestion.caveat ? ` Check first: ${suggestion.caveat}.` : ''}
						</Callout>
						: null
				}
				{
					suggestion ?
						<Button type='primary' block={true} label='Finish Game' onClick={() => props.onChange(DebriefLogic.finishGame(props.game, suggestion.winner))} />
						: null
				}
				{
					phase === PhaseType.Night ?
						<NightFooter
							game={props.game}
							number={number}
							drafts={props.nightDrafts}
							suggestion={suggestion}
							onChange={props.onChange}
							onOpenRevealBuilder={props.onOpenRevealBuilder}
						/>
						:
						<Button type={suggestion || block || busy ? 'default' : 'primary'} block={true} label={`End Day ${number}`} onClick={() => props.onChange(PhaseLogic.endDay(props.game))} />
				}
			</div>
		);
	};

	return (
		<div {...stylex.props(styles.panel)}>
			<div {...stylex.props(styles.header)}>
				<WatchOuts game={props.game} />
			</div>
			{/* Keyed so each phase starts scrolled to the top */}
			<div key={phaseKey} {...stylex.props(styles.body)}>
				{getContent()}
			</div>
			{getFooter()}
		</div>
	);
};
