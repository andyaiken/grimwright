import * as stylex from '@stylexjs/stylex';
import { ChevronLeft, Edit, EyeOff, Presentation, X } from 'lucide-react';
import { TopBar, gameSidebarPanelTitles } from '../panels/game/top-bar';
import { font, palette, radius, space } from '../../tokens.stylex';
import { sendNightCommand, useShortcuts } from '../../hooks/use-shortcuts';
import { useEffect, useRef, useState } from 'react';
import { Alarm } from '../../logic/alarm';
import { BluffsSidebar } from '../panels/game/sidebars/bluffs-sidebar';
import { Button } from '../controls/button';
import type { DayAction } from '../../models/day-action';
import type { DayTimer } from '../../hooks/use-day-timer';
import { DebriefLogic } from '../../logic/debrief-logic';
import { FabledLoricSidebar } from '../panels/game/sidebars/fabled-loric-sidebar';
import type { Game } from '../../models/game';
import { GameLogic } from '../../logic/game-logic';
import type { GameSidebarPanel } from '../panels/game/top-bar';
import { GrimoirePanel } from '../panels/game/grimoire/grimoire-panel';
import type { GrimoireView } from '../../logic/grimoire-view-logic';
import { HistoryLogic } from '../../logic/history-logic';
import { HoldButton } from '../controls/hold-button';
import { LogSidebar } from '../panels/game/sidebars/log-sidebar';
import { LookBackSidebar } from '../panels/game/sidebars/look-back-sidebar';
import type { NightDrafts } from '../panels/game/sidebars/night-sidebar/night-sidebar';
import { NotesSidebar } from '../panels/game/sidebars/notes-sidebar';
import { PhasePanel } from '../panels/game/phase-panel';
import { PhaseType } from '../../enums/phase-type';
import { PlayerSidebar } from '../panels/game/sidebars/player-sidebar';
import { PostgameSidebar } from '../panels/game/sidebars/postgame-sidebar';
import type { Reveal } from '../../models/reveal';
import { RevealBuilder } from '../panels/reveal/reveal-builder';
import { RevealOverlay } from '../panels/reveal/reveal-overlay/reveal-overlay';
import { ScriptSidebar } from '../panels/game/sidebars/script-sidebar';
import { SeatMenu } from '../panels/game/seat-menu';
import type { SeatPick } from '../../models/seat-pick';
import { SettingsPanel } from '../panels/settings-panel';
import type { SetupSelection } from '../../models/setup-selection';
import { Text } from '../controls/text';
import { TravellerSidebar } from '../panels/game/sidebars/traveller-sidebar';
import { WinLogic } from '../../logic/win-logic';
import { useDayTimerExpiry } from '../../hooks/use-day-timer';
import { useSettings } from '../../context/settings-context';
import { useWakeLock } from '../../hooks/use-wake-lock';

interface Props {
	game: Game | null;
	onChange: (game: Game) => void;
	onCancel: () => void;
	onEndGame: () => void;
	onReRack: () => void;
	onPlayAgain: () => void;
	onHelp?: () => void;
}

