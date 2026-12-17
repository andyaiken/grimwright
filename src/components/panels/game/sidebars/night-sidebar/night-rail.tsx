import * as stylex from '@stylexjs/stylex';
import { Check, type LucideIcon } from 'lucide-react';
import { font, palette, radius, space } from '../../../../../tokens.stylex';
import { useEffect, useRef } from 'react';
import type { AlignmentType } from '../../../../../enums/alignment-type';
import type { Character } from '../../../../../models/character';
import { CharacterArt } from '../../../character-art';
import { ColourLogic } from '../../../../../logic/colour-logic';
import type { RoleType } from '../../../../../enums/role-type';

export interface RailItem {
	id: string;
	// The waking character's monogram, or an icon for steps that aren't a character (dusk, dawn, minion info)
	monogram: string | null;
	// The waking character, and the side the woken players are on, for the artwork if it's turned on
	character?: Character | null;
	alignment?: AlignmentType | null;
	icon: LucideIcon | null;
	role: RoleType | null;
	title: string;
	// Who is woken
	detail: string;
	complete: boolean;
}

interface Props {
	items: RailItem[];
	// What the steps are, for screen readers; defaults to the night order
	label?: string;
	// Shares the width out between the steps, for a short rail with longer titles
	fill?: boolean;
	selectedID: string | null;
	onSelect: (id: string) => void;
}

// Wide enough for the longest one-word character name (Nightwatchman, 89px at the title's font) to fit on a line without breaking
const itemWidth = '96px';

const styles = stylex.create({
	rail: {
		position: 'relative',
		display: 'flex',
		gap: space.xs,
		overflowX: 'auto',
		padding: `${space.xs} ${space.xxs} ${space.sm} ${space.xxs}`,
		scrollbarWidth: 'thin'
	},
	item: {
		position: 'relative',
		flex: `0 0 ${itemWidth}`,
		// Without this a flex item won't shrink below its content, so a long unwrapped title widens the step
		minWidth: 0,
		appearance: 'none',
		margin: 0,
		// The top leaves room above the selected chip's ring
		padding: `${space.md} ${space.xxs} ${space.sm} ${space.xxs}`,
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: space.xs,
		borderWidth: 0,
		borderRadius: radius.medium,
		backgroundColor: {
			'default': 'transparent',
			':hover': { 'default': null, '@media (hover: hover)': palette.controlFaceHighlight }
		},
		color: palette.text,
		fontFamily: 'inherit',
		cursor: 'pointer',
		outline: {
			'default': 'none',
			':focus-visible': `2px solid ${palette.controlBorderHighlight}`
		}
	},
	itemFill: {
		flex: '1 1 0',
		minWidth: itemWidth
	},
	selected: {
		backgroundColor: {
			'default': palette.controlFaceHighlight,
			':hover': { 'default': null, '@media (hover: hover)': palette.controlFaceHighlight }
		}
	},
	// The progress line runs behind the chips; done steps colour it in
	line: {
		position: 'absolute',
		// Through the middle of the chips: the item's top padding plus half a chip
		top: '29px',
		left: 0,
		right: 0,
		height: '3px',
		backgroundColor: palette.controlBorder,
		zIndex: 1
	},
	lineDone: {
		backgroundColor: palette.ok
	},
	chip: {
		position: 'relative',
		zIndex: 2,
		width: '42px',
		height: '42px',
		borderRadius: '50%',
		display: 'grid',
		placeItems: 'center',
		fontSize: font.md,
		fontWeight: '700',
		color: palette.text
	},
	chipSelected: {
		outlineWidth: '3px',
		outlineStyle: 'solid',
		outlineColor: palette.controlFacePrimary,
		outlineOffset: '2px'
	},
	tick: {
		position: 'absolute',
		right: '-4px',
		bottom: '-4px',
		width: '18px',
		height: '18px',
		borderRadius: '50%',
		display: 'grid',
		placeItems: 'center',
		backgroundColor: palette.ok,
		color: palette.onOk,
		boxShadow: `0 0 0 2px ${palette.background}`
	},
	// A longer title takes more lines rather than being cut off; only a word too long for the step (eg a homebrew name) breaks
	title: {
		maxWidth: '100%',
		fontSize: font.xs,
		fontWeight: '600',
		lineHeight: 1.15,
		textAlign: 'center',
		overflowWrap: 'break-word'
	},
	detail: {
		maxWidth: '100%',
		fontSize: font.xs,
		color: palette.textDimmed,
		lineHeight: 1.15,
		textAlign: 'center',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap'
	}
});

// A row of steps as chips, with a tick on each step that's done: the night order, or setup
export const NightRail = (props: Props) => {
	const selectedRef = useRef<HTMLButtonElement>(null);

	// Keep the current step in view as the night moves on
	useEffect(() => {
		selectedRef.current?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
	}, [ props.selectedID ]);

	return (
		<div role='tablist' aria-label={props.label ?? 'Night order'} {...stylex.props(styles.rail)}>
			{props.items.map((item, index) => {
				const selected = item.id === props.selectedID;
				const Icon = item.icon;
				const colour = ColourLogic.roleColour(item.role);
				const next = props.items[ index + 1 ];
				return (
					<button
						key={item.id}
						ref={selected ? selectedRef : undefined}
						type='button'
						role='tab'
						aria-selected={selected}
						aria-label={`${item.title}${item.detail ? `: ${item.detail}` : ''}${item.complete ? ', done' : ''}`}
						{...stylex.props(styles.item, props.fill && styles.itemFill, selected && styles.selected)}
						onClick={() => props.onSelect(item.id)}
					>
						{next ? <span aria-hidden='true' {...stylex.props(styles.line, item.complete && styles.lineDone)} style={{ left: '50%', right: '-50%' }} /> : null}
						<span
							aria-hidden='true'
							{...stylex.props(styles.chip, selected && styles.chipSelected)}
							style={{ backgroundColor: ColourLogic.tint(colour, item.role ? 22 : 0), boxShadow: `inset 0 0 0 2.5px ${colour}` }}
						>
							{Icon ? <Icon size={20} /> : (item.character ? <CharacterArt character={item.character} alignment={item.alignment} fallback={item.monogram} /> : item.monogram)}
							{item.complete ? <span {...stylex.props(styles.tick)}><Check size={12} strokeWidth={3} /></span> : null}
						</span>
						<span aria-hidden='true' {...stylex.props(styles.title)}>{item.title}</span>
						<span aria-hidden='true' {...stylex.props(styles.detail)}>{item.detail || ' '}</span>
					</button>
				);
			})}
		</div>
	);
};
