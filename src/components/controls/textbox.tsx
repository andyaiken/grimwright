import * as stylex from '@stylexjs/stylex';
import { font, palette, radius, size, space } from '../../tokens.stylex';

interface Props {
	value: string;
	placeholder?: string;
	maxLength?: number;
	disabled?: boolean;
	autoFocus?: boolean;
	// Selects what's there when the box is tapped, so typing replaces it: for a stand-in name like 'New Script'
	selectOnFocus?: boolean;
	// Lets other controls find this one, eg to move focus to it
	id?: string;
	// The label on the on-screen keyboard's Return key, eg 'next'
	enterKeyHint?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';
	onChange: (value: string) => void;
	// Called when Return is pressed
	onEnter?: () => void;
}

const styles = stylex.create({
	textbox: {
		width: '100%',
		minHeight: size.control,
		margin: '0',
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: {
			'default': palette.controlBorder,
			':hover': { 'default': null, '@media (hover: hover)': palette.controlBorderHighlight },
			':focus': palette.controlBorderHighlight
		},
		borderRadius: radius.small,
		outline: 'none',
		backgroundColor: palette.controlFace,
		color: palette.text,
		padding: `${space.xxs} ${space.md}`,
		fontSize: font.base,
		userSelect: 'text'
	},
	disabled: {
		pointerEvents: 'none',
		opacity: '0.5'
	}
});

export const TextBox = (props: Props) => {
	return (
		<input
			{...stylex.props(styles.textbox, props.disabled ? styles.disabled : null)}
			id={props.id}
			type='text'
			value={props.value}
			placeholder={props.placeholder}
			maxLength={props.maxLength}
			autoFocus={props.autoFocus}
			disabled={props.disabled}
			enterKeyHint={props.enterKeyHint}
			onChange={event => props.onChange(event.target.value)}
			onFocus={event => {
				if (props.selectOnFocus) {
					event.target.select();
				}
			}}
			onKeyDown={event => {
				// Ignore Return while an IME is composing text
				if ((event.key === 'Enter') && !event.nativeEvent.isComposing && props.onEnter) {
					event.preventDefault();
					props.onEnter();
				}
			}}
		/>
	);
};
