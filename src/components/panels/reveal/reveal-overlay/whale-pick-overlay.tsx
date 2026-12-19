import * as stylex from '@stylexjs/stylex';
import { Check, Hand, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../../controls/button.tsx';
import { CharacterCard } from './character-card.tsx';
import { CharacterLogic } from '../../../../logic/character-logic.ts';
import { ColourLogic } from '../../../../logic/colour-logic.ts';
import type { Game } from '../../../../models/game.ts';
import { GameLogic } from '../../../../logic/game-logic.ts';
import { GrimoireViewLogic } from '../../../../logic/grimoire-view-logic.ts';
import { HandBackCover } from './hand-back-cover.tsx';
import { HoldButton } from '../../../controls/hold-button.tsx';
import { RoleType } from '../../../../enums/role-type.ts';
import { SetupLogic } from '../../../../logic/setup-logic.ts';
import { darkTheme } from '../../../../themes.ts';
import { palette } from '../../../../tokens.stylex.ts';

interface Props {
	game: Game;
	playerID: string;
	onChange: (game: Game) => void;
	onClose: () => void;
}

const styles = stylex.create({
	// Always dark, like the reveal overlay, so it never flashes a bright screen across a dark room
	overlay: {
		position: 'fixed',
		inset: 0,
		zIndex: 100,
		backgroundColor: '#000000',
		color: palette.text,
		display: 'flex',
		flexDirection: 'column',
		padding: '40px',
		userSelect: 'none'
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
		gap: '36px'
	},
	cover: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: '28px',
		color: '#ffffff',
		textAlign: 'center'
	},
	coverText: {
		fontSize: '52px',
		fontWeight: '700',
		lineHeight: 1.15
	},
	// The choose stage fills the screen: a title, a row of cards that scrolls sideways, and the confirm button below it
	choose: {
		flex: '1 1 auto',
		minHeight: 0,
		width: '100%',
		display: 'flex',
		flexDirection: 'column',
		justifyContent: 'center',
		gap: '32px'
	},
	title: {
		flexShrink: 0,
		fontSize: '36px',
		fontWeight: '600',
		lineHeight: 1.15,
		textAlign: 'center',
		color: '#ffffff'
	},
	// Runs edge to edge, past the overlay's padding, so the cards scroll off the sides of the screen
	list: {
		flex: '0 1 auto',
		minHeight: 0,
		margin: '0 -40px',
		padding: '10px 20px',
		scrollPadding: '0 20px',
		overflowX: 'auto',
		overflowY: 'hidden',
		overscrollBehavior: 'contain',
		scrollSnapType: 'x proximity',
		WebkitOverflowScrolling: 'touch',
		display: 'flex',
		alignItems: 'stretch',
		gap: '20px'
	},
	// A card the player can tap; the chosen one is outlined and the others fade
	option: {
		appearance: 'none',
		margin: 0,
		padding: 0,
		flex: '0 0 280px',
		display: 'flex',
		scrollSnapAlign: 'start',
		borderWidth: 0,
		// The card inside has its own rounded edge, so the highlight is an outline just outside it, following the same curve
		borderRadius: '24px',
		outlineWidth: '3px',
		outlineStyle: 'solid',
		outlineColor: 'transparent',
		outlineOffset: '3px',
		backgroundColor: 'transparent',
		cursor: 'pointer',
		font: 'inherit',
		color: 'inherit',
		transition: {
			'default': 'opacity 150ms ease, outline-color 150ms ease',
			'@media (prefers-reduced-motion: reduce)': 'none'
		}
	},
	chosen: {
		outlineColor: '#ffffff'
	},
	unchosen: {
		opacity: 0.45
	},
	// Says how many cards there are, as only the first few fit on the screen
	count: {
		flexShrink: 0,
		marginTop: '-20px',
		textAlign: 'center',
		fontSize: '18px',
		color: palette.textDimmed
	},
	actions: {
		flexShrink: 0,
		display: 'flex',
		justifyContent: 'center'
	},
	footer: {
		flexShrink: 0,
		display: 'grid',
		gridTemplateColumns: '1fr auto 1fr',
		alignItems: 'end',
		gap: '24px',
		paddingTop: '24px',
		minHeight: '56px'
	},
	// Small and dim, in the corner: it's for the Storyteller, not the player holding the iPad
	close: {
		justifySelf: 'end',
		display: 'flex',
		alignItems: 'center',
		gap: '12px',
		fontSize: '13px',
		color: palette.textDimmed
	},
	hint: {
		textAlign: 'center',
		fontSize: '15px',
		color: palette.textDimmed
	}
});

