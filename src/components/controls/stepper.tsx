import * as stylex from '@stylexjs/stylex';
import { Minus, Plus } from 'lucide-react';
import { palette, space } from '../../tokens.stylex';
import { Button } from './button';

interface Props {
	value: number;
	min?: number;
	max?: number;
	// Read out by VoiceOver, eg 'Votes'
	label: string;
	onChange: (value: number) => void;
}

const styles = stylex.create({
	stepper: {
		display: 'inline-flex',
		alignSelf: 'flex-start',
		alignItems: 'center',
		gap: space.xs
	},
	value: {
		minWidth: '56px',
		textAlign: 'center',
		color: palette.text,
		fontSize: '28px',
		fontWeight: '600',
		fontVariantNumeric: 'tabular-nums'
	}
});

// A large number between - and + buttons
export const Stepper = (props: Props) => {
	const min = props.min ?? 0;
	const canDecrease = props.value > min;
	const canIncrease = (props.max === undefined) || (props.value < props.max);

	return (
		<div role='group' aria-label={props.label} {...stylex.props(styles.stepper)}>
			<Button iconOnly icon={Minus} label={`Fewer ${props.label.toLowerCase()}`} disabled={!canDecrease} onClick={() => props.onChange(props.value - 1)} />
			<output aria-live='polite' {...stylex.props(styles.value)}>{props.value}</output>
			<Button iconOnly icon={Plus} label={`More ${props.label.toLowerCase()}`} disabled={!canIncrease} onClick={() => props.onChange(props.value + 1)} />
		</div>
	);
};