const styles = stylex.create({
	gamePage: {
		height: '100%',
		width: '100%',
		overflow: 'hidden',
		padding: `${space.md} ${space.xl} ${space.xl} ${space.xl}`,
		display: 'flex',
		flexDirection: 'column',
		gap: space.md,
		backgroundColor: palette.background,
		color: palette.text
	},
	main: {
		flex: '1 1 0',
		minHeight: 0,
		display: 'flex',
		flexDirection: 'row',
		gap: space.lg
	},
	mainLeft: {
		flexDirection: 'row-reverse'
	},
	grimoire: {
		flex: '1 1 0',
		minWidth: 0
	},
	side: {
		flex: '0 0 400px',
		minWidth: 0,
		position: 'relative',
		// Keeps the raised curtain out of sight above the panel
		overflow: 'hidden'
	},
	// The open sidebar panel lies over the phase panel; closing it shows the panel again
	inspector: {
		position: 'absolute',
		inset: 0,
		zIndex: 5,
		display: 'flex',
		flexDirection: 'column',
		overflow: 'hidden',
		borderRadius: radius.large,
		backgroundColor: palette.background,
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: palette.controlBorder
	},
	inspectorHeader: {
		display: 'flex',
		alignItems: 'center',
		gap: space.md,
		padding: `${space.sm} ${space.sm} ${space.sm} ${space.lg}`,
		borderBottomWidth: '1px',
		borderBottomStyle: 'solid',
		borderBottomColor: palette.controlBorder
	},
	inspectorTitle: {
		flex: '1 1 auto',
		minWidth: 0
	},
	inspectorBody: {
		flex: '1 1 0',
		overflowY: 'auto',
		padding: space.md
	},
	// Privacy lowers an opaque curtain over the side panel; a blur would still leak colours and shapes.
	// It waits just above the panel and rolls down like a shutter, so hiding the grimoire is something you see happen
	curtain: {
		position: 'absolute',
		inset: 0,
		zIndex: 10,
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'center',
		gap: space.lg,
		backgroundColor: palette.backgroundDarkDark,
		color: palette.textDimmed,
		transform: 'translateY(-100%)',
		transition: {
			'default': 'transform 1000ms cubic-bezier(0.2, 0.8, 0.2, 1)',
			'@media (prefers-reduced-motion: reduce)': 'none'
		}
	},
	curtainDown: {
		transform: 'translateY(0)',
		// Only while it's down: on the way the shadow falls on the panel below its edge, and once home it's off the panel.
		// Waiting above, it would cast over the top of the panel, which is why it isn't on the curtain itself
		boxShadow: '0 10px 24px rgb(0 0 0 / 0.25)'
	},
	sideContent: {
		position: 'relative',
		height: '100%'
	},
	shortcuts: {
		width: '100%',
		borderCollapse: 'collapse',
		marginBottom: space.md,
		fontSize: font.base
	},
	shortcutKey: {
		width: '120px',
		padding: `${space.sm} ${space.md} ${space.sm} 0`,
		textAlign: 'left',
		fontWeight: '600',
		verticalAlign: 'top'
	},
	lookBack: {
		position: 'absolute',
		inset: 0,
		zIndex: 6
	}
});

