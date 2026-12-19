import * as stylex from '@stylexjs/stylex';
import { Check, X } from 'lucide-react';
import type { Reveal, RevealItem } from '../../../../models/reveal.ts';
import { blackTheme, darkTheme } from '../../../../themes.ts';
import { useMemo, useState } from 'react';
import { AlignmentType } from '../../../../enums/alignment-type.ts';
import { Button } from '../../../controls/button.tsx';
import type { Character } from '../../../../models/character.ts';
import { CharacterCard } from './character-card.tsx';
import { CharacterLogic } from '../../../../logic/character-logic.ts';
import { ColourLogic } from '../../../../logic/colour-logic.ts';
import type { Game } from '../../../../models/game.ts';
import { GameLogic } from '../../../../logic/game-logic.ts';
import { GrimoirePanel } from '../../game/grimoire/grimoire-panel.tsx';
import { GrimoireViewLogic } from '../../../../logic/grimoire-view-logic.ts';
import { HandBackCover } from './hand-back-cover.tsx';
import { HoldButton } from '../../../controls/hold-button.tsx';
import { NightLogic } from '../../../../logic/night-logic.ts';
import { RevealLogic } from '../../../../logic/reveal-logic.ts';
import { RevealMap } from './reveal-map.tsx';
import type { RoleType } from '../../../../enums/role-type.ts';
import { ScriptLogic } from '../../../../logic/script-logic.ts';
import { Utility } from '../../../../utils/utility.ts';
import { palette } from '../../../../tokens.stylex.ts';

interface Props {
	game: Game;
	reveal: Reveal;
	onClose: () => void;
}

