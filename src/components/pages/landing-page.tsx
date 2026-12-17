import * as stylex from '@stylexjs/stylex';
import { BookOpen, CircleHelp, Play, Plus, Repeat, Settings } from 'lucide-react';
import { MIN_SCREEN_HEIGHT, MIN_SCREEN_WIDTH, useScreenFit } from '../../hooks/use-screen-fit';
import { font, palette, radius, shadow, size, space } from '../../tokens.stylex';
import { Button } from '../controls/button';
import { Callout } from '../controls/callout';
import { ClockMechanism } from '../panels/clock-mechanism/clock-mechanism';
import { Divider } from '../controls/divider';
import type { Game } from '../../models/game';
import { GameLogic } from '../../logic/game-logic';
import { PageHeader } from '../controls/page-header';
import { PhaseLogic } from '../../logic/phase-logic';
import { PlayerState } from '../../enums/player-state';
import { SeatRing } from '../panels/seat-ring';
import { SettingsPanel } from '../panels/settings-panel';
import { Sheet } from '../controls/sheet';
import { Spacer } from '../controls/spacer';
import { Text } from '../controls/text';
import ccc from '../../assets/ccc.png';
import clockRing from '../../assets/clock-ring.svg';
import { useState } from 'react';

interface Props {
	game: Game | null;
	// The players from the last game that ended, who can play again
	lastPlayerNames: string[] | null;
	onSetPage: (page: string) => void;
	onPlayAgain: () => void;
}

const rotateClockRing = stylex.keyframes({
	from: { transform: 'rotate(-5.625deg)' },
	to: { transform: 'rotate(354.375deg)' }
});

const styles = stylex.create({
	landingPage: {
		height: '100%',
		width: '100%',
		display: 'flex',
		flexDirection: 'column',
		overflow: 'hidden',
		padding: `${space.lg} ${space.xl}`,
		gap: space.lg,
		backgroundColor: palette.background,
		color: palette.text
	},
	headerActions: {
		display: 'flex',
		justifyContent: 'center',
		gap: space.sm
	},
	content: {
		flex: '1 1 0',
		display: 'flex',
		flexDirection: 'row',
		justifyContent: 'space-evenly'
	},
	leftColumn: {
		flex: '0 0 auto',
		width: 'min(560px, 45vw, 80vh)',
		aspectRatio: '1 / 1',
		alignSelf: 'center',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'center'
	},
	rightColumn: {
		flex: '0 0 400px',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'stretch',
		justifyContent: 'center'
	},
	savedGame: {
		appearance: 'none',
		margin: 0,
		width: '100%',
		height: '100%',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'stretch',
		gap: space.lg,
		padding: space.xl,
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: palette.controlBorder,
		borderRadius: radius.xlarge,
		backgroundColor: {
			'default': palette.controlFace,
			':hover': { 'default': null, '@media (hover: hover)': palette.controlFaceHighlight }
		},
		color: palette.text,
		fontFamily: 'inherit',
		textAlign: 'left',
		cursor: 'pointer',
		boxShadow: shadow.medium,
		outline: {
			'default': 'none',
			':focus-visible': `3px solid ${palette.controlBorderHighlight}`
		},
		transform: {
			'default': null,
			':active': 'scale(0.99)'
		}
	},
	thumbnail: {
		position: 'relative',
		flex: '1 1 0',
		minHeight: 0,
		maxWidth: '100%',
		alignSelf: 'center',
		aspectRatio: '1 / 1',
		pointerEvents: 'none'
	},
	ring: {
		position: 'absolute',
		left: '26%', // The middle of the seat ring, as in seat-ring.tsx
		top: '26%',
		width: '48%',
		height: '48%',
		transform: 'rotate(-5.625deg)',
		animationName: {
			'default': rotateClockRing,
			'@media (prefers-reduced-motion: reduce)': 'none'
		},
		animationDuration: '600s',
		animationTimingFunction: 'linear',
		animationIterationCount: 'infinite'
	},
	// With no saved game, the clock itself fills the space the game card would take
	clock: {
		position: 'relative',
		width: '100%',
		aspectRatio: '1 / 1',
		pointerEvents: 'none'
	},
	// Scaled up from the seat ring's middle box, so the clock fills its own square
	clockFace: {
		position: 'absolute',
		inset: '-54.1667%' // 26 / 48 of the clock's own width on each side
	},
	cardText: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: space.md
	},
	phase: {
		fontSize: font.xxl,
		fontWeight: '700'
	},
	resume: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: space.sm,
		padding: `${space.md} ${space.xl}`,
		borderRadius: radius.large,
		backgroundColor: palette.controlFacePrimary,
		color: palette.textLight,
		fontWeight: '600',
		fontSize: font.base
	},
	// The legal disclaimer, mirroring the page header at the other end of the page
	footer: {
		flexShrink: 0,
		display: 'flex',
		alignItems: 'center',
		gap: space.lg,
		minHeight: size.control,
		padding: `${space.xs} ${space.xs} ${space.xs} ${space.md}`,
		backgroundColor: palette.backgroundDark,
		borderRadius: `${radius.medium} 29px 29px ${radius.medium}`
	},
	disclaimer: {
		flex: '1 1 auto',
		minWidth: 0,
		margin: 0,
		color: palette.textDimmed,
		fontSize: font.sm
	},
	disclaimerLink: {
		color: 'inherit'
	},
	badge: {
		flexShrink: 0,
		height: '50px',
		width: 'auto'
	}
});

