import * as stylex from '@stylexjs/stylex';
import { ChevronLeft, ChevronRight, Flame, Moon, Sun, Users } from 'lucide-react';
import { NIGHT_COMMAND_EVENT, type NightCommand } from '../../../../../hooks/use-shortcuts';
import { NightRail, type RailItem } from './night-rail';
import type { Reveal, RevealItem } from '../../../../../models/reveal';
import { palette, space } from '../../../../../tokens.stylex';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../../../../controls/button';
import { Callout } from '../../../../controls/callout';
import type { Game } from '../../../../../models/game';
import { GrimoireViewLogic } from '../../../../../logic/grimoire-view-logic';
import { NightLogic } from '../../../../../logic/night-logic';
import { RevealLogic } from '../../../../../logic/reveal-logic';
import type { SeatPick } from '../../../../../models/seat-pick';
import { Spacer } from '../../../../controls/spacer';
import { Text } from '../../../../controls/text';
import type { Wake } from '../../../../../logic/night-logic';
import { WakePanel } from './wake-panel.tsx';

export type NightDrafts = Record<string, (RevealItem | null)[]>;

interface Props {
	game: Game;
	drafts: NightDrafts;
	onDraftsChange: (drafts: NightDrafts) => void;
	onChange: (game: Game) => void;
	onShowReveal: (reveal: Reveal) => void;
	onHighlightPlayersChange: (playerIDs: string[]) => void;
	// A player's choice being made by tapping seats on the circle
	onSeatPickChange: (pick: SeatPick | null) => void;
}

const styles = stylex.create({
	nightSidebar: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.md
	},
	// Back and Next stay in the same place however long the step is
	navigation: {
		position: 'sticky',
		bottom: `calc(-1 * ${space.md})`,
		zIndex: 2,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: space.sm,
		// Cancels the scrolling panel's padding, so the bar runs edge to edge
		margin: `0 calc(-1 * ${space.md}) calc(-1 * ${space.md})`,
		padding: space.md,
		backgroundColor: palette.backgroundDark,
		borderTopWidth: '1px',
		borderTopStyle: 'solid',
		borderTopColor: palette.controlBorder
	}
});

