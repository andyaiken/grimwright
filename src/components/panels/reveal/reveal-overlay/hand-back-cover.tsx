import * as stylex from '@stylexjs/stylex';
import { Hand } from 'lucide-react';
import { HoldButton } from '../../../controls/hold-button.tsx';
import { palette } from '../../../../tokens.stylex.ts';

interface Props {
	// A line under the heading, eg that everyone now has a character
	note?: string;
	onClose: () => void;
}

const styles = stylex.create({
	cover: {
		margin: 'auto',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: '28px',
		color: '#ffffff',
		textAlign: 'center'
	},
	text: {
		fontSize: '52px',
		fontWeight: '700',
		lineHeight: 1.15
	},
	note: {
		fontSize: '28px',
		fontWeight: '600',
		lineHeight: 1.25
	},
	hint: {
		fontSize: '18px',
		color: palette.textDimmed
	}
});

// The last screen of anything handed to a player: it asks for the iPad back, and only a press and hold closes it,
// like the privacy curtain, so a player's tap can't bring up the grimoire
export const HandBackCover = (props: Props) => {
	return (
		<div {...stylex.props(styles.cover)}>
			<div {...stylex.props(styles.text)}>Pass the iPad back to the Storyteller</div>
			{props.note ? <div {...stylex.props(styles.note)}>{props.note}</div> : null}
			<HoldButton icon={Hand} label='Hold To Close' onHold={props.onClose} />
			<div {...stylex.props(styles.hint)}>Storyteller: press and hold to close</div>
		</div>
	);
};
