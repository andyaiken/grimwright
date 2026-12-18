import * as stylex from '@stylexjs/stylex';
import { font, palette, radius, size, space } from '../../tokens.stylex';
import { Button } from './button';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { ToastSlot } from './toast';

interface Props {
	title: string;
	// The way out of the page, always at the far left: Back, or Cancel for a page that throws away what's been done
	leading?: { label: string, icon?: LucideIcon, onClick: () => void };
	// Anything that stays in view beside the title, eg a summary of choices so far
	children?: ReactNode;
	// The page's own actions, at the far right
	actions?: ReactNode;
}

const styles = stylex.create({
	header: {
		flexShrink: 0,
		display: 'flex',
		alignItems: 'center',
		gap: space.lg,
		minHeight: size.control,
		padding: space.xs,
		backgroundColor: palette.backgroundDark,
		borderRadius: radius.large
	},
	title: {
		margin: 0,
		flexShrink: 0,
		color: palette.textHeader,
		fontSize: font.xxl,
		fontWeight: '600',
		whiteSpace: 'nowrap'
	},
	middle: {
		position: 'relative',
		flex: '1 1 auto',
		minWidth: 0,
		alignSelf: 'stretch',
		display: 'flex',
		alignItems: 'center'
	},
	actions: {
		flexShrink: 0,
		display: 'flex',
		alignItems: 'center',
		gap: space.sm
	}
});

// The bar at the top of a full-screen page, so every page is laid out and left the same way
export const PageHeader = (props: Props) => {
	return (
		<header {...stylex.props(styles.header)}>
			{
				props.leading ?
					<Button type='quiet' icon={props.leading.icon} label={props.leading.label} onClick={props.leading.onClick} />
					:
					<div />
			}
			<h1 {...stylex.props(styles.title)}>{props.title}</h1>
			<div {...stylex.props(styles.middle)}>
				{props.children}
				<ToastSlot />
			</div>
			{props.actions ? <div {...stylex.props(styles.actions)}>{props.actions}</div> : null}
		</header>
	);
};