const styles = stylex.create({
	// Always dark, so it never flashes a bright screen across a dark room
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
	content: {
		margin: 'auto',
		width: '100%',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: '40px'
	},
	// Side by side in equal columns, so the screen doesn't scroll (a stage shows at most two things)
	items: {
		width: '100%',
		display: 'flex',
		flexDirection: 'row',
		justifyContent: 'center',
		alignItems: 'flex-start',
		gap: '56px'
	},
	item: {
		flex: '1 1 0',
		minWidth: 0,
		maxWidth: '640px',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: '24px'
	},
	// Room for a character card with their alignment beside it
	itemWide: {
		maxWidth: '960px'
	},
	// A character card and their alignment, side by side
	beside: {
		// Full width, so the card and the alignment get their full size rather than shrinking to fit the content
		width: '100%',
		display: 'flex',
		flexDirection: 'row',
		// The alignment is as tall as the card, so the two read as a pair
		alignItems: 'stretch',
		justifyContent: 'center',
		gap: '40px'
	},
	title: {
		fontSize: '40px',
		fontWeight: '600',
		lineHeight: 1.15,
		textAlign: 'center',
		color: '#ffffff'
	},
	row: {
		display: 'flex',
		flexWrap: 'wrap',
		justifyContent: 'center',
		// Tiles in a row are all as tall as the tallest, so they line up
		alignItems: 'stretch',
		maxWidth: '100%',
		gap: '24px'
	},
	// Beside a character card, the team field is the card's size and shape (its width and corners match the standard card's), so the two read as a pair
	teamBeside: {
		boxSizing: 'border-box',
		flex: '0 1 440px',
		minWidth: 0,
		borderRadius: '32px',
		padding: '48px 56px',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center'
	},
	// Team: a full field in the team's colour
	team: {
		minWidth: 'min(420px, 100%)',
		padding: '48px 64px',
		borderRadius: '28px',
		fontSize: '72px',
		fontWeight: '700',
		textAlign: 'center'
	},
	good: {
		backgroundColor: palette.roleTownsfolk,
		color: palette.onRoleTownsfolk
	},
	evil: {
		backgroundColor: palette.roleDemon,
		color: palette.onRoleDemon
	},
	role: {
		minWidth: 'min(420px, 100%)',
		padding: '40px 64px',
		borderRadius: '28px',
		fontSize: '64px',
		fontWeight: '700',
		textAlign: 'center'
	},
	// A number or yes / no: one huge figure
	huge: {
		fontSize: '220px',
		fontWeight: '700',
		lineHeight: 1,
		color: '#ffffff',
		fontVariantNumeric: 'tabular-nums'
	},
	names: {
		fontSize: '30px',
		fontWeight: '600',
		textAlign: 'center',
		color: '#ffffff'
	},
	grimoire: {
		width: 'min(100%, 76vh)',
		aspectRatio: '1',
		borderRadius: '20px',
		overflow: 'hidden',
		pointerEvents: 'none'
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
	// Small and dim, in the corner: it's for the Storyteller, not the player looking at the screen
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
	// A character or yes / no the player can tap; the chosen one is outlined and the others fade
	option: {
		appearance: 'none',
		margin: 0,
		padding: 0,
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
	characterOption: {
		flex: '1 1 0',
		minWidth: '140px',
		maxWidth: '220px'
	},
	yesNoOption: {
		borderRadius: '28px',
		minWidth: '220px',
		justifyContent: 'center',
		padding: '24px 40px',
		backgroundColor: palette.controlFace,
		fontSize: '96px',
		fontWeight: '700',
		color: '#ffffff'
	},
	chosen: {
		outlineColor: '#ffffff'
	},
	unchosen: {
		opacity: 0.45
	},
	actions: {
		display: 'flex',
		justifyContent: 'center',
		gap: '16px'
	}
});

// What a player is shown: big type for across a table, with nothing of the Storyteller's on screen
export const RevealOverlay = (props: Props) => {
	const reveal = props.reveal;
	// Once a player confirms an answer, a cover asks them to hand the iPad back, so the Storyteller doesn't see the grimoire flash up
	const [ stage, setStage ] = useState<'reveal' | 'after'>('reveal');

	// The question the player answers here, if they're asked one; their answer so far starts from any already recorded
	const question = reveal.onAnswer ? (reveal.items.find(NightLogic.isQuestion) ?? null) : null;
	const [ answer, setAnswer ] = useState<RevealItem | null>(question);
	const asking = (stage === 'reveal') && !!question && !!answer;

	const onConfirm = () => {
		if (answer && NightLogic.isAnswerValid(answer)) {
			reveal.onAnswer?.(answer);
			setStage('after');
		}
	};

	// Picks or unpicks one of the choices: a choice of one swaps to the new pick, and a full choice takes no more
	const toggle = (ids: string[], id: string, max: number) => {
		if (ids.includes(id)) {
			return ids.filter(x => x !== id);
		}
		if (max === 1) {
			return [ id ];
		}
		return ids.length < max ? Utility.toggle(ids, id) : ids;
	};

	const askingHints: Record<string, string> = {
		choose_players: 'Tap a seat, then confirm',
		choose_characters: 'Tap a character, then confirm',
		choose_yes_no: 'Tap yes or no, then confirm'
	};
	const hints = {
		reveal: asking ? (askingHints[ answer.content.type ] ?? 'Answer, then confirm') : '',
		after: ''
	};

	const monograms = useMemo(() => GrimoireViewLogic.getMonograms(props.game), [ props.game ]);

	const getCharacter = (character: Character, size: 'standard' | 'compact', alignment: AlignmentType | null = null) => (
		<CharacterCard
			key={character.id}
			character={character}
			monogram={monograms.get(character.id) ?? CharacterLogic.getMonogram(character.name)}
			size={size}
			alignment={alignment}
		/>
	);

	const findCharacter = (id: string) => GameLogic.findCharacter(props.game, id);

	// A 'you are' with both a character and an alignment shows them side by side, so it needs more room
	const isCharacterWithAlignment = (item: RevealItem) => (item.content.type === 'you_are') && !!item.content.characterID && !!item.content.alignment;

	const getTeam = (alignment: AlignmentType, beside = false) => (
		<div {...stylex.props(styles.team, alignment === AlignmentType.Good ? styles.good : styles.evil, beside && styles.teamBeside)}>{alignment}</div>
	);

	const getRole = (role: RoleType) => (
		<div {...stylex.props(styles.role)} style={{ backgroundColor: ColourLogic.roleColour(role), color: '#0b0b0d' }}>{role}</div>
	);

	// The player's answer to the question, made by tapping
	const getAnswer = (item: RevealItem) => {
		const content = item.content;
		const set = (updated: RevealItem[ 'content' ]) => setAnswer({ ...item, content: updated });
		switch (content.type) {
			case 'choose_players': {
				const pickableIDs = RevealLogic.getChoosablePlayers(props.game, content.restrictions, reveal.playerID ?? null).map(p => p.id);
				const names = GameLogic.getPlayers(props.game, content.playerIDs).map(p => p.name).join(', ');
				return (
					<>
						<RevealMap
							game={props.game}
							litIDs={content.playerIDs}
							viewerID={reveal.playerID ?? null}
							pickableIDs={pickableIDs}
							onPick={id => set({ ...content, playerIDs: toggle(content.playerIDs, id, content.max) })}
						/>
						<div {...stylex.props(styles.names)}>{names || '\u00a0'}</div>
					</>
				);
			}
			case 'choose_characters': {
				// Every character of the right type on the script, even when only some can be chosen (eg those not in play),
				// so the list doesn't give away what's in play; the Storyteller deals with a choice that can't be made
				const options = GameLogic.filterCharacters(props.game, ScriptLogic.getCharacters(props.game.script), { types: content.types, inPlay: null });
				return (
					<div role='listbox' aria-label='Characters' aria-multiselectable={content.max > 1} {...stylex.props(styles.row)}>
						{
							options.map(c => {
								const selected = content.characterIDs.includes(c.id);
								return (
									<button
										key={c.id}
										type='button'
										role='option'
										aria-selected={selected}
										{...stylex.props(styles.option, styles.characterOption, selected && styles.chosen, (content.characterIDs.length > 0) && !selected && styles.unchosen)}
										onClick={() => set({ ...content, characterIDs: toggle(content.characterIDs, c.id, content.max) })}
									>
										<CharacterCard character={c} monogram={monograms.get(c.id) ?? CharacterLogic.getMonogram(c.name)} size='compact' />
									</button>
								);
							})
						}
					</div>
				);
			}
			case 'choose_yes_no':
				return (
					<div role='radiogroup' aria-label='Yes or no' {...stylex.props(styles.row)}>
						{
							[ true, false ].map(value => {
								const selected = content.value === value;
								return (
									<button
										key={`${value}`}
										type='button'
										role='radio'
										aria-checked={selected}
										{...stylex.props(styles.option, styles.yesNoOption, selected && styles.chosen, (content.value !== null) && !selected && styles.unchosen)}
										onClick={() => set({ ...content, value: value })}
									>
										{value ? 'Yes' : 'No'}
									</button>
								);
							})
						}
					</div>
				);
			default:
				return null;
		}
	};

	const getConfirm = (item: RevealItem) => {
		const valid = NightLogic.isAnswerValid(item);
		const label = !valid ? 'Confirm' : (NightLogic.hasAnswer(item) ? 'Confirm' : 'Choose Nobody');
		return (
			<div {...stylex.props(styles.actions)}>
				<Button type='primary' icon={Check} label={label} disabled={!valid} onClick={onConfirm} />
			</div>
		);
	};

	const getContent = (item: RevealItem) => {
		const content = item.content;
		switch (content.type) {
			case 'none':
			case 'choose_players':
			case 'choose_characters':
			case 'choose_yes_no':
				return null;
			case 'you_are': {
				const character = content.characterID ? findCharacter(content.characterID) : null;
				// Their character's card, with their alignment as a field of its own beside it
				if (character && content.alignment) {
					return (
						<div {...stylex.props(styles.beside)}>
							{getCharacter(character, 'standard', content.alignment)}
							{getTeam(content.alignment, true)}
						</div>
					);
				}
				return character ?
					getCharacter(character, 'standard')
					:
					(content.alignment ? getTeam(content.alignment) : null);
			}
			case 'characters': {
				// One character gets the full card; several are shown as a row of tiles
				const characters = content.characterIDs.map(findCharacter).filter(c => c !== null);
				return (
					<div {...stylex.props(styles.row)}>
						{characters.map(c => getCharacter(c, characters.length === 1 ? 'standard' : 'compact'))}
					</div>
				);
			}
			case 'players': {
				const players = GameLogic.getPlayers(props.game, content.playerIDs);
				return (
					<>
						<RevealMap game={props.game} litIDs={content.playerIDs} viewerID={reveal.playerID ?? null} />
						<div {...stylex.props(styles.names)}>{players.map(p => p.name).join(', ')}</div>
					</>
				);
			}
			case 'role':
				return getRole(content.role);
			case 'alignment':
				return getTeam(content.alignment);
			case 'number':
				return <div {...stylex.props(styles.huge)}>{content.value}</div>;
			case 'yes_no':
				return <div {...stylex.props(styles.huge)}>{content.value ? 'Yes' : 'No'}</div>;
			case 'grimoire':
				return (
					<div {...stylex.props(blackTheme, styles.grimoire)}>
						<GrimoirePanel
							game={props.game}
							selectedPlayerID={null}
							setupSelection={null}
							onSetupSelectionChange={() => null}
							onChange={() => null}
							onPlayerSelected={() => null}
							viewerID={reveal.playerID ?? null}
						/>
					</div>
				);
		}
	};

	return (
		<div
			role='dialog'
			aria-modal='true'
			aria-label='Shown to player'
			{...stylex.props(darkTheme, styles.overlay)}
		>
			{stage === 'after' ? <HandBackCover onClose={props.onClose} /> : null}
			{
				stage === 'reveal' ?
					<div {...stylex.props(styles.content)}>
						<div {...stylex.props(styles.items)}>
							{
								reveal.items.map(item => (
									<div key={item.id} {...stylex.props(styles.item, isCharacterWithAlignment(item) && styles.itemWide)}>
										{item.text ? <div {...stylex.props(styles.title)}>{item.text}</div> : null}
										{asking && (item.id === answer.id) ? getAnswer(answer) : getContent(item)}
									</div>
								))
							}
						</div>
						{asking ? getConfirm(answer) : null}
					</div>
					: null
			}
			<div {...stylex.props(styles.footer)}>
				<span />
				<div {...stylex.props(styles.hint)}>{hints[ stage ]}</div>
				{
					// Nothing a player taps closes a reveal: only the Storyteller's press and hold, so the grimoire can't come up by accident
					stage === 'reveal' ?
						<div {...stylex.props(styles.close)}>
							<span>Storyteller: hold to close</span>
							<HoldButton icon={X} label='Hold To Close' size='small' onHold={props.onClose} />
						</div>
						: <span />
				}
			</div>
		</div>
	);
};