export const LandingPage = (props: Props) => {
	const game = props.game;
	const [ showSettings, setShowSettings ] = useState(false);
	const screenFit = useScreenFit();

	const getScreenFitCallout = () => {
		switch (screenFit) {
			case 'portrait':
				return <Callout type='warning'>Grimwright is laid out for a screen held sideways. Turn it to landscape before you start.</Callout>;
			case 'small':
				return <Callout type='warning'>This screen is smaller than Grimwright is designed for ({MIN_SCREEN_WIDTH} × {MIN_SCREEN_HEIGHT} or larger), so some parts of a game may be cramped or cut off.</Callout>;
			default:
				return null;
		}
	};

	const screenFitCallout = getScreenFitCallout();

	return (
		<div {...stylex.props(styles.landingPage)}>
			<PageHeader
				title='Grimwright'
				actions={
					<div {...stylex.props(styles.headerActions)}>
						<Button type='quiet' icon={BookOpen} label='Scripts & Characters' onClick={() => props.onSetPage('browse')} />
						<Button type='quiet' icon={Settings} label='Settings' onClick={() => setShowSettings(true)} />
						<Button type='quiet' icon={CircleHelp} label='Help' onClick={() => props.onSetPage('help')} />
					</div>
				}
			/>
			<div {...stylex.props(styles.content)}>
				<div {...stylex.props(styles.leftColumn)}>
					{
						game ?
							<button
								type='button'
								aria-label={`Resume the game: ${PhaseLogic.getLabel(game.phase)}, ${game.script.name}`}
								{...stylex.props(styles.savedGame)}
								onClick={() => props.onSetPage('game')}
							>
								<div aria-hidden='true' {...stylex.props(styles.thumbnail)}>
									<SeatRing
										seats={game.players.map(p => ({
											id: p.id,
											name: p.name,
											character: null,
											dead: p.state !== PlayerState.Alive,
											ghostVote: false,
											reminders: [],
											badge: null,
											selected: false,
											target: false,
											highlighted: false
										}))}
										topSeat={game.topSeat ?? 0}
										privacy={true}
										centre={
											<>
												<ClockMechanism />
												<img src={clockRing} alt='' {...stylex.props(styles.ring)} />
											</>
										}
									/>
								</div>
								<div {...stylex.props(styles.cardText)}>
									<div>
										<div {...stylex.props(styles.phase)}>{PhaseLogic.getLabel(game.phase)}</div>
										<Text type='dimmed'>{game.script.name} · {GameLogic.getPlayerSummary(game)}</Text>
									</div>
									<span {...stylex.props(styles.resume)}><Play size={18} aria-hidden='true' />Resume</span>
								</div>
							</button>
							:
							<div aria-hidden='true' {...stylex.props(styles.clock)}>
								<div {...stylex.props(styles.clockFace)}>
									<ClockMechanism />
									<img src={clockRing} alt='' {...stylex.props(styles.ring)} />
								</div>
							</div>
					}
				</div>
				<div {...stylex.props(styles.rightColumn)}>
					<Spacer>
						<Button type={game === null ? 'primary' : 'default'} block={true} icon={Plus} label='Start A New Game' onClick={() => props.onSetPage('setup')} />
						{
							(game === null) && props.lastPlayerNames ?
								<>
									<Button block={true} icon={Repeat} label='Play Again With These Players' onClick={props.onPlayAgain} />
									<Text type='dimmed'>{props.lastPlayerNames.join(', ')}</Text>
								</>
								: null
						}
						{
							screenFitCallout ?
								<>
									<Divider />
									{screenFitCallout}
								</>
								: null
						}
					</Spacer>
				</div>
			</div>
			<footer {...stylex.props(styles.footer)}>
				<p {...stylex.props(styles.disclaimer)}>
					Grimwright is a community-made app and is not affiliated with, endorsed by, or sponsored by The Pandemonium Institute or Blood on the Clocktower.
					Visit the official website: <a href='https://www.bloodontheclocktower.com' target='_blank' rel='noopener noreferrer' {...stylex.props(styles.disclaimerLink)}>bloodontheclocktower.com</a>.
				</p>
				<img src={ccc} alt='Community Created Content' {...stylex.props(styles.badge)} />
			</footer>
			{showSettings ? <Sheet title='Settings' onClose={() => setShowSettings(false)}><SettingsPanel /></Sheet> : null}
		</div>
	);
};
