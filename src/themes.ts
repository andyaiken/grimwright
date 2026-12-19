import * as stylex from '@stylexjs/stylex';
import { darkColours, lightColours } from './colours.stylex';
import { palette } from './tokens.stylex';

// Forced appearances, for when the iPad's own setting isn't wanted

export const lightTheme = stylex.createTheme(palette, {
	background: lightColours.background,
	backgroundDark: lightColours.backgroundDark,
	backgroundDarkDark: lightColours.backgroundDarkDark,
	controlFace: lightColours.controlFace,
	controlFaceHighlight: lightColours.controlFaceHighlight,
	controlFaceSelected: lightColours.controlFaceSelected,
	controlFacePrimary: lightColours.controlFacePrimary,
	controlBorder: lightColours.controlBorder,
	controlBorderHighlight: lightColours.controlBorderHighlight,
	controlBorderSelected: lightColours.controlBorderSelected,
	text: lightColours.text,
	textHighlight: lightColours.textHighlight,
	textSelected: lightColours.textSelected,
	textHeader: lightColours.textHeader,
	textDimmed: lightColours.textDimmed,
	textLight: lightColours.textLight,
	textError: lightColours.textError,
	roleTownsfolk: lightColours.roleTownsfolk,
	roleOutsider: lightColours.roleOutsider,
	roleMinion: lightColours.roleMinion,
	roleDemon: lightColours.roleDemon,
	roleTraveller: lightColours.roleTraveller,
	roleFabled: lightColours.roleFabled,
	roleLoric: lightColours.roleLoric,
	onRoleTownsfolk: lightColours.onRoleTownsfolk,
	onRoleOutsider: lightColours.onRoleOutsider,
	onRoleMinion: lightColours.onRoleMinion,
	onRoleDemon: lightColours.onRoleDemon,
	onRoleTraveller: lightColours.onRoleTraveller,
	onRoleFabled: lightColours.onRoleFabled,
	onRoleLoric: lightColours.onRoleLoric,
	warning: lightColours.warning,
	onWarning: lightColours.onWarning,
	ok: lightColours.ok,
	onOk: lightColours.onOk,
	toast: lightColours.toast,
	onToast: lightColours.onToast
});

export const darkTheme = stylex.createTheme(palette, {
	background: darkColours.background,
	backgroundDark: darkColours.backgroundDark,
	backgroundDarkDark: darkColours.backgroundDarkDark,
	controlFace: darkColours.controlFace,
	controlFaceHighlight: darkColours.controlFaceHighlight,
	controlFaceSelected: darkColours.controlFaceSelected,
	controlFacePrimary: darkColours.controlFacePrimary,
	controlBorder: darkColours.controlBorder,
	controlBorderHighlight: darkColours.controlBorderHighlight,
	controlBorderSelected: darkColours.controlBorderSelected,
	text: darkColours.text,
	textHighlight: darkColours.textHighlight,
	textSelected: darkColours.textSelected,
	textHeader: darkColours.textHeader,
	textDimmed: darkColours.textDimmed,
	textLight: darkColours.textLight,
	textError: darkColours.textError,
	roleTownsfolk: darkColours.roleTownsfolk,
	roleOutsider: darkColours.roleOutsider,
	roleMinion: darkColours.roleMinion,
	roleDemon: darkColours.roleDemon,
	roleTraveller: darkColours.roleTraveller,
	roleFabled: darkColours.roleFabled,
	roleLoric: darkColours.roleLoric,
	onRoleTownsfolk: darkColours.onRoleTownsfolk,
	onRoleOutsider: darkColours.onRoleOutsider,
	onRoleMinion: darkColours.onRoleMinion,
	onRoleDemon: darkColours.onRoleDemon,
	onRoleTraveller: darkColours.onRoleTraveller,
	onRoleFabled: darkColours.onRoleFabled,
	onRoleLoric: darkColours.onRoleLoric,
	warning: darkColours.warning,
	onWarning: darkColours.onWarning,
	ok: darkColours.ok,
	onOk: darkColours.onOk,
	toast: darkColours.toast,
	onToast: darkColours.onToast
});

// Laid over the dark theme where something sits on a reveal's black screen (eg the grimoire shown to the Spy), so it has no lighter edge
export const blackTheme = stylex.createTheme(palette, {
	background: '#000000'
});
