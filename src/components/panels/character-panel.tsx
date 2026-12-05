import * as stylex from '@stylexjs/stylex';
import { font, palette, radius, space } from '../../tokens.stylex';
import type { Character } from '../../models/character';
import { ColourLogic } from '../../logic/colour-logic';
import { ModifierPanel } from './modifier/modifier-panel';
import { ShowPlayerPanel } from './reveal/show-player-panel';
import { Spacer } from '../controls/spacer';
import { Text } from '../controls/text';

interface Props {
	character: Character | null;
	// Whether to list how the character wakes; a player's panel shows what they were actually told instead
	wakes?: boolean;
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
	heading: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.xs
	}
});

export const CharacterPanel = (props: Props) => {
	const c = props.character;
	const wakes = props.wakes ?? true;
	if (!c) {
		return null;
	}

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
			<div {...stylex.props(styles.heading)}>
				{role}
				<div {...stylex.props(styles.name)}>{c.name}</div>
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
				c.modifiers.length > 0 ?
					<Spacer>
						<Text type='label'>Setup</Text>
						{c.modifiers.map(m => <ModifierPanel key={m.id} modifier={m} />)}
					</Spacer>
					: null
			}
		</div>
	);
};
