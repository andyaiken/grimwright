import * as stylex from '@stylexjs/stylex';
import { Eye, Hand, SkipForward } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../../../controls/button.tsx';
import { CharacterCard } from './character-card.tsx';
import { CharacterLogic } from '../../../../logic/character-logic.ts';
import type { Game } from '../../../../models/game.ts';
import { GameLogic } from '../../../../logic/game-logic.ts';
import { GrimoireViewLogic } from '../../../../logic/grimoire-view-logic.ts';
import { SetupLogic } from '../../../../logic/setup-logic.ts';
import { darkTheme } from '../../../../themes.ts';
import { palette } from '../../../../tokens.stylex.ts';

interface Props {
	game: Game;
	onChange: (game: Game) => void;
	onClose: () => void;
}

// How long the Storyteller holds the corner control to take the iPad back, so a player's stray tap can't open the grimoire
const closeHoldMs = 800;

const styles = stylex.create({
	// Always dark, like the reveal overlay, so it never flashes a bright screen across a dark room
	overlay: {
		position: 'fixed',
		inset: 0,
		zIndex: 100,
		backgroundColor: '#000000',
		color: '#ffffff',
		display: 'flex',
		flexDirection: 'column',
		padding: '40px',
		userSelect: 'none',
		WebkitUserSelect: 'none',
		WebkitTouchCallout: 'none',
		touchAction: 'none'
	},
	tappable: {
		cursor: 'pointer'
	},
	content: {
		margin: 'auto',
		width: '100%',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: '36px',
		textAlign: 'center'
	},
	coverText: {
		fontSize: '52px',
		fontWeight: '700',
		lineHeight: 1.15
	},
	title: {
		fontSize: '36px',
		fontWeight: '600',
		lineHeight: 1.15
	},
	subs: {
		display: 'flex',
		flexDirection: 'column',
		gap: '10px'
	},
	sub: {
		fontSize: '20px',
		color: palette.textDimmed
	},
	// The bag: every token still in it, face down
	tokens: {
		display: 'flex',
		flexWrap: 'wrap',
		justifyContent: 'center',
		gap: '22px',
		maxWidth: '900px'
	},
	token: {
		appearance: 'none',
		margin: 0,
		padding: 0,
		width: '112px',
		height: '112px',
		borderRadius: '50%',
		borderWidth: '2px',
		borderStyle: 'solid',
		borderColor: 'rgba(255, 255, 255, 0.35)',
		backgroundImage: 'radial-gradient(circle at 35% 30%, #3a3a42, #17171b 70%)',
		boxShadow: 'inset 0 0 0 7px rgba(255, 255, 255, 0.06)',
		cursor: 'pointer',
		outline: {
			'default': 'none',
			':focus-visible': '3px solid #ffffff'
		},
		transform: {
			'default': 'none',
			':active': 'scale(0.94)'
		},
		transition: {
			'default': 'transform 120ms ease',
			'@media (prefers-reduced-motion: reduce)': 'none'
		}
	},
	// The character shows only while this is held, so it's hidden the moment the player lets go
	holder: {
		appearance: 'none',
		margin: 0,
		boxSizing: 'border-box',
		width: 'min(900px, 100%)',
		minHeight: '460px',
		padding: '24px',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		borderWidth: '2px',
		borderStyle: 'dashed',
		borderColor: 'rgba(255, 255, 255, 0.35)',
		borderRadius: '40px',
		backgroundColor: 'transparent',
		color: 'inherit',
		font: 'inherit',
		cursor: 'pointer',
		touchAction: 'none',
		outline: {
			'default': 'none',
			':focus-visible': '3px solid #ffffff'
		}
	},
	holderOpen: {
		borderColor: 'transparent'
	},
	holdPrompt: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: '20px',
		fontSize: '32px',
		fontWeight: '600'
	},
	actions: {
		minHeight: '56px',
		display: 'flex',
		justifyContent: 'center'
	},
	footer: {
		flexShrink: 0,
		display: 'grid',
		gridTemplateColumns: '1fr auto 1fr',
		alignItems: 'end',
		gap: '24px',
		paddingTop: '24px'
	},
	hint: {
		textAlign: 'center',
		fontSize: '15px',
		color: palette.textDimmed
	},
	// Small and dim, in the corner: it's for the Storyteller, not the player holding the iPad
	close: {
		appearance: 'none',
		justifySelf: 'end',
		margin: 0,
		padding: '10px 14px',
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: 'rgba(255, 255, 255, 0.2)',
		borderRadius: '999px',
		backgroundColor: 'transparent',
		color: palette.textDimmed,
		font: 'inherit',
		fontSize: '13px',
		cursor: 'pointer',
		touchAction: 'none'
	}
});

type Stage = 'pass' | 'draw' | 'look' | 'done';

