import * as stylex from '@stylexjs/stylex';

// Every colour the app uses, once each. src/tokens.stylex.ts makes them follow the iPad's appearance,
// src/themes.ts forces one or the other, and the script PDF and grimoire picture use the light ones, like paper.

// Light appearance
export const lightColours = stylex.defineConsts({
	// Page background
	background: '#f2f2f6',
	// Header bars and other recessed areas
	backgroundDark: '#e8e8ee',
	// The privacy curtain: a step past backgroundDark, so it stands out from the panel it covers
	backgroundDarkDark: '#d9d9e1',
	// Controls, cards and panels
	controlFace: '#ffffff',
	// A selected or hovered control
	controlFaceHighlight: '#e6eaf4',
	controlFaceSelected: '#ffffff',
	// Primary buttons
	controlFacePrimary: '#273a6b',
	controlBorder: '#c9c9d1',
	// Hover, focus
	controlBorderHighlight: '#273a6b',
	controlBorderSelected: '#273a6b',
	text: '#1c1c1f',
	// Selected text, links
	textHighlight: '#273a6b',
	textSelected: '#1c1c1f',
	textHeader: '#1c1c1f',
	// Secondary text; still meets WCAG AA
	textDimmed: '#6e6e76',
	// Text on controlFacePrimary and textHighlight
	textLight: '#ffffff',
	textError: '#c42b35',
	// Role colours: Minion and Demon differ clearly in lightness
	roleTownsfolk: '#2f6fe4',
	roleOutsider: '#0e9aa7',
	roleMinion: '#d97a00',
	roleDemon: '#b81d36',
	roleTraveller: '#8250df',
	roleFabled: '#b88a00',
	roleLoric: '#1f9d63',
	// Text on a role colour: white on all of them, as dark text on these mid-tones is hard to read at small sizes
	// (WCAG prefers dark text on the teal, orange, gold and green, but APCA, which better fits small bold text, prefers white)
	onRoleTownsfolk: '#ffffff',
	onRoleOutsider: '#ffffff',
	onRoleMinion: '#ffffff',
	onRoleDemon: '#ffffff',
	onRoleTraveller: '#ffffff',
	onRoleFabled: '#ffffff',
	onRoleLoric: '#ffffff',
	// Drunk, poisoned and other things to watch
	warning: '#a85400',
	onWarning: '#ffffff',
	ok: '#1a7a43',
	onOk: '#ffffff',
	// The undo toast: a dark slab that stands out from the light page
	toast: '#1c1c1f',
	onToast: '#f2f2f5'
});

// Dark appearance
export const darkColours = stylex.defineConsts({
	// Page background
	background: '#0b0b0d',
	// Header bars and other recessed areas
	backgroundDark: '#161618',
	// The privacy curtain: a step past backgroundDark, so it stands out from the panel it covers
	backgroundDarkDark: '#262629',
	// Controls, cards and panels
	controlFace: '#1f1f22',
	// A selected or hovered control
	controlFaceHighlight: '#232a3d',
	controlFaceSelected: '#1f1f22',
	// Primary buttons
	controlFacePrimary: '#9aaedb',
	controlBorder: '#3d3d43',
	// Hover, focus
	controlBorderHighlight: '#9aaedb',
	controlBorderSelected: '#9aaedb',
	text: '#f2f2f5',
	// Selected text, links
	textHighlight: '#a9bbe3',
	textSelected: '#ffffff',
	textHeader: '#ffffff',
	// Secondary text; still meets WCAG AA
	textDimmed: '#8b8b94',
	// Text on controlFacePrimary and textHighlight
	textLight: '#0b0b1a',
	textError: '#ff6b6b',
	// Role colours: Minion and Demon differ clearly in lightness
	roleTownsfolk: '#6ea1ff',
	roleOutsider: '#3cc9d4',
	roleMinion: '#ffb347',
	roleDemon: '#f0475a',
	roleTraveller: '#b394ff',
	roleFabled: '#f2c94c',
	roleLoric: '#4fd18b',
	// Text on a role colour
	onRoleTownsfolk: '#0b0b0d',
	onRoleOutsider: '#0b0b0d',
	onRoleMinion: '#0b0b0d',
	onRoleDemon: '#0b0b0d',
	onRoleTraveller: '#0b0b0d',
	onRoleFabled: '#0b0b0d',
	onRoleLoric: '#0b0b0d',
	// Drunk, poisoned and other things to watch
	warning: '#ffb04a',
	onWarning: '#1c1404',
	ok: '#4fd18b',
	onOk: '#0b0b0d',
	// The undo toast: raised a few steps above controlFace, so it reads as floating, not as a white slab
	toast: '#36363c',
	onToast: '#f2f2f5'
});
