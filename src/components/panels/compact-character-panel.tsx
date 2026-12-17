import * as stylex from '@stylexjs/stylex';
import { font, palette, radius, space } from '../../tokens.stylex';
import type { Character } from '../../models/character';
import { CharacterLogic } from '../../logic/character-logic';
import { ColourLogic } from '../../logic/colour-logic';
import { useFeatureFlag } from '../../context/settings-context';

interface Props {
	character: Character | null;
	// How many copies it stands for, eg Village Idiots still to seat; shown when more than one
	copies?: number;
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
		height: '100%',
		gap: space.xs,
		padding: space.md,
		borderRadius: radius.medium,
		position: 'relative',
		overflow: 'hidden',
		// So the watermark can sit behind the text but above the card's own tint
		isolation: 'isolate'
	},
	// The character's artwork, faint and to the right, behind the text
	watermark: {
		position: 'absolute',
		zIndex: -1,
		top: '50%',
		right: '-12px',
		height: '120%',
		maxHeight: '140px',
		aspectRatio: '1',
		transform: 'translateY(-50%)',
		objectFit: 'contain',
		opacity: 0.16,
		pointerEvents: 'none',
		userSelect: 'none'
	},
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
		fontSize: font.lg
	},
	ability: {
		fontSize: font.sm,
		lineHeight: 1.35,
		color: palette.textDimmed
	},
	nameRow: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: space.sm
	},
	copies: {
		flex: '0 0 auto',
		padding: `0 ${space.sm}`,
		borderRadius: radius.pill,
		fontSize: font.sm,
		fontWeight: '700',
		lineHeight: 1.6,
		fontVariantNumeric: 'tabular-nums'
	}
});

export const CompactCharacterPanel = (props: Props) => {
	const artwork = useFeatureFlag('artwork');
	const c = props.character;
	if (!c) {
		return null;
	}

	const colour = ColourLogic.roleColour(c.role);
	const tint = {
		backgroundColor: ColourLogic.tint(colour, 8),
		borderColor: ColourLogic.tint(colour, 40)
	};

	const image = artwork ? CharacterLogic.getImage(c) : null;

	const role = (
		<div {...stylex.props(styles.role)}>
			<span {...stylex.props(styles.dot)} style={{ backgroundColor: colour }} />
			{c.role}
		</div>
	);

	return (
		<div {...stylex.props(styles.card)} style={tint}>
			{image ? <img src={image} alt='' draggable={false} {...stylex.props(styles.watermark)} /> : null}
			{role}
			<div {...stylex.props(styles.nameRow)}>
				<div {...stylex.props(styles.name)}>{c.name}</div>
				{
					(props.copies ?? 1) > 1 ?
						<span {...stylex.props(styles.copies)} style={{ backgroundColor: colour, color: ColourLogic.onRoleColour(c.role) }} aria-label={`${props.copies} copies`}>×{props.copies}</span>
						: null
				}
			</div>
			<div {...stylex.props(styles.ability)}>{c.ability}</div>
		</div>
	);
};
