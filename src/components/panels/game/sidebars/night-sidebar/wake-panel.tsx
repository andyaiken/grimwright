import * as stylex from '@stylexjs/stylex';
import { Fragment, type ReactNode, useEffect, useRef } from 'react';
import { AnswerLogic } from '../../../../../logic/answer-logic.ts';
import { Button } from '../../../../controls/button.tsx';
import { Callout } from '../../../../controls/callout.tsx';
import { CharacterLogic } from '../../../../../logic/character-logic.ts';
import { Divider } from '../../../../controls/divider.tsx';
import { Expander } from '../../../../controls/expander.tsx';
import type { Game } from '../../../../../models/game.ts';
import { Group } from '../../../../controls/group.tsx';
import { NightLogic } from '../../../../../logic/night-logic.ts';
import type { RevealItem } from '../../../../../models/reveal.ts';
import { RevealItemEditor } from '../../../reveal/reveal-item-editor.tsx';
import { ShowPlayerType } from '../../../../../enums/show-player-type.ts';
import { Spacer } from '../../../../controls/spacer.tsx';
import { Sparkles } from 'lucide-react';
import { Tag } from '../../../../controls/tag.tsx';
import { Text } from '../../../../controls/text.tsx';
import type { Wake } from '../../../../../logic/night-logic.ts';
import { WakeCharacterChangeOutcome } from './wake-character-change-outcome.tsx';
import { WakeChoiceOutcome } from './wake-choice-outcome.tsx';
import { WarningLogic } from '../../../../../logic/warning-logic.ts';
import { styles } from './wake-panel.styles.ts';

interface Props {
	game: Game;
	wake: Wake;
	items: (RevealItem | null)[];
	onItemsChange: (items: (RevealItem | null)[]) => void;
	// Shows (and records) the steps at these indices
	onShow: (indices: number[]) => void;
	onIgnore: (indices: number[]) => void;
	onAnswerChange: (index: number, item: RevealItem) => void;
	onAnswerDone: (index: number, item: RevealItem) => void;
	onApplyOutcome: (index: number, playerIDs: string[]) => void;
	onSkipOutcome: (index: number) => void;
	onApplyChange: (index: number) => void;
}

