import * as stylex from '@stylexjs/stylex';
import { Undo2, X } from 'lucide-react';
import { font, palette, radius, shadow, size, space } from '../../tokens.stylex';
import { createPortal } from 'react-dom';
import { useEffect } from 'react';
import { useToastSlotSetter } from '../../context/toast-slot-context';

interface Props {
	text: string;
	// How long it stays, in milliseconds
	duration?: number;
	// The top bar's space for it, if one is on screen
	slot: HTMLElement | null;
	onUndo: () => void;
	onDismiss: () => void;
}

const appear = stylex.keyframes({
	from: { opacity: 0 },
	to: { opacity: 1 }
});

const styles = stylex.create({
	toast: {
		boxSizing: 'border-box',
		display: 'flex',
		alignItems: 'center',
		gap: space.sm,
		borderRadius: radius.large,
		backgroundColor: palette.toast,
		color: palette.onToast,
		fontSize: font.md,
		animationName: {
			'default': appear,
			'@media (prefers-reduced-motion: reduce)': 'none'
		},
		animationDuration: '200ms',
		animationTimingFunction: 'ease-out'
	},
	// In the top bar, at the end of the title area: short enough to fit the bar
	inSlot: {
		pointerEvents: 'auto',
		minWidth: 0,
		maxWidth: '100%',
		padding: `${space.xxs} ${space.xxs} ${space.xxs} ${space.lg}`
	},
	// With no top bar on screen (eg while the grimoire is hidden) it floats at the top
	floating: {
		position: 'fixed',
		left: '50%',
		top: '76px',
		zIndex: 150,
		transform: 'translateX(-50%)',
		maxWidth: 'calc(100vw - 48px)',
		padding: `${space.sm} ${space.sm} ${space.sm} ${space.xl}`,
		boxShadow: shadow.high
	},
	text: {
		flex: '1 1 auto',
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
		marginRight: space.sm
	},
	button: {
		appearance: 'none',
		flexShrink: 0,
		margin: 0,
		minHeight: size.compact,
		display: 'inline-flex',
		alignItems: 'center',
		gap: space.sm,
		padding: `0 ${space.md}`,
		borderWidth: 0,
		borderRadius: radius.medium,
		backgroundColor: {
			'default': 'transparent',
			':hover': { 'default': null, '@media (hover: hover)': 'rgb(127 127 127 / 0.25)' },
			':active': 'rgb(127 127 127 / 0.25)'
		},
		color: 'inherit',
		fontFamily: 'inherit',
		fontSize: font.md,
		fontWeight: '700',
		cursor: 'pointer',
		outline: {
			'default': 'none',
			':focus-visible': `2px solid ${palette.onToast}`
		}
	},
	// When the bar is short of room, Undo keeps its icon and loses its word, so the note itself has more space
	undoLabel: {
		display: {
			'default': 'inline',
			'@container toastslot (max-width: 320px)': 'none'
		}
	},
	// Laid over the title area, against the tools: the toast fills the gap there, and covers the title only when the gap is too small
	slot: {
		position: 'absolute',
		inset: 0,
		pointerEvents: 'none',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'flex-end',
		containerName: 'toastslot',
		containerType: 'inline-size'
	}
});

// Where the toast shows in a top bar; it goes inside the bar's title area, which must be position: relative
export const ToastSlot = () => {
	const setSlot = useToastSlotSetter();
	return (
		<div
			{...stylex.props(styles.slot)}
			ref={element => {
				setSlot(element);
				return () => setSlot(null);
			}}
		/>
	);
};

// A short note about what just happened, with Undo; it goes away by itself
export const Toast = (props: Props) => {
	const { onDismiss } = props;
	const duration = props.duration ?? 10000;

	useEffect(() => {
		const timer = window.setTimeout(onDismiss, duration);
		return () => window.clearTimeout(timer);
	}, [ props.text, duration, onDismiss ]);

	const toast = (
		<div role='status' aria-live='polite' {...stylex.props(styles.toast, props.slot ? styles.inSlot : styles.floating)}>
			<span {...stylex.props(styles.text)}>{props.text}</span>
			<button type='button' aria-label='Undo' {...stylex.props(styles.button)} onClick={props.onUndo}>
				<Undo2 size={18} aria-hidden='true' />
				<span {...stylex.props(styles.undoLabel)}>Undo</span>
			</button>
			<button type='button' aria-label='Dismiss' {...stylex.props(styles.button)} onClick={onDismiss}>
				<X size={18} aria-hidden='true' />
			</button>
		</div>
	);

	return props.slot ? createPortal(toast, props.slot) : toast;
};
