import * as stylex from '@stylexjs/stylex';
import { darkColours, lightColours } from './colours.stylex';

// Every colour has a light and a dark value (src/colours.stylex.ts), and by default follows the iPad's appearance
export const palette = stylex.defineVars({
	// Page background
	background: { 'default': lightColours.background, '@media (prefers-color-scheme: dark)': darkColours.background },
	// Header bars and other recessed areas
	backgroundDark: { 'default': lightColours.backgroundDark, '@media (prefers-color-scheme: dark)': darkColours.backgroundDark },
	// The privacy curtain
	backgroundDarkDark: { 'default': lightColours.backgroundDarkDark, '@media (prefers-color-scheme: dark)': darkColours.backgroundDarkDark },
	// Controls, cards and panels
	controlFace: { 'default': lightColours.controlFace, '@media (prefers-color-scheme: dark)': darkColours.controlFace },
	// A selected or hovered control
	controlFaceHighlight: { 'default': lightColours.controlFaceHighlight, '@media (prefers-color-scheme: dark)': darkColours.controlFaceHighlight },
	controlFaceSelected: { 'default': lightColours.controlFaceSelected, '@media (prefers-color-scheme: dark)': darkColours.controlFaceSelected },
	// Primary buttons
	controlFacePrimary: { 'default': lightColours.controlFacePrimary, '@media (prefers-color-scheme: dark)': darkColours.controlFacePrimary },
	controlBorder: { 'default': lightColours.controlBorder, '@media (prefers-color-scheme: dark)': darkColours.controlBorder },
	// Hover, focus
	controlBorderHighlight: { 'default': lightColours.controlBorderHighlight, '@media (prefers-color-scheme: dark)': darkColours.controlBorderHighlight },
	controlBorderSelected: { 'default': lightColours.controlBorderSelected, '@media (prefers-color-scheme: dark)': darkColours.controlBorderSelected },
	text: { 'default': lightColours.text, '@media (prefers-color-scheme: dark)': darkColours.text },
	// Selected text, links
	textHighlight: { 'default': lightColours.textHighlight, '@media (prefers-color-scheme: dark)': darkColours.textHighlight },
	textSelected: { 'default': lightColours.textSelected, '@media (prefers-color-scheme: dark)': darkColours.textSelected },
	textHeader: { 'default': lightColours.textHeader, '@media (prefers-color-scheme: dark)': darkColours.textHeader },
	// Secondary text; still meets WCAG AA
	textDimmed: { 'default': lightColours.textDimmed, '@media (prefers-color-scheme: dark)': darkColours.textDimmed },
	// Text on controlFacePrimary and textHighlight
	textLight: { 'default': lightColours.textLight, '@media (prefers-color-scheme: dark)': darkColours.textLight },
	textError: { 'default': lightColours.textError, '@media (prefers-color-scheme: dark)': darkColours.textError },
	// Role colours: Minion and Demon differ clearly in lightness
	roleTownsfolk: { 'default': lightColours.roleTownsfolk, '@media (prefers-color-scheme: dark)': darkColours.roleTownsfolk },
	roleOutsider: { 'default': lightColours.roleOutsider, '@media (prefers-color-scheme: dark)': darkColours.roleOutsider },
	roleMinion: { 'default': lightColours.roleMinion, '@media (prefers-color-scheme: dark)': darkColours.roleMinion },
	roleDemon: { 'default': lightColours.roleDemon, '@media (prefers-color-scheme: dark)': darkColours.roleDemon },
	roleTraveller: { 'default': lightColours.roleTraveller, '@media (prefers-color-scheme: dark)': darkColours.roleTraveller },
	roleFabled: { 'default': lightColours.roleFabled, '@media (prefers-color-scheme: dark)': darkColours.roleFabled },
	roleLoric: { 'default': lightColours.roleLoric, '@media (prefers-color-scheme: dark)': darkColours.roleLoric },
	// Text on a role colour
	onRoleTownsfolk: { 'default': lightColours.onRoleTownsfolk, '@media (prefers-color-scheme: dark)': darkColours.onRoleTownsfolk },
	onRoleOutsider: { 'default': lightColours.onRoleOutsider, '@media (prefers-color-scheme: dark)': darkColours.onRoleOutsider },
	onRoleMinion: { 'default': lightColours.onRoleMinion, '@media (prefers-color-scheme: dark)': darkColours.onRoleMinion },
	onRoleDemon: { 'default': lightColours.onRoleDemon, '@media (prefers-color-scheme: dark)': darkColours.onRoleDemon },
	onRoleTraveller: { 'default': lightColours.onRoleTraveller, '@media (prefers-color-scheme: dark)': darkColours.onRoleTraveller },
	onRoleFabled: { 'default': lightColours.onRoleFabled, '@media (prefers-color-scheme: dark)': darkColours.onRoleFabled },
	onRoleLoric: { 'default': lightColours.onRoleLoric, '@media (prefers-color-scheme: dark)': darkColours.onRoleLoric },
	// Drunk, poisoned and other things to watch
	warning: { 'default': lightColours.warning, '@media (prefers-color-scheme: dark)': darkColours.warning },
	onWarning: { 'default': lightColours.onWarning, '@media (prefers-color-scheme: dark)': darkColours.onWarning },
	ok: { 'default': lightColours.ok, '@media (prefers-color-scheme: dark)': darkColours.ok },
	onOk: { 'default': lightColours.onOk, '@media (prefers-color-scheme: dark)': darkColours.onOk },
	toast: { 'default': lightColours.toast, '@media (prefers-color-scheme: dark)': darkColours.toast },
	onToast: { 'default': lightColours.onToast, '@media (prefers-color-scheme: dark)': darkColours.onToast }
});

// Corner radii: small for text fields, medium for buttons and rows, large for cards and popovers, xlarge for sheets and big surfaces
export const radius = stylex.defineVars({
	small: '6px',
	medium: '10px',
	large: '14px',
	xlarge: '20px',
	pill: '999px'
});

// Text sizes; anything larger is display text, sized for its own screen
export const font = stylex.defineVars({
	// Captions, timestamps, badges
	xs: '12px',
	// Tags, secondary lines
	sm: '13px',
	// Control labels, callouts, list entries
	md: '15px',
	// Body text and buttons
	base: '16px',
	lg: '18px',
	xl: '20px',
	xxl: '24px'
});

// Elevation: low for cards resting on the page, medium for raised cards, high for things floating over the page, modal for sheets
export const shadow = stylex.defineVars({
	low: '0 1px 3px rgb(0 0 0 / 0.12)',
	medium: '0 6px 20px rgb(0 0 0 / 0.12)',
	high: '0 10px 30px rgb(0 0 0 / 0.22)',
	modal: '0 20px 60px rgb(0 0 0 / 0.3)'
});

// Spacing, on a 4px grid: gaps, padding and margins
export const space = stylex.defineVars({
	xxs: '2px',
	xs: '4px',
	sm: '8px',
	md: '12px',
	lg: '16px',
	xl: '20px',
	xxl: '24px',
	xxxl: '32px',
	huge: '40px'
});

// Control heights: control for buttons, fields and segmented controls; compact for chips and small inline actions, still a comfortable tap
export const size = stylex.defineVars({
	control: '50px',
	compact: '44px'
});
