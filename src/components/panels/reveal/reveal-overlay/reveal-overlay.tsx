import * as stylex from '@stylexjs/stylex';
import type { Reveal, RevealItem } from '../../../../models/reveal.ts';
import { useMemo, useState } from 'react';
import { AlignmentType } from '../../../../enums/alignment-type.ts';
import type { Character } from '../../../../models/character.ts';
import { CharacterCard } from './character-card.tsx';
import { CharacterLogic } from '../../../../logic/character-logic.ts';
import { ColourLogic } from '../../../../logic/colour-logic.ts';
import type { Game } from '../../../../models/game.ts';
import { GameLogic } from '../../../../logic/game-logic.ts';
import { GrimoirePanel } from '../../game/grimoire/grimoire-panel.tsx';
import { GrimoireViewLogic } from '../../../../logic/grimoire-view-logic.ts';
import { Hand } from 'lucide-react';
import { RevealMap } from './reveal-map.tsx';
import type { RoleType } from '../../../../enums/role-type.ts';
import { darkTheme } from '../../../../themes.ts';
import { palette } from '../../../../tokens.stylex.ts';
import { useSettings } from '../../../../context/settings-context.ts';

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
		cursor: 'pointer',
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
	hint: {
		flexShrink: 0,
		paddingTop: '24px',
		textAlign: 'center',
		fontSize: '15px',
		color: palette.textDimmed
	},
	// The hand-over cover, before and after the reveal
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

// What a player is shown: big type for across a table, with nothing of the Storyteller's on screen
export const RevealOverlay = (props: Props) => {
	const { settings } = useSettings();
	const viewer = props.reveal.playerID ? GameLogic.findPlayer(props.game, props.reveal.playerID) : null;
	// With the hand-over screen on: a cover naming who to hand it to, then the reveal, then a cover to hand it back
	const [ stage, setStage ] = useState<'before' | 'reveal' | 'after'>(settings.handOver && viewer ? 'before' : 'reveal');
	const handOver = settings.handOver && !!viewer;

	const onTap = () => {
		if (stage === 'before') {
			setStage('reveal');
		} else if ((stage === 'reveal') && handOver) {
			setStage('after');
		} else {
			props.onClose();
		}
	};

	const getCover = (text: string) => (
		<div {...stylex.props(styles.cover)}>
			<Hand size={72} aria-hidden='true' />
			<div {...stylex.props(styles.coverText)}>{text}</div>
		</div>
	);

	const hints = {
		before: 'Tap when they have it',
		reveal: handOver ? 'Tap when you\'re done' : 'Tap anywhere to close',
		after: 'Tap to close'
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

	const getTeam = (alignment: AlignmentType) => (
		<div {...stylex.props(styles.team, alignment === AlignmentType.Good ? styles.good : styles.evil)}>{alignment}</div>
	);

	const getRole = (role: RoleType) => (
		<div {...stylex.props(styles.role)} style={{ backgroundColor: ColourLogic.roleColour(role), color: '#0b0b0d' }}>{role}</div>
	);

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
				// Their alignment goes on their card; without a character, it's shown on its own
				return character ?
					getCharacter(character, 'standard', content.alignment)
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
						<RevealMap game={props.game} litIDs={content.playerIDs} viewerID={props.reveal.playerID ?? null} />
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
					<div {...stylex.props(styles.grimoire)}>
						<GrimoirePanel
							game={props.game}
							selectedPlayerID={null}
							setupSelection={null}
							onSetupSelectionChange={() => null}
							onChange={() => null}
							onPlayerSelected={() => null}
							viewerID={props.reveal.playerID ?? null}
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
			onClick={onTap}
		>
			{stage === 'before' ? <div {...stylex.props(styles.content)}>{getCover(`Hand the iPad to ${viewer?.name}`)}</div> : null}
			{stage === 'after' ? <div {...stylex.props(styles.content)}>{getCover('Hand the iPad back to the Storyteller')}</div> : null}
			{
				stage === 'reveal' ?
					<div {...stylex.props(styles.content)}>
						<div {...stylex.props(styles.items)}>
							{
								props.reveal.items.map(item => (
									<div key={item.id} {...stylex.props(styles.item)}>
										{item.text ? <div {...stylex.props(styles.title)}>{item.text}</div> : null}
										{getContent(item)}
									</div>
								))
							}
						</div>
					</div>
					: null
			}
			<div {...stylex.props(styles.hint)}>{hints[ stage ]}</div>
		</div>
	);
};