type Stage = 'before' | 'choose' | 'after';

// Whale Buffet: the player is told the type their seat was dealt and picks any character of it from a row of cards, then hands the iPad back.
// The Storyteller has to press and hold to close the last screen, so the next player never sees this one's pick.
export const WhalePickOverlay = (props: Props) => {
	const player = GameLogic.findPlayer(props.game, props.playerID);
	const role = player?.dealtRole ?? null;
	const [ stage, setStage ] = useState<Stage>('before');
	// A player asked to reconsider has no pick, so this only starts filled when the Storyteller reopens a seat that has one
	const [ chosenID, setChosenID ] = useState<string | null>(player?.character?.id ?? null);
	const monograms = useMemo(() => GrimoireViewLogic.getMonograms(props.game), [ props.game ]);
	const options = useMemo(
		() => [ ...(player ? SetupLogic.getPickOptions(props.game, player) : []) ].sort((a, b) => a.name.localeCompare(b.name)),
		[ props.game, player ]
	);

	// Escape gives the iPad back to the Storyteller without a pick
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				props.onClose();
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [ props ]);

	const getCover = (text: string) => (
		<div {...stylex.props(styles.content)}>
			<div {...stylex.props(styles.cover)}>
				<Hand size={72} aria-hidden='true' />
				<div {...stylex.props(styles.coverText)}>{text}</div>
			</div>
		</div>
	);

	const onConfirm = () => {
		if (chosenID) {
			props.onChange(SetupLogic.pickCharacter(props.game, props.playerID, chosenID));
			setStage('after');
		}
	};

	const getChoose = () => (
		<div {...stylex.props(styles.choose)}>
			<div {...stylex.props(styles.title)}>You are {role === RoleType.Outsider ? 'an' : 'a'} <span style={{ color: role ? ColourLogic.roleColour(role) : undefined }}>{role ?? 'character'}</span></div>
			{options.length > 4 ? <div {...stylex.props(styles.count)}>{options.length} to choose from: swipe sideways to see them all</div> : null}
			<div role='listbox' aria-label='Characters' aria-orientation='horizontal' {...stylex.props(styles.list)}>
				{
					options.map(c => {
						const selected = chosenID === c.id;
						return (
							<button
								key={c.id}
								type='button'
								role='option'
								aria-selected={selected}
								{...stylex.props(styles.option, selected && styles.chosen, (chosenID !== null) && !selected && styles.unchosen)}
								onClick={() => setChosenID(selected ? null : c.id)}
							>
								<CharacterCard character={c} monogram={monograms.get(c.id) ?? CharacterLogic.getMonogram(c.name)} size='offer' />
							</button>
						);
					})
				}
			</div>
			<div {...stylex.props(styles.actions)}>
				<Button type='primary' icon={Check} label={chosenID ? `Confirm The ${CharacterLogic.getName(chosenID)}` : 'Choose A Character'} disabled={!chosenID} onClick={onConfirm} />
			</div>
		</div>
	);

	const hints: Record<Stage, string> = {
		before: `${player?.name ?? 'Player'}: tap to see your choices`,
		choose: 'Tap a character, then confirm it',
		after: ''
	};

	const tappable = stage === 'before';

	return (
		<div
			role='dialog'
			aria-modal='true'
			aria-label={`${player?.name ?? 'Player'} picks a character`}
			{...stylex.props(darkTheme, styles.overlay, tappable && styles.tappable)}
			onClick={() => {
				if (stage === 'before') {
					setStage('choose');
				}
			}}
		>
			{stage === 'before' ? getCover(`Pass the iPad to ${player?.name ?? 'the player'}`) : null}
			{stage === 'choose' ? getChoose() : null}
			{stage === 'after' ? <HandBackCover onClose={props.onClose} /> : null}
			<div {...stylex.props(styles.footer)} onClick={e => e.stopPropagation()}>
				<span />
				<div {...stylex.props(styles.hint)}>{hints[ stage ]}</div>
				{
					// Until the pick is in, the Storyteller can take the iPad back with a press and hold
					stage === 'after' ?
						<span />
						:
						<div {...stylex.props(styles.close)}>
							<span>Storyteller: hold to close</span>
							<HoldButton icon={X} label='Hold To Close' size='small' onHold={props.onClose} />
						</div>
				}
			</div>
		</div>
	);
};
