import * as stylex from '@stylexjs/stylex';
import { BookOpen, ChevronLeft, ChevronRight, CircleHelp, ClipboardList, Drama, Ellipsis, EyeOff, FileText, Flag, History, Image as ImageIcon, Keyboard, Moon, NotebookPen, Settings, Share, Sparkles, Sun, UserPlus, VenetianMask } from 'lucide-react';
import { font, palette, radius, size, space } from '../../../tokens.stylex';
import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { Button } from '../../controls/button';
import { ConfirmButton } from '../../controls/confirm-button';
import { Divider } from '../../controls/divider';
import type { Game } from '../../../models/game';
import { GameLogic } from '../../../logic/game-logic';
import { HistoryLogic } from '../../../logic/history-logic';
import { PhaseLogic } from '../../../logic/phase-logic';
import { PhaseType } from '../../../enums/phase-type';
import { Popover } from '../../controls/popover';
import { ToastSlot } from '../../controls/toast';
import { Toolbar } from '../../controls/toolbar';
import { Utility } from '../../../utils/utility';
import { useFeatureFlag } from '../../../context/settings-context';

export type GameSidebarPanel = 'script' | 'history' | 'shortcuts' | 'notes' | 'bluffs' | 'fabled' | 'traveller' | 'settings';

export const gameSidebarPanelTitles: Record<GameSidebarPanel, string> = {
	script: 'Script information',
	history: 'History',
	shortcuts: 'Keyboard shortcuts',
	notes: 'Notes',
	bluffs: 'Bluffs',
	fabled: 'Fabled and Loric',
	traveller: 'Add a Traveller',
	settings: 'Settings'
};

type MenuPanel = Exclude<GameSidebarPanel, 'script' | 'history' | 'shortcuts'>;

interface Props {
	game: Game;
	privacy: boolean;
	onTogglePrivacy: () => void;
	onHome: () => void;
	onEndGame: () => void;
	// Moves the game to its postgame state, for stepping back through it with the table
	onFinishGame: () => void;
	onReRack: () => void;
	onShowPanel: (panel: GameSidebarPanel) => void;
	onHelp?: () => void;
	// Opens a sidebar panel from elsewhere, eg a grimoire corner; n changes with each request
	panelRequest?: { id: 'bluffs' | 'fabled', n: number } | null;
}

const styles = stylex.create({
	topBar: {
		display: 'flex',
		alignItems: 'center',
		gap: space.sm,
		minHeight: '56px',
		padding: space.xs,
		backgroundColor: palette.backgroundDark,
		borderRadius: radius.medium
	},
	// The phase, and the toast when there is one
	titleArea: {
		position: 'relative',
		flex: '1 1 auto',
		minWidth: 0,
		display: 'flex',
		alignItems: 'center',
		alignSelf: 'stretch'
	},
	phase: {
		display: 'flex',
		flexDirection: 'row',
		alignItems: 'center',
		gap: space.md,
		justifyContent: 'center',
		minHeight: size.control,
		padding: `${space.xs} ${space.lg}`,
		borderRadius: radius.pill,
		backgroundColor: palette.controlFace
	},
	phaseName: {
		fontSize: font.lg,
		fontWeight: '700',
		lineHeight: 1.2
	},
	phaseDetail: {
		fontSize: font.sm,
		color: palette.textDimmed
	},
	menu: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'stretch',
		gap: space.xxs,
		minWidth: '240px'
	},
	menuItem: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'stretch'
	}
});

