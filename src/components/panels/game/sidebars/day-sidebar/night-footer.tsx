import * as stylex from '@stylexjs/stylex';
import { Button } from '../../../../controls/button.tsx';
import type { Game } from '../../../../../models/game.ts';
import { NightLogic } from '../../../../../logic/night-logic.ts';
import { PhaseLogic } from '../../../../../logic/phase-logic.ts';
import { WinLogic } from '../../../../../logic/win-logic.ts';
import { space } from '../../../../../tokens.stylex.ts';

interface Props {
	game: Game;
	number: number;
	suggestion: ReturnType<typeof WinLogic.getSuggestedResult>;
	onChange: (game: Game) => void;
	onOpenRevealBuilder: () => void;
}

const styles = stylex.create({
	actions: {
		display: 'flex',
		alignItems: 'center',
		gap: space.sm
	},
	endButton: {
		flex: '1 1 0%',
		minWidth: 0
	}
});

export const NightFooter = (props: Props) => {
	// Ending the night is the main action only once every wake has been seen to
	const allDone = NightLogic.getWakes(props.game).every(w => NightLogic.isWakeComplete(props.game, w, NightLogic.createItems(props.game, w)));

	return (
		<div {...stylex.props(styles.actions)}>
			<Button label='Reveal' onClick={props.onOpenRevealBuilder} />
			<div {...stylex.props(styles.endButton)}>
				<Button
					type={props.suggestion || !allDone ? 'default' : 'primary'}
					block={true}
					label={`End Night ${props.number}`}
					onClick={() => props.onChange(PhaseLogic.endNight(props.game))}
				/>
			</div>
		</div>
	);
};
