import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { palette } from '../../tokens.stylex';

interface Props {
	// For screen readers and the tooltip; the button itself shows only its icon
	label: string;
	icon: LucideIcon;
	// How long it must be held, in milliseconds
	duration?: number;
	// Small is for a corner of a screen someone else is holding, where it mustn't draw the eye
	size?: 'standard' | 'small';
	onHold: () => void;
}

// The gauge's ring, in the SVG's own units
const ringWidth = 6;
const ringRadius = 50 - (ringWidth / 2);

const styles = stylex.create({
	button: {
		position: 'relative',
		appearance: 'none',
		margin: 0,
		padding: 0,
		width: '150px',
		height: '150px',
		display: 'grid',
		placeItems: 'center',
		borderWidth: 0,
		borderRadius: '50%',
		backgroundColor: palette.controlFace,
		color: palette.textHighlight,
		cursor: 'pointer',
		touchAction: 'none',
		userSelect: 'none',
		WebkitUserSelect: 'none',
		WebkitTouchCallout: 'none',
		outline: {
			'default': 'none',
			':focus-visible': `2px solid ${palette.controlBorderHighlight}`
		},
		outlineOffset: '4px'
	},
	small: {
		width: '56px',
		height: '56px'
	},
	// Fills clockwise from the top while the button is held
	gauge: {
		position: 'absolute',
		inset: 0,
		width: '100%',
		height: '100%',
		transform: 'rotate(-90deg)',
		pointerEvents: 'none'
	},
	track: {
		fill: 'none',
		stroke: palette.controlBorder
	},
	progress: {
		fill: 'none',
		// Square ends, so an empty gauge shows nothing at all
		stroke: palette.controlFacePrimary
	},
	icon: {
		position: 'relative'
	}
});

// A round button that only acts once it has been held down, so it can't be set off by accident; its ring fills like a gauge as it's held
export const HoldButton = (props: Props) => {
	const duration = props.duration ?? 1000;
	const [ holding, setHolding ] = useState(false);
	const timer = useRef<number | null>(null);
	const Icon = props.icon;

	const cancel = () => {
		if (timer.current !== null) {
			window.clearTimeout(timer.current);
			timer.current = null;
		}
		setHolding(false);
	};

	const start = () => {
		cancel();
		setHolding(true);
		timer.current = window.setTimeout(() => {
			timer.current = null;
			setHolding(false);
			props.onHold();
		}, duration);
	};

	useEffect(() => cancel, []);

	return (
		<button
			type='button'
			aria-label={props.label}
			title={props.label}
			{...stylex.props(styles.button, props.size === 'small' && styles.small)}
			onPointerDown={e => {
				e.stopPropagation();
				start();
			}}
			onPointerUp={cancel}
			onPointerLeave={cancel}
			onPointerCancel={cancel}
			onKeyDown={e => {
				if (((e.key === 'Enter') || (e.key === ' ')) && !e.repeat) {
					e.preventDefault();
					start();
				}
			}}
			onKeyUp={cancel}
			onClick={e => e.stopPropagation()}
			onContextMenu={e => e.preventDefault()}
		>
			<svg aria-hidden='true' viewBox='0 0 100 100' {...stylex.props(styles.gauge)}>
				<circle cx={50} cy={50} r={ringRadius} strokeWidth={ringWidth} {...stylex.props(styles.track)} />
				<circle
					cx={50}
					cy={50}
					r={ringRadius}
					strokeWidth={ringWidth}
					pathLength={100}
					// The gap is longer than the ring, so an empty gauge shows nothing even when the browser measures the
					// ring a hair over 100 (which, on a bigger button, let the next dash peek through at the top)
					strokeDasharray='100 200'
					{...stylex.props(styles.progress)}
					// Draining back is quick, so letting go early is clearly a cancel
					style={{ strokeDashoffset: holding ? 0 : 100, transition: holding ? `stroke-dashoffset ${duration}ms linear` : 'stroke-dashoffset 150ms ease-out' }}
				/>
			</svg>
			<Icon size={props.size === 'small' ? 20 : 36} aria-hidden='true' {...stylex.props(styles.icon)} />
		</button>
	);
};
