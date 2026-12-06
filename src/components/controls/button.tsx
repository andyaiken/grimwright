import * as stylex from '@stylexjs/stylex';
import { font, palette, radius, size, space } from '../../tokens.stylex';
import type { LucideIcon } from 'lucide-react';

interface Props {
	// quiet has no border or face until it's pressed, for less important actions
	type?: 'primary' | 'danger' | 'quiet' | 'default';
	label: string;
	icon?: LucideIcon;
	trailingIcon?: LucideIcon;
	// Shows only the icon; the label is still read out by VoiceOver
	iconOnly?: boolean;
	// Read out in place of the label, for a button whose label alone doesn't say what tapping it does
	description?: string;
	// Lines the icon and label up on the left, eg for items in a menu
	alignStart?: boolean;
	disabled?: boolean;
	block?: boolean;
	// For a toggle: whether it's currently on; leave undefined for an ordinary button
	pressed?: boolean;
	onClick: () => void;
}

// Hover styles only apply on devices that can hover, so they don't stick after a tap on an iPad
export const buttonStyles = stylex.create({
	button: {
		appearance: 'none',
		margin: '0',
		minHeight: size.control,
		borderWidth: '1px',
		borderStyle: 'solid',
		borderRadius: radius.medium,
		// A tinted face and an accent label, so a button never looks like a text field or a card (white with a grey edge)
		borderColor: {
			'default': 'transparent',
			':hover': { 'default': null, '@media (hover: hover)': palette.controlBorderHighlight }
		},
		backgroundColor: {
			'default': `color-mix(in srgb, ${palette.controlFacePrimary} 18%, ${palette.controlFace})`,
			':hover': { 'default': null, '@media (hover: hover)': `color-mix(in srgb, ${palette.controlFacePrimary} 28%, ${palette.controlFace})` },
			':active': `color-mix(in srgb, ${palette.controlFacePrimary} 28%, ${palette.controlFace})`
		},
		color: palette.textHighlight,
		fontWeight: '500',
		padding: `${space.xxs} ${space.lg}`,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: space.sm,
		fontFamily: 'inherit',
		fontSize: font.base,
		cursor: 'pointer',
		outline: {
			'default': 'none',
			':focus-visible': `2px solid ${palette.controlBorderHighlight}`
		},
		outlineOffset: '2px',
		transform: {
			'default': null,
			':active': 'scale(0.97)'
		},
		transition: {
			'default': 'transform 120ms ease, background-color 120ms ease',
			'@media (prefers-reduced-motion: reduce)': 'none'
		}
	},
	primary: {
		borderColor: palette.controlFacePrimary,
		backgroundColor: {
			'default': palette.controlFacePrimary,
			':hover': { 'default': null, '@media (hover: hover)': palette.controlFacePrimary },
			':active': palette.controlFacePrimary
		},
		color: palette.textLight,
		fontWeight: '600'
	},
	danger: {
		borderColor: palette.textError,
		backgroundColor: {
			'default': `color-mix(in srgb, ${palette.textError} 8%, ${palette.controlFace})`,
			':hover': { 'default': null, '@media (hover: hover)': `color-mix(in srgb, ${palette.textError} 16%, ${palette.controlFace})` },
			':active': `color-mix(in srgb, ${palette.textError} 16%, ${palette.controlFace})`
		},
		color: palette.textError,
		fontWeight: '600'
	},
	quiet: {
		borderColor: {
			'default': 'transparent',
			':hover': { 'default': null, '@media (hover: hover)': 'transparent' }
		},
		backgroundColor: {
			'default': 'transparent',
			':hover': { 'default': null, '@media (hover: hover)': palette.controlFaceHighlight },
			':active': palette.controlFaceHighlight
		},
		color: palette.textHighlight
	},
	default: {
		//
	},
	iconOnly: {
		minWidth: size.control,
		padding: space.xxs
	},
	icon: {
		flexShrink: 0
	},
	trailingIcon: {
		flexShrink: 0,
		marginLeft: 'auto'
	},
	block: {
		width: '100%'
	},
	alignStart: {
		justifyContent: 'flex-start'
	},
	pressed: {
		borderColor: palette.controlBorderHighlight,
		backgroundColor: palette.controlFaceHighlight
	},
	disabled: {
		cursor: 'default',
		opacity: '0.5',
		// Grey rather than tinted, so it keeps a button's shape but loses the accent that says it can be tapped
		borderColor: 'transparent',
		backgroundColor: `color-mix(in srgb, ${palette.textDimmed} 18%, ${palette.controlFace})`,
		color: palette.textDimmed,
		fontWeight: 'normal',
		transform: 'none'
	},
	// A quiet button stays without a face or border when it's disabled, so it's no louder than when it's enabled
	quietDisabled: {
		borderColor: 'transparent',
		backgroundColor: 'transparent'
	},
	// With no label beside it, a disabled quiet icon fades further, so it reads as unavailable at a glance
	quietIconDisabled: {
		opacity: '0.3'
	}
});

export const Button = (props: Props) => {
	const Icon = props.icon;
	const TrailingIcon = props.trailingIcon;
	return (
		<button
			type='button'
			disabled={props.disabled}
			{...stylex.props(buttonStyles.button, buttonStyles[ props.type || 'default' ], props.iconOnly && buttonStyles.iconOnly, props.block && buttonStyles.block, props.alignStart && buttonStyles.alignStart, props.pressed && buttonStyles.pressed, props.disabled && buttonStyles.disabled, props.disabled && (props.type === 'quiet') && buttonStyles.quietDisabled, props.disabled && (props.type === 'quiet') && props.iconOnly && buttonStyles.quietIconDisabled)}
			aria-pressed={props.pressed}
			aria-label={props.description ?? (props.iconOnly ? props.label : undefined)}
			title={props.description ?? (props.iconOnly ? props.label : undefined)}
			onClick={props.onClick}
		>
			{Icon ? <Icon size={20} strokeWidth={2} aria-hidden='true' {...stylex.props(buttonStyles.icon)} /> : null}
			{props.iconOnly ? null : props.label}
			{TrailingIcon ? <TrailingIcon size={20} strokeWidth={2} aria-hidden='true' {...stylex.props(buttonStyles.trailingIcon)} /> : null}
		</button>
	);
};
