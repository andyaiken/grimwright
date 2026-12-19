import * as stylex from '@stylexjs/stylex';
import { Check, Hand, Shuffle, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../../controls/button.tsx';
import { CharacterCard } from './character-card.tsx';
import { CharacterLogic } from '../../../../logic/character-logic.ts';
import { DraftLogic } from '../../../../logic/draft-logic.ts';
import type { Game } from '../../../../models/game.ts';
import { GameLogic } from '../../../../logic/game-logic.ts';
import { GrimoireViewLogic } from '../../../../logic/grimoire-view-logic.ts';
import { HandBackCover } from './hand-back-cover.tsx';
import { HoldButton } from '../../../controls/hold-button.tsx';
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
		overflowY: 'auto',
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
	title: {
		fontSize: '40px',
		fontWeight: '600',
		lineHeight: 1.15,
		textAlign: 'center',
		color: '#ffffff'
	},
	row: {
		width: '100%',
		display: 'flex',
		flexWrap: 'wrap',
		justifyContent: 'center',
		alignItems: 'stretch',
		gap: '24px'
	},
	// A card the player can tap; the chosen one is outlined and the others fade
	choice: {
		appearance: 'none',
		margin: 0,
		padding: 0,
		flex: '1 1 0',
		minWidth: '220px',
		maxWidth: '340px',
		display: 'flex',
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
	actions: {
		display: 'flex',
		flexWrap: 'wrap',
		justifyContent: 'center',
		gap: '16px'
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
	}
});

// Sushi Buffet: a player chooses their character from the offer, then hands the iPad back.
// The Storyteller has to press and hold to close the last screen, so the next player never sees this one's pick.
export const DraftOverlay = (props: Props) => {
	const player = GameLogic.findPlayer(props.game, props.playerID);
	const seat = DraftLogic.getSeat(props.game, props.playerID);
	const offer = seat ? DraftLogic.getOpenOffer(seat) : null;
	const mulliganSize = seat ? DraftLogic.getMulliganSize(props.game, seat) : null;
	const [ stage, setStage ] = useState<'before' | 'choose' | 'after'>('before');
	const [ chosenID, setChosenID ] = useState<string | null>(null);
	const monograms = useMemo(() => GrimoireViewLogic.getMonograms(props.game), [ props.game ]);

	// Escape gives the iPad back to the Storyteller without a pick; the offer stays open, to show again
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
		<div {...stylex.props(styles.cover)}>
			<Hand size={72} aria-hidden='true' />
			<div {...stylex.props(styles.coverText)}>{text}</div>
		</div>
	);

	const onConfirm = () => {
		if (chosenID) {
			props.onChange(DraftLogic.pick(props.game, props.playerID, chosenID));
			setStage('after');
		}
	};

	const onMulligan = () => {
		setChosenID(null);
		props.onChange(DraftLogic.mulligan(props.game, props.playerID));
	};

	// With Tor the player drafts blind, so nothing here names the character
	const tor = props.game.draft?.settings.tor ?? false;

	const getChoose = () => {
		const characters = (offer?.characterIDs ?? []).map(id => GameLogic.findCharacter(props.game, id)).filter(c => c !== null);
		return (
			<div {...stylex.props(styles.content)}>
				<div {...stylex.props(styles.title)}>{player?.name}, choose your character</div>
				<div {...stylex.props(styles.row)}>
					{
						characters.map(c => (
							<button
								key={c.id}
								type='button'
								aria-pressed={chosenID === c.id}
								{...stylex.props(styles.choice, chosenID === c.id && styles.chosen, (chosenID !== null) && (chosenID !== c.id) && styles.unchosen)}
								onClick={() => setChosenID(chosenID === c.id ? null : c.id)}
							>
								<CharacterCard character={c} monogram={monograms.get(c.id) ?? CharacterLogic.getMonogram(c.name)} size='offer' abilityStyleOnly={tor} />
							</button>
						))
					}
				</div>
				<div {...stylex.props(styles.actions)}>
					<Button type='primary' icon={Check} label={chosenID ? (tor ? 'Confirm This Character' : `Confirm The ${CharacterLogic.getName(chosenID)}`) : 'Choose A Character'} disabled={!chosenID} onClick={onConfirm} />
					{
						mulliganSize !== null ?
							<Button
								icon={Shuffle}
								label={`Swap These For ${mulliganSize} More ${mulliganSize === 1 ? 'Choice' : 'Choices'}`}
								onClick={onMulligan}
							/>
							: null
					}
				</div>
			</div>
		);
	};

	const hints = {
		before: `${player?.name ?? 'Player'}: tap to see your choices`,
		choose: 'Tap a character, then confirm it',
		after: ''
	};

	const tappable = stage === 'before';

	return (
		<div
			role='dialog'
			aria-modal='true'
			aria-label={`${player?.name ?? 'Player'} chooses a character`}
			{...stylex.props(darkTheme, styles.overlay, tappable && styles.tappable)}
			onClick={() => {
				if (stage === 'before') {
					setStage('choose');
				}
			}}
		>
			{stage === 'before' ? <div {...stylex.props(styles.content)}>{getCover(`Pass the iPad to ${player?.name ?? 'the player'}`)}</div> : null}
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