export const NightSidebar = (props: Props) => {
	const [ selectedKey, setSelectedKey ] = useState<string | null>(null);

	const wakes = NightLogic.getWakes(props.game);
	const getItems = (wake: Wake) => props.drafts[ wake.key ] ?? NightLogic.createItems(props.game, wake);
	const isComplete = (wake: Wake) => NightLogic.isWakeComplete(props.game, wake, getItems(wake));

	// A wake the Storyteller picked stays picked until it's finished; then the night moves on to the next one not done
	// (after it, so jumping ahead keeps going forward), or stays put if there are none.
	// One that was already done when picked (eg going Back to check it) stays until they move.
	const pinned = selectedKey === null ? null : (wakes.find(w => w.key === selectedKey) ?? null);
	const pinnedComplete = pinned ? isComplete(pinned) : false;
	const [ pinState, setPinState ] = useState({ key: selectedKey, complete: pinnedComplete });
	if ((pinState.key !== selectedKey) || (pinState.complete !== pinnedComplete)) {
		setPinState({ key: selectedKey, complete: pinnedComplete });
		if (pinned && (pinState.key === selectedKey) && !pinState.complete && pinnedComplete) {
			const from = wakes.indexOf(pinned);
			const next = [ ...wakes.slice(from + 1), ...wakes.slice(0, from) ].find(w => !isComplete(w));
			if (next) {
				setSelectedKey(next.key);
			}
		}
	}

	// Until the Storyteller picks one, show the first wake that isn't done yet
	const selected = NightLogic.getSelectedWake(props.game, wakes, selectedKey, getItems);
	const selectedIndex = selected ? wakes.indexOf(selected) : -1;
	const playerIDsKey = JSON.stringify(selected?.players.map(player => player.id) ?? []);

	const { onHighlightPlayersChange, onSeatPickChange } = props;
	useEffect(() => {
		onHighlightPlayersChange(JSON.parse(playerIDsKey) as string[]);
		return () => onHighlightPlayersChange([]);
	}, [ playerIDsKey, onHighlightPlayersChange ]);

	// Choices are usually filled in after the prompt has been shown; keep the records of answered steps up to date
	const changeAnswer = (wake: Wake, items: (RevealItem | null)[], index: number, item: RevealItem) => {
		const updated = items.map((current, i) => i === index ? item : current);
		props.onDraftsChange({ ...props.drafts, [ wake.key ]: updated });
		props.onChange(NightLogic.recordAnswer(props.game, wake, updated, index));
	};

	// Finishes an answer: what follows from it is worked out, and any reminder it places waits to be placed or skipped
	const doneAnswer = (wake: Wake, items: (RevealItem | null)[], index: number, item: RevealItem) => {
		if (NightLogic.hasOutcomeToApply(wake, index, item)) {
			setSelectedKey(wake.key);
		}
		// Answers that depend on this choice (eg the Fortune Teller's yes or no) can now be worked out
		const answered = items.map((current, i) => i === index ? item : current);
		props.onDraftsChange({ ...props.drafts, [ wake.key ]: NightLogic.fillChosenAnswers(props.game, wake, answered, index) });
		// A no to 'Do you want to use your ability?' skips the rest of the wake
		props.onChange(NightLogic.applyGate(NightLogic.completeAnswer(props.game, wake, item, index), wake, answered, index));
	};

	// While the selected wake is waiting for a player's choice of players, it's made by tapping their seats,
	// straight away: the player often points before the prompt is shown, if it's shown at all
	const pick = (() => {
		if (!selected) {
			return null;
		}
		const items = getItems(selected);
		const stage = NightLogic.getStages(items).find(st => !NightLogic.isComplete(props.game, selected, st));
		if (stage) {
			const { questionIndex } = NightLogic.getStageInfo(items, stage);
			const question = questionIndex === null ? null : items[ questionIndex ];
			if ((questionIndex !== null) && (question?.content.type === 'choose_players')) {
				const content = question.content;
				return {
					wake: selected,
					items: items,
					stage: stage,
					started: NightLogic.isStarted(props.game, selected, stage),
					index: questionIndex,
					item: question,
					pickedIDs: content.playerIDs,
					availableIDs: RevealLogic.getChoosablePlayers(props.game, content.restrictions, selected.playerID).map(p => p.id),
					max: content.max
				};
			}
		}
		return null;
	})();

	// A reminder the selected wake's answer places, waiting to be placed or skipped (eg the Poisoner's Poisoned).
	// It's offered with the player's choice as its target, up top where the eye already is; changing who is done in the wake.
	// Kills and character changes are left to the wake, where their warnings are.
	const waiting = (() => {
		if (!selected) {
			return null;
		}
		const items = getItems(selected);
		for (const stage of NightLogic.getStages(items)) {
			const { questionIndex } = NightLogic.getStageInfo(items, stage);
			if ((questionIndex === null) || !NightLogic.isComplete(props.game, selected, stage) || NightLogic.isStageDone(props.game, selected, stage)) {
				continue;
			}
			const choice = NightLogic.getChoiceOutcome(props.game, selected, questionIndex);
			if (!choice || (choice.outcome.action !== 'place') || (choice.inOrder.length > 0) || NightLogic.getCharacterChange(props.game, selected, questionIndex)) {
				return null;
			}
			const targetIDs = NightLogic.getOutcomeTargets(props.game, 'place').map(p => p.id);
			const playerIDs = NightLogic.getChosenForOutcome(props.game, items[ questionIndex ]).filter(id => targetIDs.includes(id));
			if (!NightLogic.isOutcomeSelectionValid(choice.modifier, playerIDs, choice.inOrder)) {
				return null;
			}
			return { wake: selected, index: questionIndex, label: choice.modifier.label, playerIDs: playerIDs };
		}
		return null;
	})();

	// The latest handler, so the one given to the circle never goes stale
	const pickRef = useRef<(id: string) => void>(() => null);
	pickRef.current = (id: string) => {
		if (!pick || !pick.availableIDs.includes(id) || (pick.item.content.type !== 'choose_players')) {
			return;
		}
		const current = pick.item.content.playerIDs;
		let playerIDs: string[];
		if (current.includes(id)) {
			playerIDs = current.filter(p => p !== id);
		} else if (pick.max === 1) {
			playerIDs = [ id ];
		} else if (current.length < pick.max) {
			playerIDs = [ ...current, id ];
		} else {
			return;
		}
		const item = { ...pick.item, content: { ...pick.item.content, playerIDs: playerIDs } };
		if (pick.started) {
			changeAnswer(pick.wake, pick.items, pick.index, item);
		} else {
			// The first tap starts the stage, as Show would without the reveal, so the answer can be finished with Done.
			// It counts as shown, not ignored, so the choice is kept for the rules that look back at it (eg the Exorcist's)
			const updated = pick.items.map((current, i) => i === pick.index ? item : current);
			props.onDraftsChange({ ...props.drafts, [ pick.wake.key ]: updated });
			props.onChange(NightLogic.recordShown(props.game, pick.wake, updated, pick.stage));
		}
	};

	const pickKey = pick ? JSON.stringify([ pick.wake.key, pick.index, pick.pickedIDs, pick.availableIDs ]) : '';
	useEffect(() => {
		if (!pickKey) {
			onSeatPickChange(null);
			return;
		}
		const [ , , pickedIDs, availableIDs ] = JSON.parse(pickKey) as [ string, number, string[], string[] ];
		onSeatPickChange({ pickedIDs, availableIDs, onPick: id => pickRef.current(id) });
	}, [ pickKey, onSeatPickChange ]);

	useEffect(() => () => onSeatPickChange(null), [ onSeatPickChange ]);

	const nameList = (ids: string[]) => props.game.players.filter(p => ids.includes(p.id)).map(p => p.name).join(', ');

	const monograms = useMemo(() => GrimoireViewLogic.getMonograms(props.game), [ props.game ]);
	const getRailItem = (w: Wake): RailItem => {
		const icons: Record<string, RailItem[ 'icon' ]> = { 'Dusk': Moon, 'Dawn': Sun, 'Minion info': Users, 'Demon info': Flame };
		return {
			id: w.key,
			monogram: w.character ? (monograms.get(w.character.id) ?? w.character.name.slice(0, 2)) : null,
			icon: w.character ? null : (icons[ w.title ] ?? Users),
			role: w.character?.role ?? null,
			title: w.title,
			detail: w.players.map(p => p.name).join(', '),
			complete: isComplete(w)
		};
	};

	// Shows (and records) the steps at these indices
	const showStage = (wake: Wake, items: (RevealItem | null)[], indices: number[]) => {
		const toShow = NightLogic.getItemsToShow(items, indices);
		if (toShow.length > 0) {
			// A group wake with only one player (eg the Demon's info) still has a viewer to orient maps to
			props.onShowReveal({ items: toShow, playerID: wake.playerID ?? (wake.players.length === 1 ? wake.players[ 0 ].id : null) });
		}
		props.onChange(NightLogic.recordShown(props.game, wake, items, indices));
	};

	const goTo = (offset: number) => {
		const target = wakes[ selectedIndex + offset ];
		if (target) {
			setSelectedKey(target.key);
		}
	};

	// Keyboard shortcuts: arrows step through the night, space shows the current step
	const commandRef = useRef<(command: NightCommand) => void>(() => null);
	commandRef.current = (command: NightCommand) => {
		if (command === 'next') {
			goTo(1);
		} else if (command === 'previous') {
			goTo(-1);
		} else if (selected) {
			const items = getItems(selected);
			const stage = NightLogic.getStages(items).find(st => !NightLogic.isComplete(props.game, selected, st));
			if (stage) {
				showStage(selected, items, stage);
			}
		}
	};
	useEffect(() => {
		const listener = (e: Event) => commandRef.current((e as CustomEvent<NightCommand>).detail);
		window.addEventListener(NIGHT_COMMAND_EVENT, listener);
		return () => window.removeEventListener(NIGHT_COMMAND_EVENT, listener);
	}, []);

	// A sideways swipe across the step moves back or on; the buttons stay for anyone who prefers them
	const swipe = useRef<{ x: number, y: number } | null>(null);

	const getWake = (wake: Wake) => {
		const items = getItems(wake);
		return (
			<WakePanel
				key={wake.key}
				game={props.game}
				wake={wake}
				items={items}
				onItemsChange={updated => {
					props.onDraftsChange({ ...props.drafts, [ wake.key ]: updated });
					// Choices are usually filled in after the prompt has been shown; keep the records of shown stages up to date
					const shownIndices = NightLogic.getShownIndices(props.game, wake, updated);
					if (shownIndices.length > 0) {
						props.onChange(NightLogic.recordShown(props.game, wake, updated, shownIndices));
					}
				}}
				onShow={indices => showStage(wake, items, indices)}
				onIgnore={indices => props.onChange(NightLogic.recordIgnored(props.game, wake, items, indices))}
				onAnswerChange={(index, item) => changeAnswer(wake, items, index, item)}
				onAnswerDone={(index, item) => doneAnswer(wake, items, index, item)}
				onApplyOutcome={(index, playerIDs) => props.onChange(NightLogic.applyChoiceOutcome(props.game, wake, index, playerIDs))}
				onSkipOutcome={index => props.onChange(NightLogic.skipChoiceOutcome(props.game, wake, index))}
				onApplyChange={index => props.onChange(NightLogic.applyCharacterChange(props.game, wake, index))}
				outcomeOfferedAbove={waiting && (waiting.wake.key === wake.key) ? waiting.index : null}
			/>
		);
	};

	return (
		<div {...stylex.props(styles.nightSidebar)}>
			<Text type='h2'>Night {NightLogic.getNightNumber(props.game)}</Text>
			{
				wakes.length === 0 ?
					<Callout type='information'>No-one is due to wake tonight.</Callout>
					:
					null
			}
			<NightRail
				items={wakes.map(getRailItem)}
				selectedID={selected?.key ?? null}
				onSelect={setSelectedKey}
			/>
			{
				// Once every pick is made, the answer is offered as ready, here where the eye already is; it's still the Storyteller's tap
				pick && pick.started && NightLogic.isAnswerFull(pick.item) ?
					<Callout type='information'>
						<Spacer>
							<Text>{pick.wake.players.map(p => p.name).join(', ')} chose {nameList(pick.pickedIDs)}. Tap a seat to change it.</Text>
							<Button type='primary' block={true} label='Done' onClick={() => doneAnswer(pick.wake, pick.items, pick.index, pick.item)} />
						</Spacer>
					</Callout>
					: pick ?
						<Callout type='information'>Tap the seats {pick.wake.players.map(p => p.name).join(', ')} chose{pick.max > 1 ? ` (up to ${pick.max})` : ''}; tap again to un-pick.</Callout>
						: waiting ?
							<Callout type='information'>
								<Spacer>
									<Text>{waiting.wake.players.map(p => p.name).join(', ')} chose {nameList(waiting.playerIDs)}.</Text>
									<Spacer orientation='horizontal'>
										<Button type='primary' label={`Place ${waiting.label} On ${nameList(waiting.playerIDs)}`} onClick={() => props.onChange(NightLogic.applyChoiceOutcome(props.game, waiting.wake, waiting.index, waiting.playerIDs))} />
										<Button label='Skip' onClick={() => props.onChange(NightLogic.skipChoiceOutcome(props.game, waiting.wake, waiting.index))} />
									</Spacer>
								</Spacer>
							</Callout>
							: null
			}
			<div
				onPointerDown={e => {
					swipe.current = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY } : null;
				}}
				onPointerUp={e => {
					const start = swipe.current;
					swipe.current = null;
					if (!start) {
						return;
					}
					const dx = e.clientX - start.x;
					const dy = e.clientY - start.y;
					if ((Math.abs(dx) > 80) && (Math.abs(dy) < Math.abs(dx) / 2)) {
						goTo(dx < 0 ? 1 : -1);
					}
				}}
			>
				{selected ? getWake(selected) : null}
			</div>
			<div {...stylex.props(styles.navigation)}>
				<Button icon={ChevronLeft} label='Back' disabled={selectedIndex <= 0} onClick={() => goTo(-1)} />
				<Button
					type={selected && isComplete(selected) && wakes.some(w => !isComplete(w)) ? 'primary' : 'default'}
					icon={ChevronRight}
					label='Next'
					disabled={(selectedIndex < 0) || (selectedIndex >= wakes.length - 1)}
					onClick={() => goTo(1)}
				/>
			</div>
		</div>
	);
};
