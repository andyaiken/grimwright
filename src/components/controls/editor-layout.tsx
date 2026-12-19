import * as stylex from '@stylexjs/stylex';
import { font, palette, radius, size, space } from '../../tokens.stylex';
import { Button } from './button';
import { ChevronLeft } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface Section {
	id: string;
	label: string;
	icon: LucideIcon;
	// A count or other short note beside the label
	note?: string;
}

interface Props {
	// What's being edited, eg 'Homebrew script'
	kind: string;
	title: string;
	backLabel?: string;
	onBack?: () => void;
	// Delete, Done and the like, at the far right
	actions: ReactNode;
	navLabel: string;
	sections: Section[];
	selectedID: string;
	onSelect: (id: string) => void;
	// The live preview, in the right-hand column
	preview: ReactNode;
	// The editing controls for the selected section
	children: ReactNode;
}

const styles = stylex.create({
	page: {
		height: '100%',
		width: '100%',
		display: 'flex',
		flexDirection: 'column',
		overflow: 'hidden',
		backgroundColor: palette.background,
		color: palette.text
	},
	header: {
		flexShrink: 0,
		display: 'flex',
		alignItems: 'center',
		gap: space.lg,
		minHeight: size.control,
		padding: `${space.md} ${space.xl}`,
		backgroundColor: palette.backgroundDark,
		borderBottomWidth: '1px',
		borderBottomStyle: 'solid',
		borderBottomColor: palette.controlBorder
	},
	titleBlock: {
		flex: '1 1 auto',
		minWidth: 0,
		display: 'flex',
		flexDirection: 'column'
	},
	kind: {
		fontSize: font.xs,
		fontWeight: '600',
		letterSpacing: '0.06em',
		textTransform: 'uppercase',
		color: palette.textDimmed
	},
	title: {
		margin: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		fontSize: font.xl,
		fontWeight: '700',
		color: palette.textHeader
	},
	actions: {
		flexShrink: 0,
		display: 'flex',
		alignItems: 'center',
		gap: space.sm
	},
	body: {
		flex: '1 1 0',
		minHeight: 0,
		display: 'grid',
		gridTemplateColumns: {
			'default': '200px minmax(0, 1fr) minmax(300px, 380px)',
			'@media (max-width: 1000px)': '180px minmax(0, 1fr)'
		}
	},
	nav: {
		minHeight: 0,
		overflowY: 'auto',
		display: 'flex',
		flexDirection: 'column',
		gap: space.xs,
		padding: space.md,
		backgroundColor: palette.backgroundDark,
		borderRightWidth: '1px',
		borderRightStyle: 'solid',
		borderRightColor: palette.controlBorder
	},
	navItem: {
		appearance: 'none',
		margin: 0,
		minHeight: size.control,
		padding: `${space.sm} ${space.md}`,
		display: 'flex',
		alignItems: 'center',
		gap: space.md,
		borderWidth: 0,
		borderRadius: radius.medium,
		backgroundColor: {
			'default': 'transparent',
			':hover': { 'default': null, '@media (hover: hover)': palette.controlFaceHighlight },
			':active': palette.controlFaceHighlight
		},
		color: palette.text,
		fontFamily: 'inherit',
		fontSize: font.md,
		textAlign: 'left',
		cursor: 'pointer',
		outline: {
			'default': 'none',
			':focus-visible': `2px solid ${palette.controlBorderHighlight}`
		}
	},
	navItemSelected: {
		backgroundColor: palette.controlFaceSelected,
		color: palette.textSelected,
		fontWeight: '600',
		cursor: 'default'
	},
	navLabel: {
		flex: '1 1 auto',
		minWidth: 0
	},
	navNote: {
		fontSize: font.sm,
		color: palette.textDimmed
	},
	// The editing area scrolls on its own, so the sections and the preview stay put
	editor: {
		minWidth: 0,
		minHeight: 0,
		overflowY: 'auto',
		display: 'flex',
		flexDirection: 'column',
		gap: space.xl,
		padding: `${space.xl} ${space.xl} ${space.xxl} ${space.xl}`
	},
	preview: {
		minHeight: 0,
		overflowY: 'auto',
		display: {
			'default': 'flex',
			'@media (max-width: 1000px)': 'none'
		},
		flexDirection: 'column',
		gap: space.md,
		padding: space.xl,
		backgroundColor: palette.backgroundDark,
		borderLeftWidth: '1px',
		borderLeftStyle: 'solid',
		borderLeftColor: palette.controlBorder
	},
	previewLabel: {
		fontSize: font.xs,
		fontWeight: '600',
		letterSpacing: '0.06em',
		textTransform: 'uppercase',
		color: palette.textDimmed
	}
});

// A full-screen editor: where you are on the left, the controls in the middle, and what you're making on the right
export const EditorLayout = (props: Props) => {
	return (
		<div {...stylex.props(styles.page)}>
			<header {...stylex.props(styles.header)}>
				{props.onBack ? <Button type='quiet' icon={ChevronLeft} label={props.backLabel ?? 'Back'} onClick={props.onBack} /> : null}
				<div {...stylex.props(styles.titleBlock)}>
					<div {...stylex.props(styles.kind)}>{props.kind}</div>
					<h1 {...stylex.props(styles.title)}>{props.title}</h1>
				</div>
				<div {...stylex.props(styles.actions)}>{props.actions}</div>
			</header>
			<div {...stylex.props(styles.body)}>
				<nav aria-label={props.navLabel} {...stylex.props(styles.nav)}>
					{
						props.sections.map(s => {
							const selected = s.id === props.selectedID;
							return (
								<button
									key={s.id}
									type='button'
									aria-current={selected ? 'page' : undefined}
									{...stylex.props(styles.navItem, selected && styles.navItemSelected)}
									onClick={() => props.onSelect(s.id)}
								>
									<s.icon size={18} aria-hidden='true' />
									<span {...stylex.props(styles.navLabel)}>{s.label}</span>
									{s.note ? <span {...stylex.props(styles.navNote)}>{s.note}</span> : null}
								</button>
							);
						})
					}
				</nav>
				<div {...stylex.props(styles.editor)}>
					{props.children}
				</div>
				<aside aria-label='Live preview' {...stylex.props(styles.preview)}>
					<div {...stylex.props(styles.previewLabel)}>Live preview</div>
					{props.preview}
				</aside>
			</div>
		</div>
	);
};
