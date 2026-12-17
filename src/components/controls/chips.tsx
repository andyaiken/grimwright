import * as stylex from '@stylexjs/stylex';
import { type CSSProperties, useState } from 'react';
import { font, palette, radius, size, space } from '../../tokens.stylex';
import type { AlignmentType } from '../../enums/alignment-type';
import type { Character } from '../../models/character';
import { CharacterLogic } from '../../logic/character-logic';
import { Check } from 'lucide-react';
import { ColourLogic } from '../../logic/colour-logic';
import type { RoleType } from '../../enums/role-type';
import { useFeatureFlag } from '../../context/settings-context';

// role tints the chip in that role's colour, eg for a character or the player who has it;
// character (with alignment, for a player's) shows that character's artwork in place of the tick, when the 'artwork' feature flag is on
export interface ChipOption {
	id: string;
	label: string;
	secondary?: string | null;
	role?: RoleType | null;
	character?: Character | null;
	alignment?: AlignmentType | null;
}

interface Props {
	options: ChipOption[];
	selectedIDs: string[];
	onToggle: (id: string) => void;
}

const styles = stylex.create({
	chips: {
		display: 'flex',
		flexDirection: 'row',
		flexWrap: 'wrap',
		gap: space.xs
	},
	chip: {
		appearance: 'none',
		margin: 0,
		minHeight: size.compact,
		maxWidth: '100%',
		// Room for the tick is always kept, so toggling a chip never changes its width and re-wraps the set
		padding: `${space.xxs} ${space.lg} ${space.xxs} ${space.sm}`,
		display: 'inline-flex',
		alignItems: 'center',
		gap: space.xs,
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: palette.controlBorder,
		borderRadius: radius.pill,
		backgroundColor: {
			'default': palette.controlFace,
			':hover': { 'default': null, '@media (hover: hover)': palette.controlFaceHighlight },
			':active': palette.controlFaceHighlight
		},
		color: palette.text,
		fontFamily: 'inherit',
		fontSize: font.md,
		cursor: 'pointer',
		outline: {
			'default': 'none',
			':focus-visible': `2px solid ${palette.controlBorderHighlight}`
		},
		outlineOffset: '2px',
		transition: {
			'default': 'background-color 120ms ease',
			'@media (prefers-reduced-motion: reduce)': 'none'
		}
	},
	on: {
		borderColor: palette.controlBorderSelected,
		backgroundColor: {
			'default': palette.controlFaceHighlight,
			':hover': { 'default': null, '@media (hover: hover)': palette.controlFaceHighlight }
		},
		color: palette.textHighlight,
		fontWeight: '600'
	},
	// An empty ring when off, and a filled disc with a tick when on
	tick: {
		flexShrink: 0,
		boxSizing: 'border-box',
		width: '16px',
		height: '16px',
		display: 'grid',
		placeItems: 'center',
		borderRadius: '50%',
		borderWidth: '1.5px',
		borderStyle: 'solid',
		borderColor: 'currentColor',
		opacity: 0.35,
		transition: {
			'default': 'opacity 120ms ease, background-color 120ms ease',
			'@media (prefers-reduced-motion: reduce)': 'none'
		}
	},
	tickOn: {
		opacity: 1,
		borderColor: palette.controlBorderSelected,
		backgroundColor: palette.controlBorderSelected,
		color: '#ffffff'
	},
	// Artwork in place of the tick, a little taller than it: faint when off, like the empty ring, and solid when on
	art: {
		flexShrink: 0,
		width: '26px',
		height: '26px',
		marginBlock: '-4px',
		marginInline: '-3px -2px',
		display: 'block',
		objectFit: 'contain',
		pointerEvents: 'none',
		userSelect: 'none',
		opacity: 0.35,
		transition: {
			'default': 'opacity 120ms ease',
			'@media (prefers-reduced-motion: reduce)': 'none'
		}
	},
	artOn: {
		opacity: 1
	},
	content: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		minWidth: 0,
		textAlign: 'left',
		lineHeight: 1.2,
		overflowWrap: 'anywhere'
	},
	// The label sits over a hidden bold copy of itself, so turning bold when on doesn't widen the chip
	label: {
		display: 'inline-grid',
		minWidth: 0
	},
	labelLayer: {
		gridArea: '1 / 1'
	},
	labelSizer: {
		gridArea: '1 / 1',
		fontWeight: '600',
		visibility: 'hidden'
	},
	secondary: {
		color: palette.textDimmed,
		fontSize: font.sm,
		fontWeight: '400'
	}
});

// A wrapping set of chips, any number of which can be on; a single choice passes at most one ID in selectedIDs
export const Chips = (props: Props) => {
	const artwork = useFeatureFlag('artwork');
	// Artwork that wouldn't load (eg offline), whose chips show the tick instead
	const [ failed, setFailed ] = useState<string[]>([]);

	return (
		<div {...stylex.props(styles.chips)}>
			{props.options.map(o => {
				const on = props.selectedIDs.includes(o.id);
				const colour = o.role ? ColourLogic.roleColour(o.role) : null;
				const tinted: CSSProperties | undefined = colour
					? { backgroundColor: ColourLogic.tint(colour, on ? 26 : 10), borderColor: on ? colour : ColourLogic.tint(colour, 45), color: on ? palette.text : undefined }
					: undefined;
				const image = artwork && o.character ? CharacterLogic.getImage(o.character, o.alignment) : null;
				// An empty ring when off, and a filled disc with a tick when on; the artwork takes its place if there is any
				const tick = (
					<span
						aria-hidden='true'
						{...stylex.props(styles.tick, on && styles.tickOn)}
						style={colour ? (on ? { borderColor: colour, backgroundColor: colour } : { color: colour }) : undefined}
					>
						{on ? <Check size={11} strokeWidth={3.5} /> : null}
					</span>
				);
				return (
					<button
						key={o.id}
						type='button'
						aria-pressed={on}
						{...stylex.props(styles.chip, on && styles.on)}
						style={tinted}
						onClick={() => props.onToggle(o.id)}
					>
						{
							image && !failed.includes(image) ?
								<img
									src={image}
									alt=''
									aria-hidden='true'
									draggable={false}
									{...stylex.props(styles.art, on && styles.artOn)}
									onError={() => setFailed(list => [ ...list, image ])}
								/>
								: tick
						}
						<span {...stylex.props(styles.content)}>
							<span {...stylex.props(styles.label)}>
								<span {...stylex.props(styles.labelLayer)}>{o.label}</span>
								<span aria-hidden='true' {...stylex.props(styles.labelSizer)}>{o.label}</span>
							</span>
							{o.secondary ? <span {...stylex.props(styles.secondary)}>{o.secondary}</span> : null}
						</span>
					</button>
				);
			})}
		</div>
	);
};