export const GamePage = (props: Props) => {
	const [ selectedPlayerID, setSelectedPlayerID ] = useState<string | null>(null);
	const [ sidebarPanel, setSidebarPanel ] = useState<GameSidebarPanel | null>(null);
	const [ highlightedPlayerIDs, setHighlightedPlayerIDs ] = useState<string[]>([]);
	const [ setupSelection, setSetupSelection ] = useState<SetupSelection | null>(null);
	const [ reveal, setReveal ] = useState<Reveal | null>(null);
	const [ editingPlayerInfo, setEditingPlayerInfo ] = useState<boolean>(false);
	const [ revealBuilder, setRevealBuilder ] = useState<{ playerID: string | null } | null>(null);
	const [ privacy, setPrivacy ] = useState(false);
	const [ view, setView ] = useState<GrimoireView>('characters');
	const [ timer, setTimer ] = useState<DayTimer>({ duration: 5 * 60, endsAt: null });
	// Answers being filled in during the night, kept while the Storyteller looks at other things
	const [ nightDrafts, setNightDrafts ] = useState<NightDrafts>({});
	// A nomination being set up, or a vote being counted, on the circle
	const [ dayAction, setDayAction ] = useState<DayAction | null>(null);
	// A player's night choice being made by tapping seats
	const [ seatPick, setSeatPick ] = useState<SeatPick | null>(null);

	// A nomination or vote belongs to its day
	const phaseKey = props.game ? `${props.game.phase.type}-${props.game.phase.number}` : '';
	useEffect(() => setDayAction(null), [ phaseKey ]);
	const { settings } = useSettings();
	useWakeLock(props.game !== null);

	// A soft bell at dusk and dawn, if chimes are on
	const previousPhase = useRef(props.game?.phase.type ?? null);
	useEffect(() => {
		const before = previousPhase.current;
		const now = props.game?.phase.type ?? null;
		previousPhase.current = now;
		if (!settings.chimes || !before || (before === now)) {
			return;
		}
		if (now === PhaseType.Night) {
			Alarm.chime('dusk');
		} else if (now === PhaseType.Day) {
			Alarm.chime('dawn');
		}
	}, [ props.game?.phase.type, settings.chimes ]);

	// A seat number typed on the keyboard, passed to the grimoire as if it were tapped
	const [ tapRequest, setTapRequest ] = useState<{ index: number, n: number } | null>(null);
	// A grimoire corner asking the top bar to open the bluffs or Fabled / Loric sidebar
	const [ panelRequest, setPanelRequest ] = useState<{ id: 'bluffs' | 'fabled', n: number } | null>(null);

	// The curtain comes down whenever the app goes into the background, so opening the iPad at the table never shows the grimoire
	useEffect(() => {
		const onVisibility = () => {
			if (document.visibilityState === 'hidden') {
				setPrivacy(true);
				setSelectedPlayerID(null);
				setSidebarPanel(null);
				setRevealBuilder(null);
			}
		};
		document.addEventListener('visibilitychange', onVisibility);
		window.addEventListener('pagehide', onVisibility);
		return () => {
			document.removeEventListener('visibilitychange', onVisibility);
			window.removeEventListener('pagehide', onVisibility);
		};
	}, []);

	// Quick actions for a held seat
	const [ seatMenu, setSeatMenu ] = useState<{ playerID: string, x: number, y: number } | null>(null);
	// The past phase being looked back at, if any
	const [ lookBackKey, setLookBackKey ] = useState<string | null>(null);
	useEffect(() => setLookBackKey(null), [ phaseKey ]);
	const closeLookBack = () => setLookBackKey(null);
	// Once the game is over, the phase being stepped through; it starts again from setup each time the game is finished
	const [ debriefStep, setDebriefStep ] = useState(0);
	useEffect(() => {
		setDebriefStep(0);
		setHighlightedPlayerIDs([]);
	}, [ phaseKey ]);

	// The day timer belongs to its day: it stops when the phase changes
	useEffect(() => setTimer(t => ({ ...t, endsAt: null })), [ phaseKey ]);

	// When the day timer runs out, sound the alarm and reset it, ready to start again
	useDayTimerExpiry(timer, () => {
		Alarm.play();
		setTimer(t => ({ ...t, endsAt: null }));
	});

	const live = props.game;
	useShortcuts({
		keys: {
			'p': () => {
				setPrivacy(true);
				setSelectedPlayerID(null);
				setSidebarPanel(null);
			},
			'[': () => live && props.onChange({ ...live, topSeat: ((live.topSeat ?? 0) + 1) % live.players.length }),
			']': () => live && props.onChange({ ...live, topSeat: ((live.topSeat ?? 0) - 1 + live.players.length) % live.players.length }),
			'?': () => setSidebarPanel('shortcuts'),
			'n': () => {
				if (live?.phase.type === PhaseType.Day) {
					setDayAction({ type: 'nominate', isExile: false, nominatorID: null });
					setSelectedPlayerID(null);
				}
			},
			'ArrowRight': () => sendNightCommand('next'),
			'ArrowLeft': () => sendNightCommand('previous'),
			'space': () => sendNightCommand('show'),
			'Escape': () => {
				setSelectedPlayerID(null);
				setSidebarPanel(null);
				setDayAction(null);
				closeLookBack();
			}
		},
		digit: value => {
			if (live && (value >= 1) && (value <= live.players.length)) {
				setTapRequest(current => ({ index: value - 1, n: (current?.n ?? 0) + 1 }));
			}
		}
	}, !!live && !privacy && !reveal && !revealBuilder && (sidebarPanel !== 'shortcuts'));

	useShortcuts({
		keys: {
			p: () => {
				setPrivacy(true);
				setSelectedPlayerID(null);
				setSidebarPanel(null);
				setRevealBuilder(null);
			}
		}
	}, !!live && !privacy && !reveal && !!revealBuilder);

	useEffect(() => {
		if (sidebarPanel !== 'shortcuts') {
			return;
		}
		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				setSidebarPanel(null);
			}
		};
		window.addEventListener('keydown', closeOnEscape);
		return () => window.removeEventListener('keydown', closeOnEscape);
	}, [ sidebarPanel ]);

	if (!props.game) {
		return (
			<div {...stylex.props(styles.gamePage)}>
				<Text>No saved game is available.</Text>
				<Button type='quiet' icon={ChevronLeft} label='Back' onClick={props.onCancel} />
			</div>
		);
	}

	const game = props.game;
	// The phase tint behind the circle: night or day, if it's on
	const getTint = (phase: PhaseType) => settings.phaseTint ? (phase === PhaseType.Night ? 'night' : (phase === PhaseType.Day ? 'day' : null)) : null;
	const selectedPlayer = GameLogic.findPlayer(game, selectedPlayerID);
	const revealPlayer = revealBuilder?.playerID ? GameLogic.findPlayer(game, revealBuilder.playerID) : null;
	const snapshots = HistoryLogic.getSnapshots(game);
	const finished = DebriefLogic.isFinished(game);
	const debriefSteps = finished ? DebriefLogic.getSteps(game) : [];
	const debriefSnapshot = debriefSteps[ Math.min(debriefStep, debriefSteps.length - 1) ] ?? null;
	// Once the game is over, the circle always shows the phase being stepped through, so there's no looking back
	const lookBack = finished ? null : (snapshots.find(s => HistoryLogic.getPhaseKey(s.phase) === lookBackKey) ?? null);
	const onLookBackChange = (key: string | null) => {
		if (finished) {
			const index = debriefSteps.findIndex(s => HistoryLogic.getPhaseKey(s.phase) === key);
			if (index !== -1) {
				setDebriefStep(index);
				setHighlightedPlayerIDs([]);
			}
			return;
		}
		setLookBackKey(key);
		setSelectedPlayerID(null);
	};
	const pastSnapshot = debriefSnapshot ?? lookBack;
	const getSidebarContent = () => {
		switch (sidebarPanel) {
			case 'script':
				return <ScriptSidebar game={game} />;
			case 'history':
				return (
					<LogSidebar
						game={game}
						onLookBackChange={key => {
							onLookBackChange(key);
							setSidebarPanel(null);
						}}
					/>
				);
			case 'shortcuts':
				return (
					<>
						<table {...stylex.props(styles.shortcuts)}>
							<tbody>
								{
									[
										[ '→ and ←', 'Next and previous night step; after the game, the next and previous phase' ],
										[ 'Space', 'Show the current night step to the player' ],
										[ 'Seat number', 'Tap that seat: for a choice, a nomination or a hand' ],
										[ 'N', 'Start a nomination' ],
										[ 'P', 'Lower the privacy curtain' ],
										[ '[ and ]', 'Turn the circle one seat anticlockwise or clockwise' ],
										[ 'Esc', 'Close the seat details, or stop a nomination or vote' ],
										[ '?', 'Show these shortcuts' ]
									].map(([ key, does ]) => (
										<tr key={key}>
											<th scope='row' {...stylex.props(styles.shortcutKey)}><kbd>{key}</kbd></th>
											<td>{does}</td>
										</tr>
									))
								}
							</tbody>
						</table>
						<Text type='dimmed'>Shortcuts pause while you're typing in a text field.</Text>
					</>
				);
			case 'notes':
				return <NotesSidebar game={game} onChange={props.onChange} />;
			case 'bluffs':
				return <BluffsSidebar game={game} onChange={props.onChange} />;
			case 'fabled':
				return <FabledLoricSidebar game={game} onChange={props.onChange} />;
			case 'traveller':
				return <TravellerSidebar game={game} onChange={props.onChange} onShowToPlayer={id => setRevealBuilder({ playerID: id })} />;
			case 'settings':
				return <SettingsPanel />;
			default:
				return null;
		}
	};

	const onTogglePrivacy = () => {
		setPrivacy(current => !current);
		setSelectedPlayerID(null);
		setSidebarPanel(null);
	};

	return (
		<div {...stylex.props(styles.gamePage)}>
			<TopBar
				game={game}
				privacy={privacy}
				onTogglePrivacy={onTogglePrivacy}
				onHome={props.onCancel}
				onEndGame={props.onEndGame}
				onFinishGame={() => {
					setSelectedPlayerID(null);
					setSidebarPanel(null);
					props.onChange(DebriefLogic.finishGame(game, WinLogic.getSuggestedResult(game)?.winner ?? null));
				}}
				onReRack={props.onReRack}
				onShowPanel={panel => {
					setSelectedPlayerID(null);
					setSidebarPanel(panel);
				}}
				onHelp={props.onHelp}
				panelRequest={panelRequest}
			/>
			<div {...stylex.props(styles.main, settings.sidebarPosition === 'left' && styles.mainLeft)}>
				<div {...stylex.props(styles.grimoire)}>
					{
						pastSnapshot ?
							<GrimoirePanel
								game={HistoryLogic.getGameAt(game, pastSnapshot)}
								selectedPlayerID={null}
								highlightedPlayerIDs={finished ? highlightedPlayerIDs : []}
								setupSelection={null}
								onSetupSelectionChange={() => null}
								onChange={() => null}
								onPlayerSelected={() => null}
								privacy={privacy}
								timer={timer}
								view={view}
								onViewChange={setView}
								tint={getTint(pastSnapshot.phase.type)}
							/>
							:
							<GrimoirePanel
								game={game}
								selectedPlayerID={selectedPlayerID}
								highlightedPlayerIDs={highlightedPlayerIDs}
								setupSelection={setupSelection}
								onSetupSelectionChange={setSetupSelection}
								onChange={props.onChange}
								onPlayerSelected={id => {
									if (!privacy) {
										setSidebarPanel(null);
										setSelectedPlayerID(id);
									}
								}}
								privacy={privacy}
								timer={timer}
								turnable={true}
								dayAction={privacy ? null : dayAction}
								seatPick={privacy ? null : seatPick}
								onDayActionChange={setDayAction}
								view={view}
								onViewChange={setView}
								inkable={true}
								tint={getTint(game.phase.type)}
								onSeatLongPress={(player, x, y) => setSeatMenu({ playerID: player.id, x, y })}
								tapRequest={tapRequest}
								onCornerClick={corner => setPanelRequest(current => ({ id: corner, n: (current?.n ?? 0) + 1 }))}
							/>
					}
				</div>
				<div {...stylex.props(styles.side)}>
					<div {...stylex.props(styles.curtain, privacy && styles.curtainDown)} inert={!privacy} aria-hidden={!privacy}>
						<HoldButton icon={EyeOff} label='Hold To Show' onHold={onTogglePrivacy} />
						<Text type='h3'>The grimoire is hidden</Text>
						<Text type='dimmed'>Press and hold to show it</Text>
					</div>
					<div {...stylex.props(styles.sideContent)} inert={privacy} aria-hidden={privacy}>
						{/* Looking back lies over the phase panel, which keeps its place underneath */}
						{
							lookBack && !sidebarPanel ?
								<div {...stylex.props(styles.lookBack)}>
									<LookBackSidebar game={game} snapshot={lookBack} onClose={closeLookBack} />
								</div>
								: null
						}
						{
							finished ?
								<PostgameSidebar
									game={game}
									stepIndex={debriefStep}
									onStepChange={setDebriefStep}
									highlightedPlayerIDs={highlightedPlayerIDs}
									onHighlightPlayersChange={setHighlightedPlayerIDs}
									onChange={props.onChange}
									onEndGame={props.onEndGame}
									onPlayAgain={props.onPlayAgain}
								/>
								:
								<PhasePanel
									game={game}
									setupSelection={setupSelection}
									nightDrafts={nightDrafts}
									onNightDraftsChange={setNightDrafts}
									onSetupSelectionChange={selection => {
										setSetupSelection(selection);
										if (selection?.type === 'character') {
											setSelectedPlayerID(null);
										}
									}}
									onChange={props.onChange}
									onShowReveal={setReveal}
									onOpenRevealBuilder={() => setRevealBuilder({ playerID: null })}
									onHighlightPlayersChange={setHighlightedPlayerIDs}
									dayAction={dayAction}
									timer={timer}
									onTimerChange={setTimer}
									onSeatPickChange={setSeatPick}
									onDayActionChange={action => {
										setDayAction(action);
										setSelectedPlayerID(null);
									}}
								/>
						}
						{
							sidebarPanel ?
								<div {...stylex.props(styles.inspector)} role='region' aria-label={sidebarPanel === 'script' ? `${game.script.name} script information` : gameSidebarPanelTitles[ sidebarPanel ]}>
									<div {...stylex.props(styles.inspectorHeader)}>
										<div {...stylex.props(styles.inspectorTitle)}>
											<Text type='h2'>{gameSidebarPanelTitles[ sidebarPanel ]}</Text>
										</div>
										<Button type='quiet' icon={X} iconOnly={true} label='Close' onClick={() => setSidebarPanel(null)} />
									</div>
									<div {...stylex.props(styles.inspectorBody)}>
										{getSidebarContent()}
									</div>
								</div>
								: null
						}
						{
							selectedPlayer ?
								<div {...stylex.props(styles.inspector)} role='region' aria-label={`${selectedPlayer.name}, seat ${game.players.indexOf(selectedPlayer) + 1}`}>
									<div {...stylex.props(styles.inspectorHeader)}>
										<div {...stylex.props(styles.inspectorTitle)}>
											<Text type='h2'>{selectedPlayer.name}</Text>
										</div>
										<Button type='quiet' icon={Edit} iconOnly={true} label='Edit' pressed={editingPlayerInfo} onClick={() => setEditingPlayerInfo(current => !current)} />
										<Button type='quiet' icon={Presentation} iconOnly={true} label='Show to player' onClick={() => setRevealBuilder({ playerID: selectedPlayer.id })} />
										<Button type='quiet' icon={X} iconOnly={true} label='Close' onClick={() => setSelectedPlayerID(null)} />
									</div>
									<div {...stylex.props(styles.inspectorBody)}>
										<PlayerSidebar
											key={selectedPlayer.id}
											game={game}
											player={selectedPlayer}
											editing={editingPlayerInfo}
											onChange={props.onChange}
										/>
									</div>
								</div>
								: null
						}
					</div>
				</div>
			</div>
			{
				seatMenu && !privacy && GameLogic.findPlayer(game, seatMenu.playerID) ?
					<SeatMenu
						game={game}
						player={GameLogic.findPlayer(game, seatMenu.playerID)!}
						x={seatMenu.x}
						y={seatMenu.y}
						onChange={props.onChange}
						onDetails={() => {
							setSidebarPanel(null);
							setSelectedPlayerID(seatMenu.playerID);
						}}
						onShowToPlayer={() => setRevealBuilder({ playerID: seatMenu.playerID })}
						onClose={() => setSeatMenu(null)}
					/>
					: null
			}
			{
				revealBuilder && (revealBuilder.playerID === null || revealPlayer) ?
					<div inert={!!reveal} aria-hidden={!!reveal}>
						<RevealBuilder
							game={game}
							player={revealPlayer ?? undefined}
							title={revealPlayer ? `Show to ${revealPlayer.name}` : 'Show to group'}
							onClose={() => setRevealBuilder(null)}
							onShow={setReveal}
						/>
					</div>
					: null
			}
			{
				reveal ?
					<RevealOverlay game={game} reveal={reveal} onClose={() => setReveal(null)} />
					: null
			}
		</div>
	);
};