// The bag goes round the table on the iPad while everyone has their eyes closed: each player in turn opens their eyes, taps a face-down token, holds to see their character, and passes it on.
// Each draw seats its character straight away, so closing this part-way loses nothing, and whoever is left can draw later
export const PassDrawOverlay = (props: Props) => {
	// Players who weren't there for their turn, so they come round again after everyone else
	const [ skippedIDs, setSkippedIDs ] = useState<string[]>([]);
	const getNext = (game: Game, skipped: string[]) => {
		const order = SetupLogic.getDrawOrder(game);
		return [ ...order.filter(p => !skipped.includes(p.id)), ...order.filter(p => skipped.includes(p.id)) ][ 0 ]?.id ?? null;
	};
	const [ playerID, setPlayerID ] = useState<string | null>(() => getNext(props.game, []));
	const [ stage, setStage ] = useState<Stage>(playerID ? 'pass' : 'done');
	const [ holding, setHolding ] = useState<boolean>(false);
	const [ seen, setSeen ] = useState<boolean>(false);
	// How many players have drawn since this opened: the first handoff is read by the Storyteller, the rest by the player who just drew
	const [ drawnCount, setDrawnCount ] = useState<number>(0);
	const closeTimer = useRef<number | null>(null);
	const monograms = useMemo(() => GrimoireViewLogic.getMonograms(props.game), [ props.game ]);
	const player = playerID ? GameLogic.findPlayer(props.game, playerID) : null;
	const drawn = player ? SetupLogic.getDrawnCharacter(props.game, player) : null;

	// Escape gives the iPad back to the Storyteller
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				props.onClose();
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [ props ]);

	useEffect(() => () => {
		if (closeTimer.current !== null) {
			window.clearTimeout(closeTimer.current);
		}
	}, []);

	const goTo = (skipped: string[]) => {
		const next = getNext(props.game, skipped);
		setSkippedIDs(skipped);
		setPlayerID(next);
		setHolding(false);
		setSeen(false);
		setStage(next ? 'pass' : 'done');
	};

	const onDraw = () => {
		if (playerID) {
			props.onChange(SetupLogic.drawCharacter(props.game, playerID));
			setDrawnCount(drawnCount + 1);
			setStage('look');
		}
	};

	const startClose = () => {
		closeTimer.current = window.setTimeout(props.onClose, closeHoldMs);
	};

	const cancelClose = () => {
		if (closeTimer.current !== null) {
			window.clearTimeout(closeTimer.current);
			closeTimer.current = null;
		}
	};

	const getCover = (text: string, subs: string[] = []) => (
		<div {...stylex.props(styles.content)}>
			<Hand size={72} aria-hidden='true' />
			<div {...stylex.props(styles.coverText)}>{text}</div>
			{subs.length > 0 ? <div {...stylex.props(styles.subs)}>{subs.map(sub => <div key={sub} {...stylex.props(styles.sub)}>{sub}</div>)}</div> : null}
		</div>
	);

	const getDraw = () => (
		<div {...stylex.props(styles.content)}>
			<div {...stylex.props(styles.title)}>{player?.name}, draw a token from the bag</div>
			<div {...stylex.props(styles.tokens)}>
				{props.game.bag.map((c, n) => <button key={`${c.id}-${n}`} type='button' aria-label={`Token ${n + 1}`} {...stylex.props(styles.token)} onClick={onDraw} />)}
			</div>
		</div>
	);

	const getLook = () => (
		<div {...stylex.props(styles.content)}>
			<div {...stylex.props(styles.title)}>{player?.name}, you have your token</div>
			<button
				type='button'
				aria-label='Hold to see your character'
				{...stylex.props(styles.holder, holding && styles.holderOpen)}
				onPointerDown={e => {
					e.currentTarget.setPointerCapture(e.pointerId);
					setHolding(true);
					setSeen(true);
				}}
				onPointerUp={() => setHolding(false)}
				onPointerCancel={() => setHolding(false)}
				onContextMenu={e => e.preventDefault()}
			>
				{
					holding && drawn ?
						<CharacterCard character={drawn} monogram={monograms.get(drawn.id) ?? CharacterLogic.getMonogram(drawn.name)} size='standard' />
						:
						<div {...stylex.props(styles.holdPrompt)}>
							<Eye size={64} aria-hidden='true' />
							Press and hold here to look
						</div>
				}
			</button>
			<div {...stylex.props(styles.actions)}>
				{seen && !holding ? <Button type='primary' label='I Know My Character' onClick={() => goTo(skippedIDs)} /> : null}
			</div>
		</div>
	);

	const getContent = () => {
		switch (stage) {
			case 'pass':
				return getCover(`Pass the iPad to ${player?.name ?? 'the next player'}`, [
					// The player who just drew reads the first line; the one taking the iPad reads the second
					...(drawnCount > 0 ? [ 'Then close your eyes' ] : []),
					`${player?.name ?? 'Player'}: open your eyes and tap`
				]);
			case 'draw':
				return getDraw();
			case 'look':
				return getLook();
			case 'done':
				return getCover('Pass the iPad back to the Storyteller', SetupLogic.getDrawOrder(props.game).length === 0 ? [ 'Everyone has a character' ] : []);
		}
	};

	const hints: Record<Stage, string> = {
		pass: '',
		draw: 'Tap any token',
		look: 'Your character shows only while you hold',
		done: 'Tap to close'
	};

	const tappable = (stage === 'pass') || (stage === 'done');

	return (
		<div
			role='dialog'
			aria-modal='true'
			aria-label='Draw characters from the bag'
			{...stylex.props(darkTheme, styles.overlay, tappable && styles.tappable)}
			onClick={() => {
				if (stage === 'pass') {
					setStage('draw');
				} else if (stage === 'done') {
					props.onClose();
				}
			}}
		>
			{getContent()}
			<div {...stylex.props(styles.footer)} onClick={e => e.stopPropagation()}>
				<div>
					{
						(stage === 'pass') && playerID && (SetupLogic.getDrawOrder(props.game).length > 1) ?
							<Button type='quiet' icon={SkipForward} label={`${player?.name} Isn't Here`} onClick={() => goTo([ ...skippedIDs.filter(id => id !== playerID), playerID ])} />
							: null
					}
				</div>
				<div {...stylex.props(styles.hint)}>{hints[ stage ]}</div>
				{
					stage === 'done' ?
						<span />
						:
						<button
							type='button'
							{...stylex.props(styles.close)}
							onPointerDown={startClose}
							onPointerUp={cancelClose}
							onPointerLeave={cancelClose}
							onPointerCancel={cancelClose}
							onContextMenu={e => e.preventDefault()}
						>
							Storyteller: hold to close
						</button>
				}
			</div>
		</div>
	);
};