// The phase, and the tools needed now and then: the script, history, notes, privacy and the menu
export const TopBar = (props: Props) => {
	const artwork = useFeatureFlag('artwork');
	const [ menuOpen, setMenuOpen ] = useState(false);
	// The menu's share options are a page of their own, so the menu fits on the smallest screen
	const [ menuPage, setMenuPage ] = useState<'main' | 'characters' | 'share'>('main');
	const closeMenu = useCallback(() => setMenuOpen(false), []);

	const onPanelRequest = useEffectEvent(() => {
		if (props.panelRequest) {
			setMenuOpen(false);
			props.onShowPanel(props.panelRequest.id);
		}
	});
	useEffect(() => onPanelRequest(), [ props.panelRequest?.n ]);

	const openPanel = (id: GameSidebarPanel) => {
		setMenuOpen(false);
		props.onShowPanel(id);
	};

	const menuItem = (id: MenuPanel, icon: typeof BookOpen) => (
		<div {...stylex.props(styles.menuItem)}>
			<Button type='quiet' icon={icon} label={Utility.titleCase(gameSidebarPanelTitles[ id ])} block={true} alignStart={true} onClick={() => openPanel(id)} />
		</div>
	);

	// The menu opens on its main page
	const moreButton = (
		<Button
			type='quiet'
			icon={Ellipsis}
			iconOnly={true}
			label='More'
			onClick={() => {
				setMenuPage('main');
				setMenuOpen(value => !value);
			}}
		/>
	);

	// Both are loaded on first use, so their code isn't part of starting the app
	const shareGrimoire = async () => {
		const { GrimoireImageLogic } = await import('../../../logic/grimoire-image-logic');
		const file = await GrimoireImageLogic.getExport(props.game, { artwork: artwork });
		await Utility.share(file.filename, file.blob, 'image/png');
	};

	const shareScript = async () => {
		const { ScriptPDFLogic } = await import('../../../logic/script-pdf-logic');
		const file = await ScriptPDFLogic.getExport(props.game.script, { artwork: artwork });
		await Utility.share(file.filename, file.bytes, 'application/pdf');
	};

	return (
		<div {...stylex.props(styles.topBar)}>
			{
				// Nothing up here while the grimoire is hidden: it's shown again from the curtain
				props.privacy ?
					null
					:
					<>
						<Button type='quiet' icon={ChevronLeft} iconOnly={true} label='Home (the game is saved)' onClick={props.onHome} />
						<div {...stylex.props(styles.titleArea)}>
							<div {...stylex.props(styles.phase)}>
								{props.game.phase.type === PhaseType.Night ? <Moon size={22} aria-hidden='true' /> : (props.game.phase.type === PhaseType.Day ? <Sun size={22} aria-hidden='true' /> : (props.game.phase.type === PhaseType.Finished ? <Flag size={22} aria-hidden='true' /> : <ClipboardList size={22} aria-hidden='true' />))}
								<div>
									<div {...stylex.props(styles.phaseName)}>{PhaseLogic.getLabel(props.game.phase)}</div>
									<div {...stylex.props(styles.phaseDetail)}>{props.game.script.name} · {GameLogic.getPlayerSummary(props.game)}</div>
								</div>
							</div>
							<ToastSlot />
						</div>
						<Toolbar label='Game tools'>
							<Button type='quiet' icon={BookOpen} label='Script' onClick={() => openPanel('script')} />
							<Button type='quiet' icon={History} label='History' onClick={() => openPanel('history')} />
							<Button type='quiet' icon={NotebookPen} label='Notes' onClick={() => openPanel('notes')} />
							<Button type='quiet' icon={EyeOff} label='Hide' onClick={props.onTogglePrivacy} />
							<Popover
								open={menuOpen}
								label='More'
								anchor={moreButton}
								onClose={closeMenu}
							>
								{
									menuPage === 'main' ?
										<div {...stylex.props(styles.menu)}>
											<div {...stylex.props(styles.menuItem)}>
												<Button type='quiet' icon={Drama} trailingIcon={ChevronRight} label='Characters' block={true} alignStart={true} onClick={() => setMenuPage('characters')} />
											</div>
											{menuItem('traveller', UserPlus)}
											<div {...stylex.props(styles.menuItem)}>
												<Button
													type='quiet'
													icon={Keyboard}
													label='Keyboard Shortcuts'
													block={true}
													alignStart={true}
													onClick={() => {
														openPanel('shortcuts');
													}}
												/>
											</div>
											<div {...stylex.props(styles.menuItem)}>
												<Button type='quiet' icon={Share} trailingIcon={ChevronRight} label='Share' block={true} alignStart={true} onClick={() => setMenuPage('share')} />
											</div>
											{menuItem('settings', Settings)}
											{
												props.onHelp ?
													<div {...stylex.props(styles.menuItem)}>
														<Button
															type='quiet'
															icon={CircleHelp}
															label='Help'
															block={true}
															alignStart={true}
															onClick={() => {
																setMenuOpen(false);
																props.onHelp?.();
															}}
														/>
													</div>
													: null
											}
											<Divider />
											<ConfirmButton block={true} label='Re-Rack' confirmLabel='Re-Rack The Game' message='This ends the game and sets up a new one with the same players and script.' onConfirm={props.onReRack} />
											{
												(props.game.phase.type === PhaseType.Night) || (props.game.phase.type === PhaseType.Day) ?
													<ConfirmButton block={true} label='Finish Game' confirmLabel='Finish Game' message='This stops the game so you can step back through it with the table. It can be undone.' onConfirm={() => { setMenuOpen(false); props.onFinishGame(); }} />
													:
													<ConfirmButton block={true} label='Close Game' confirmLabel='Close The Game' onConfirm={props.onEndGame} />
											}
										</div>
										: null
								}
								{
									menuPage === 'characters' ?
										<div {...stylex.props(styles.menu)}>
											<div {...stylex.props(styles.menuItem)}>
												<Button type='quiet' icon={ChevronLeft} label='Back' block={true} alignStart={true} onClick={() => setMenuPage('main')} />
											</div>
											<Divider />
											{menuItem('bluffs', VenetianMask)}
											{menuItem('fabled', Sparkles)}
										</div>
										: null
								}
								{
									menuPage === 'share' ?
										<div {...stylex.props(styles.menu)}>
											<div {...stylex.props(styles.menuItem)}>
												<Button type='quiet' icon={ChevronLeft} label='Back' block={true} alignStart={true} onClick={() => setMenuPage('main')} />
											</div>
											<Divider />
											<div {...stylex.props(styles.menuItem)}>
												<Button
													type='quiet'
													icon={Share}
													label='Share A Game Summary'
													block={true}
													alignStart={true}
													onClick={() => {
														setMenuOpen(false);
														void Utility.share(`${Utility.toFilename(props.game.script.name, 'game')}-summary.txt`, HistoryLogic.getSummary(props.game), 'text/plain');
													}}
												/>
											</div>
											<div {...stylex.props(styles.menuItem)}>
												<Button
													type='quiet'
													icon={ImageIcon}
													label='Share A Picture Of The Grimoire'
													block={true}
													alignStart={true}
													onClick={() => {
														setMenuOpen(false);
														void shareGrimoire();
													}}
												/>
											</div>
											<div {...stylex.props(styles.menuItem)}>
												<Button
													type='quiet'
													icon={FileText}
													label='Share The Script As A PDF'
													block={true}
													alignStart={true}
													onClick={() => {
														setMenuOpen(false);
														void shareScript();
													}}
												/>
											</div>
										</div>
										: null
								}
							</Popover>
						</Toolbar>
					</>
			}
		</div>
	);
};