export const WakePanel = (props: Props) => {
	const stages = NightLogic.getStages(props.items);
	const allComplete = NightLogic.isWakeComplete(props.game, props.wake, props.items);
	const allShown = NightLogic.isWakeShown(props.game, props.wake, props.items);

	// When a stage is done, the next one is brought into view, so the focus stays on what needs doing next;
	// not when the wake first opens, so its ability text stays in view
	const currentStage = stages.findIndex(stage => !NightLogic.isStageDone(props.game, props.wake, stage));
	const stageRefs = useRef(new Map<number, HTMLDivElement>());
	const previousStage = useRef(currentStage);
	useEffect(() => {
		if ((currentStage !== previousStage.current) && (currentStage !== -1)) {
			const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			stageRefs.current.get(currentStage)?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
		}
		previousStage.current = currentStage;
	}, [ currentStage ]);
	const setStageRef = (index: number) => (element: HTMLDivElement | null) => {
		if (element) {
			stageRefs.current.set(index, element);
		} else {
			stageRefs.current.delete(index);
		}
	};

	// Players picked in this wake who might register as something else (eg the Recluse as a Minion)
	const pickedIDs = NightLogic.getPickedPlayerIDs(props.items);

	// The true answer worked out from the grimoire, how it was reached, and any reason to give a different one
	const getWorkedAnswer = (index: number) => {
		const item = props.items[ index ];
		const answer = item ? AnswerLogic.workOut(props.game, props.wake, props.items, index) : null;
		if (!item || !answer) {
			return null;
		}

		const matches = AnswerLogic.matches(item, answer);
		const ownWarnings = props.wake.players.flatMap(p => WarningLogic.getWarnings(props.game, p));
		const otherCautions = answer.cautions.filter(c => !ownWarnings.includes(c));
		return (
			<div {...stylex.props(styles.worked)}>
				<div {...stylex.props(styles.workedHeader)}>
					<div>
						<Text type='dimmed'>Worked out from the grimoire</Text>
						<div {...stylex.props(styles.workedValue)}>{AnswerLogic.describeAnswer(answer, id => CharacterLogic.getCharacter(id).name)}</div>
					</div>
					{
						!AnswerLogic.canApply(answer) ?
							null
							: matches ?
								<Tag>Filled in</Tag>
								: <Button icon={Sparkles} label='Use This Answer' onClick={() => props.onItemsChange(props.items.map((i, n) => (n === index) && i ? AnswerLogic.apply(i, answer) : i))} />
					}
				</div>
				<ul {...stylex.props(styles.working)}>
					{answer.working.map(w => <li key={w}>{w}</li>)}
				</ul>
				{
					// Warnings about the waking player are already shown at the top of the wake, so only point to them here
					ownWarnings.length > 0 ?
						<Text type='dimmed'>Not filled in automatically, because of the warning above.</Text>
						: null
				}
				{otherCautions.map(c => <Callout key={c} type='warning'>{c} You can give a different answer.</Callout>)}
			</div>
		);
	};

	// One step's content; a stage's steps share one card, since they're shown together
	const getStep = (index: number, actions: ReactNode) => {
		const step = props.wake.steps[ index ];
		const item = props.items[ index ];
		return (
			<Fragment key={step.id}>
				<Spacer>
					{step.note ? <Text type='h3'>{step.note}</Text> : null}
					{
						step.type === ShowPlayerType.StorytellerAction ?
							<Text>{step.data.action || step.text}</Text>
							: null
					}
					{
						item ?
							<RevealItemEditor
								game={props.game}
								item={item}
								ownerID={props.wake.playerID}
								part={NightLogic.isQuestion(item) ? 'prompt' : 'all'}
								onChange={updated => props.onItemsChange(props.items.map((i, n) => n === index ? updated : i))}
							/>
							: null
					}
					{getWorkedAnswer(index)}
					{actions}
				</Spacer>
			</Fragment>
		);
	};

	// What an item showed or what was answered, in a few words; null if there's nothing worth repeating
	const describeContent = (item: RevealItem | null): string | null => {
		const players = (ids: string[]) => props.game.players.filter(p => ids.includes(p.id)).map(p => p.name).join(', ');
		const characters = (ids: string[]) => ids.map(id => CharacterLogic.getCharacter(id).name).join(', ');
		switch (item?.content.type) {
			case 'players':
			case 'choose_players':
				return players(item.content.playerIDs) || null;
			case 'characters':
			case 'choose_characters':
				return characters(item.content.characterIDs) || null;
			case 'you_are':
				return [ item.content.characterID ? characters([ item.content.characterID ]) : null, item.content.alignment ].filter(x => x).join(', ') || null;
			case 'role':
				return item.content.role;
			case 'alignment':
				return item.content.alignment;
			case 'number':
				return `${item.content.value}`;
			case 'yes_no':
			case 'choose_yes_no':
				return item.content.value === null ? null : (item.content.value ? 'Yes' : 'No');
			default:
				return null;
		}
	};

	// A done stage folds away to one line: what it was, and what happened,
	// eg 'Choose a player · Shown · Ada' or 'The Demon is one of these players · Shown · Ada, Cora'
	const getStageSummary = (stage: number[], shown: boolean, started: boolean) => {
		// Named by its question, or else by everything it shows, eg 'These are your Minions; these characters are not in play'.
		// When there's more than one part, each is named by its heading if it has one, as its text may be half a sentence
		// (eg the Washerwoman's 'One of these players is the', then 'these players': 'The Townsfolk; the two players')
		const questionIndex = stage.find(i => NightLogic.isQuestion(props.items[ i ]));
		const parts = questionIndex !== undefined ? [ questionIndex ] : stage.filter(i => props.items[ i ] !== null);
		const labelOf = (index: number) => {
			const step = props.wake.steps[ index ];
			const text = props.items[ index ]?.text || step.text || (step.type === ShowPlayerType.StorytellerAction ? step.data.action : '') || '';
			return ((parts.length > 1) && step.note) || text;
		};
		const labels = parts
			.map(labelOf)
			.filter((text, n, all) => (text !== '') && (all.indexOf(text) === n));
		const label = labels.length > 0
			? labels.map((text, n) => n === 0 ? text : text.charAt(0).toLowerCase() + text.slice(1)).join('; ')
			: (labelOf(stage[ 0 ]) || 'Step');

		// A question's answer; or, if the stage was shown, what it showed (an ignored stage showed nothing)
		const values = questionIndex !== undefined
			? [ describeContent(props.items[ questionIndex ]) ]
			: (shown ? stage.map(i => describeContent(props.items[ i ])) : []);

		const status = NightLogic.isSkipped(props.game, props.wake, stage) ? 'Not used' : (shown ? 'Shown' : (started ? 'Ignored' : 'Done'));
		return { label: label, secondary: [ status, ...values ].filter(x => x).join(' · ') };
	};

	// Each stage is shown on its own, so the player can answer before the next part;
	// once it's done (answered, and any reminder it places placed or skipped) it folds away, keeping the focus on what's next
	const getStage = (stage: number[], stageIndex: number) => {
		const shown = NightLogic.isShown(props.game, props.wake, stage);
		const started = NightLogic.isStarted(props.game, props.wake, stage);
		const complete = NightLogic.isComplete(props.game, props.wake, stage);
		const { hasAnythingToShow, questionIndex } = NightLogic.getStageInfo(props.items, stage);
		const question = questionIndex === null ? null : props.items[ questionIndex ];

		// A question's answer can be entered here (eg when the player points), or on the reveal screen with Show;
		// before the stage is started it's only a draft, and once it's started, it's kept in the night's record
		const answerEditor = question && (questionIndex !== null) ?
			<RevealItemEditor
				// Each question starts afresh
				key={questionIndex}
				game={props.game}
				item={question}
				ownerID={props.wake.playerID}
				part='answer'
				onChange={updated => started ? props.onAnswerChange(questionIndex, updated) : props.onItemsChange(props.items.map((i, n) => n === questionIndex ? updated : i))}
			/>
			: null;

		// The buttons act on the whole stage, so they sit at the end of its last step.
		// A question is either shown (and answered on the reveal screen), or answered here with Done; with no answer, Skip ignores it
		const getQuestionButtons = (item: RevealItem, index: number) => {
			const answered = NightLogic.hasAnswer(item);
			const ready = answered && NightLogic.isAnswerValid(item);
			return (
				<>
					<Button type={!ready && !complete ? 'primary' : 'default'} label={shown ? 'Show Again' : 'Show'} onClick={() => props.onShow(stage)} />
					<Button
						type={ready && !complete ? 'primary' : 'default'}
						label={answered ? 'Done' : 'Skip'}
						disabled={complete || (answered && !ready)}
						onClick={() => props.onAnswerDone(index, item)}
					/>
				</>
			);
		};
		const actions = (
			<Spacer>
				{answerEditor}
				<Spacer orientation='horizontal'>
					{
						question && (questionIndex !== null) ?
							getQuestionButtons(question, questionIndex)
							: hasAnythingToShow ?
								<>
									<Button type={started ? 'default' : 'primary'} label={shown ? 'Show Again' : 'Show'} onClick={() => props.onShow(stage)} />
									<Button label={started && !shown ? 'Ignored' : 'Ignore'} disabled={started && !shown} onClick={() => props.onIgnore(stage)} />
								</>
								: <Button label='Done' disabled={complete} onClick={() => props.onShow(stage)} />
					}
				</Spacer>
			</Spacer>
		);

		// The prompt, its answer, and what to do with them
		const body = (
			<div {...stylex.props(styles.stage)}>
				<Group>
					<Spacer>
						{
							stage.map((index, n) => [
								n > 0 ? <Divider key={`divider-${index}`} /> : null,
								getStep(index, n === stage.length - 1 ? actions : null)
							])
						}
					</Spacer>
				</Group>
			</div>
		);

		// A change of character the answer leads to, eg the Pit-Hag's
		const change = complete && questionIndex !== null && NightLogic.getCharacterChange(props.game, props.wake, questionIndex) ?
			<WakeCharacterChangeOutcome
				key={`change-${questionIndex}`}
				game={props.game}
				wake={props.wake}
				index={questionIndex}
				focus={!NightLogic.isStageDone(props.game, props.wake, stage)}
				onApply={() => props.onApplyChange(questionIndex)}
				onSkip={() => props.onSkipOutcome(questionIndex)}
			/>
			: null;

		// What the answer leads to, eg placing the Cerenovus' Mad reminder on the player they chose
		const reminder = (
			complete && question && NightLogic.hasAnswer(question) && questionIndex !== null ?
				<WakeChoiceOutcome
					key={`${questionIndex}-${JSON.stringify(NightLogic.getChosenForOutcome(props.game, question))}`}
					game={props.game}
					wake={props.wake}
					index={questionIndex}
					chosenIDs={NightLogic.getChosenForOutcome(props.game, question)}
					focus={!NightLogic.isStageDone(props.game, props.wake, stage)}
					onApply={ids => props.onApplyOutcome(questionIndex, ids)}
					onSkip={() => props.onSkipOutcome(questionIndex)}
				/>
				: null
		);
		const outcome = change ?? reminder;

		// Once answered, the prompt and answer fold away, leaving any outcome still to apply in view;
		// once that's placed or skipped too, the whole stage folds away
		if (complete) {
			const summary = getStageSummary(stage, shown, started);
			const done = NightLogic.isStageDone(props.game, props.wake, stage);
			return (
				<div key={`complete-${stageIndex}`} {...stylex.props(styles.stage)}>
					<Expander key={done ? 'done' : 'answered'} label={summary.label} secondary={summary.secondary}>
						<div {...stylex.props(styles.stage)}>
							{body}
							{done ? outcome : null}
						</div>
					</Expander>
					{done ? null : outcome}
				</div>
			);
		}
		return <div key={`open-${stageIndex}`} ref={setStageRef(stageIndex)} {...stylex.props(styles.scrollTarget)}>{body}</div>;
	};

	return (
		<div {...stylex.props(styles.wakePanel)}>
			<div {...stylex.props(styles.header)}>
				<Text type='h3'>{props.wake.title}</Text>
				{props.wake.players.length > 0 ? <Text type='dimmed'>{props.wake.players.map(p => p.name).join(', ')}</Text> : null}
				{allComplete ? <Tag>{allShown ? 'Shown' : 'Done'}</Tag> : null}
			</div>
			{props.wake.character ? <Text>{props.wake.character.ability}</Text> : null}
			<Spacer>
				{
					props.wake.players
						.flatMap(player => {
							const list = WarningLogic.getWarnings(props.game, player);
							return props.wake.players.length > 1 ? list.map(w => `${player.name}: ${w}`) : list;
						})
						.map(w => <Callout key={w} type='warning'><Text>{w}</Text></Callout>)
				}
			</Spacer>
			{stages.map(getStage)}
			<Spacer>
				{
					WarningLogic.getRegistrationNotes(props.game, pickedIDs)
						.map((note, n) => <Callout key={n} type='information'><Text>{note}</Text></Callout>)
				}
			</Spacer>
		</div>
	);
};
