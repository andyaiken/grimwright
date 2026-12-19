import * as stylex from '@stylexjs/stylex';
import { font, palette, radius, space } from '../../tokens.stylex';
import type { AlignmentType } from '../../enums/alignment-type';
import type { Character } from '../../models/character';
import { CharacterArt } from './character-art';
import { CharacterLogic } from '../../logic/character-logic';
import { ColourLogic } from '../../logic/colour-logic';
import { ModifierPanel } from './modifier/modifier-panel';
import { ModifierType } from '../../enums/modifier-type';
import type { ReactNode } from 'react';
import { ShowPlayerPanel } from './reveal/show-player-panel';
import { Spacer } from '../controls/spacer';
import { Text } from '../controls/text';
import { useFeatureFlag } from '../../context/settings-context';

interface Props {
	character: Character | null;
	// Whether to list how the character wakes; a player's panel shows what they were actually told instead
	wakes?: boolean;
	// Which side's artwork to show, if not the character's own, eg a player's Townsfolk turned evil
	alignment?: AlignmentType | null;
	// A control that acts on this card, eg removing it, shown in the card's top corner
	action?: ReactNode;
}

// A card tinted with the role's colour: enough to tell roles apart at a glance, without a wall of colour
const styles = stylex.create({
	card: {
		boxSizing: 'border-box',
		display: 'flex',
		flexDirection: 'column',
		borderWidth: '1px',
		borderStyle: 'solid',
		color: palette.text,
		width: '100%',
		gap: space.lg,
		padding: space.xl,
		borderRadius: radius.large
	},
	// Tiles fill the space they're given, and are as tall as they need to be, so no ability is cut off
	role: {
		display: 'flex',
		alignItems: 'center',
		gap: space.sm,
		fontSize: font.xs,
		fontWeight: '700',
		letterSpacing: '0.08em',
		textTransform: 'uppercase',
		color: palette.textDimmed
	},
	dot: {
		flex: '0 0 auto',
		width: '8px',
		height: '8px',
		borderRadius: '50%'
	},
	name: {
		fontWeight: '600',
		lineHeight: 1.2,
		overflowWrap: 'anywhere',
		fontSize: font.xxl,
		marginTop: space.xxs
	},
	ability: {
		fontSize: font.base,
		lineHeight: 1.45
	},
	header: {
		display: 'flex',
		alignItems: 'center',
		gap: space.md
	},
	heading: {
		flex: '1 1 auto',
		minWidth: 0,
		display: 'flex',
		flexDirection: 'column',
		gap: space.xs
	},
	art: {
		flex: '0 0 auto',
		width: '72px',
		height: '72px'
	},
	action: {
		flex: '0 0 auto',
		alignSelf: 'flex-start',
		marginTop: `calc(-1 * ${space.md})`,
		marginRight: `calc(-1 * ${space.md})`
	}
});

export const CharacterPanel = (props: Props) => {
	const artwork = useFeatureFlag('artwork');
	const c = props.character;
	const wakes = props.wakes ?? true;
	if (!c) {
		return null;
	}

	const reminders = c.modifiers.filter(m => m.type === ModifierType.PlayerModifier);
	const setup = c.modifiers.filter(m => m.type !== ModifierType.PlayerModifier);

	const colour = ColourLogic.roleColour(c.role);
	const tint = {
		backgroundColor: ColourLogic.tint(colour, 8),
		borderColor: ColourLogic.tint(colour, 40)
	};

	const role = (
		<div {...stylex.props(styles.role)}>
			<span {...stylex.props(styles.dot)} style={{ backgroundColor: colour }} />
			{c.abilityStyle ? `${c.role} · ${c.abilityStyle}` : c.role}
		</div>
	);

	return (
		<div {...stylex.props(styles.card)} style={tint}>
			<div {...stylex.props(styles.header)}>
				<div {...stylex.props(styles.heading)}>
					{role}
					<div {...stylex.props(styles.name)}>{c.name}</div>
				</div>
				{
					// The artwork, when the 'artwork' feature flag is on and the character has some
					artwork && CharacterLogic.getImage(c, props.alignment) ?
						<div aria-hidden='true' {...stylex.props(styles.art)}><CharacterArt character={c} alignment={props.alignment} fallback={null} /></div>
						: null
				}
				{props.action ? <div {...stylex.props(styles.action)}>{props.action}</div> : null}
			</div>
			<div {...stylex.props(styles.ability)}>{c.ability}</div>
			{
				wakes && (c.wakesFirstNight.length > 0) ?
					<Spacer>
						<Text type='label'>First night</Text>
						{c.wakesFirstNight.map(w => <ShowPlayerPanel key={w.id} showPlayer={w} />)}
					</Spacer>
					: null
			}
			{
				wakes && (c.wakesOtherNights.length > 0) ?
					<Spacer>
						<Text type='label'>Other nights</Text>
						{c.wakesOtherNights.map(w => <ShowPlayerPanel key={w.id} showPlayer={w} />)}
					</Spacer>
					: null
			}
			{
				// Reminders are the tokens the character puts in the grimoire; its other modifiers change setup
				reminders.length > 0 ?
					<Spacer>
						<Text type='label'>Reminders</Text>
						{reminders.map(m => <ModifierPanel key={m.id} modifier={m} />)}
					</Spacer>
					: null
			}
			{
				setup.length > 0 ?
					<Spacer>
						<Text type='label'>Setup</Text>
						{setup.map(m => <ModifierPanel key={m.id} modifier={m} />)}
					</Spacer>
					: null
			}
		</div>
	);
};
