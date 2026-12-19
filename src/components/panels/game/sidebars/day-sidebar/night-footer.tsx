import * as stylex from '@stylexjs/stylex';
import { Button } from '../../../../controls/button.tsx';
import { Callout } from '../../../../controls/callout.tsx';
import type { Game } from '../../../../../models/game.ts';
import type { NightDrafts } from '../night-sidebar/night-sidebar.tsx';
import { NightLogic } from '../../../../../logic/night-logic.ts';
import { PhaseLogic } from '../../../../../logic/phase-logic.ts';
import { WinLogic } from '../../../../../logic/win-logic.ts';
import { space } from '../../../../../tokens.stylex.ts';

interface Props {
	game: Game;
	number: number;
	// The night's answers so far, so 'done' agrees with the wakes in the panel
	drafts: NightDrafts;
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
	// Ending the night is the main action only once every wake has been seen to; until then, say which are left
	const notDone = NightLogic.getWakes(props.game).filter(w => !NightLogic.isWakeComplete(props.game, w, props.drafts[ w.key ] ?? NightLogic.createItems(props.game, w)));
	const allDone = notDone.length === 0;

	// A choice that's been entered but not confirmed with Done is the easiest thing to lose by ending the night
	const unconfirmed = notDone.filter(w => {
		const items = props.drafts[ w.key ] ?? NightLogic.createItems(props.game, w);
		const stage = NightLogic.getStages(items).find(s => !NightLogic.isStageDone(props.game, w, s));
		const index = stage ? NightLogic.getStageInfo(items, stage).questionIndex : null;
		const question = index === null ? null : items[ index ];
		return !!stage && !!question && NightLogic.hasAnswer(question) && !NightLogic.isComplete(props.game, w, stage);
	});

	const getNote = () => {
		if (unconfirmed.length > 0) {
			return <Callout type='warning'>{unconfirmed.map(w => w.title).join(', ')}: the choice isn't confirmed yet. Tap Done on that step, or it won't count.</Callout>;
		}
		if (notDone.length > 3) {
			return <Callout type='information'>{notDone.length} wakes still to do</Callout>;
		}
		return <Callout type='information'>Still to do: {notDone.map(w => w.title).join(', ')}</Callout>;
	};

	return (
		<>
			{allDone ? null : getNote()}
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
		</>
	);
};
