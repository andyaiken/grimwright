import * as stylex from '@stylexjs/stylex';
import { AlignmentType } from '../../../../enums/alignment-type.ts';
import type { Character } from '../../../../models/character.ts';
import { CharacterArt } from '../../character-art.tsx';
import { ColourLogic } from '../../../../logic/colour-logic.ts';
import { RoleType } from '../../../../enums/role-type.ts';

interface Props {
	character: Character;
	monogram: string;
	// 'standard' is the full card, with the ability; 'compact' is a tile for showing several characters at once;
	// 'offer' is a tile with the ability, for a player choosing between a few characters
	size: 'standard' | 'compact' | 'offer';
	// Shown as a pill on the card, when the player is told their alignment
	alignment?: AlignmentType | null;
	// Sushi Buffet with Tor: the player drafts blind, so the card shows only the type and how the ability is used
	abilityStyleOnly?: boolean;
}

// Cards are drawn on the reveal overlay, which is always dark
const styles = stylex.create({
	card: {
		boxSizing: 'border-box',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		textAlign: 'center',
		borderWidth: '1px',
		borderStyle: 'solid',
		color: '#ffffff'
	},
	standard: {
		width: '440px',
		maxWidth: '100%',
		padding: '40px 36px 36px',
		borderRadius: '32px'
	},
	// Tiles share a row's width, so three fit side by side even in half the screen
	compact: {
		flex: '1 1 0',
		minWidth: '140px',
		maxWidth: '220px',
		padding: '28px 16px 24px',
		borderRadius: '24px'
	},
	// Three fit side by side on an iPad in landscape, each with room for its ability
	offer: {
		flex: '1 1 0',
		minWidth: '220px',
		maxWidth: '340px',
		padding: '28px 20px 24px',
		borderRadius: '24px'
	},
	disc: {
		display: 'grid',
		placeItems: 'center',
		borderRadius: '50%',
		borderWidth: '3px',
		borderStyle: 'solid',
		fontWeight: '700',
		letterSpacing: '-0.02em',
		color: '#ffffff'
	},
	discStandard: {
		width: '120px',
		height: '120px',
		fontSize: '48px',
		marginBottom: '22px'
	},
	discCompact: {
		width: '84px',
		height: '84px',
		fontSize: '34px',
		marginBottom: '16px'
	},
	role: {
		fontSize: '13px',
		fontWeight: '700',
		letterSpacing: '0.14em',
		textTransform: 'uppercase'
	},
	name: {
		fontWeight: '600',
		lineHeight: 1.1,
		letterSpacing: '-0.01em'
	},
	nameStandard: {
		fontSize: '40px',
		marginTop: '8px'
	},
	nameCompact: {
		fontSize: '24px',
		marginTop: '6px'
	},
	rule: {
		width: '48px',
		height: '2px',
		borderRadius: '1px',
		margin: '24px 0 20px'
	},
	ability: {
		fontSize: '20px',
		lineHeight: 1.45,
		color: 'rgba(255, 255, 255, 0.72)'
	},
	abilityOffer: {
		fontSize: '16px',
		lineHeight: 1.4
	},
	ruleOffer: {
		margin: '16px 0 14px'
	},
	alignment: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: '10px',
		marginTop: '28px',
		padding: '8px 18px 8px 14px',
		borderRadius: '999px',
		fontSize: '20px',
		fontWeight: '700'
	},
	dot: {
		width: '10px',
		height: '10px',
		borderRadius: '50%'
	}
});

// A character as a player sees it: the same card everywhere, in two sizes
export const CharacterCard = (props: Props) => {
	const c = props.character;
	const colour = ColourLogic.roleColour(c.role);
	const standard = props.size === 'standard';
	const offer = props.size === 'offer';
	const blind = !!props.abilityStyleOnly;
	const sizeStyle = { standard: styles.standard, compact: styles.compact, offer: styles.offer }[ props.size ];
	const mix = (percent: number) => `color-mix(in srgb, ${colour} ${percent}%, transparent)`;
	// The alignment's colour is good's or evil's, whatever the character's role
	const teamColour = ColourLogic.roleColour(props.alignment === AlignmentType.Evil ? RoleType.Demon : RoleType.Townsfolk);

	return (
		<div
			{...stylex.props(styles.card, sizeStyle)}
			style={{
				borderColor: mix(28),
				// A glow of the role's colour behind the monogram
				background: `radial-gradient(120% 70% at 50% 0%, ${mix(standard ? 22 : 18)}, transparent 70%), #121216`
			}}
		>
			<div {...stylex.props(styles.disc, standard ? styles.discStandard : styles.discCompact)} style={{ borderColor: colour, backgroundColor: mix(20) }}>
				{blind ? '?' : <CharacterArt character={c} alignment={props.alignment} fallback={props.monogram} />}
			</div>
			<div {...stylex.props(styles.role)} style={{ color: colour }}>{c.role}</div>
			{
				blind ?
					<div {...stylex.props(styles.name, styles.nameCompact)}>{c.abilityStyle ?? 'Unknown'}</div>
					: <div {...stylex.props(styles.name, standard ? styles.nameStandard : styles.nameCompact)}>{c.name}</div>
			}
			{
				!blind && (standard || offer) && c.ability ?
					<>
						<div {...stylex.props(styles.rule, offer && styles.ruleOffer)} style={{ backgroundColor: mix(60) }} />
						<div {...stylex.props(styles.ability, offer && styles.abilityOffer)}>{c.ability}</div>
					</>
					: null
			}
			{
				standard && props.alignment ?
					<div {...stylex.props(styles.alignment)} style={{ color: teamColour, backgroundColor: `color-mix(in srgb, ${teamColour} 16%, transparent)` }}>
						<span {...stylex.props(styles.dot)} style={{ backgroundColor: teamColour }} />
						{props.alignment}
					</div>
					: null
			}
		</div>
	);
};
