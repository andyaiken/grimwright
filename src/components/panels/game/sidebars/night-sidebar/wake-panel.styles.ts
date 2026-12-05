import * as stylex from '@stylexjs/stylex';
import { font, palette, radius, size, space } from '../../../../../tokens.stylex';

export const styles = stylex.create({
	wakePanel: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.md
	},
	header: {
		display: 'flex',
		alignItems: 'baseline',
		flexWrap: 'wrap',
		columnGap: space.sm,
		rowGap: space.xs
	},
	stage: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.md
	},
	scrollTarget: {
		scrollMarginBottom: `calc(${size.control} + (3 * ${space.md}))`
	},
	worked: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm,
		padding: `${space.md} ${space.md}`,
		borderRadius: radius.medium,
		backgroundColor: `color-mix(in srgb, ${palette.ok} 10%, ${palette.controlFace})`
	},
	workedHeader: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: space.md
	},
	workedValue: {
		fontSize: font.xxl,
		fontWeight: '700'
	},
	working: {
		margin: 0,
		paddingLeft: space.xl,
		color: palette.textDimmed,
		fontSize: font.sm
	}
});
