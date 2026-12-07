import * as stylex from '@stylexjs/stylex';
import type { ChoiceRestriction, ShowPlayer } from '../../../models/show-player.ts';
import type { Character } from '../../../models/character.ts';
import { Chips } from '../../controls/chips.tsx';
import { Field } from './field.tsx';
import { FieldRow } from './field-row.tsx';
import { GameLogic } from '../../../logic/game-logic.ts';
import { HomebrewCharacterLogic } from '../../../logic/homebrew-character-logic.ts';
import { HomebrewEditorLogic } from '../../../logic/homebrew-editor-logic.ts';
import { InPlayChoice } from './in-play-choice.tsx';
import { Multiline } from '../../controls/multiline.tsx';
import { PickerButton } from '../../controls/picker-button.tsx';
import { RoleType } from '../../../enums/role-type.ts';
import { Segmented } from '../../controls/segmented.tsx';
import { ShowPlayerType } from '../../../enums/show-player-type.ts';
import { Stepper } from '../../controls/stepper.tsx';
import { TextBox } from '../../controls/textbox.tsx';
import { Toggle } from '../../controls/toggle.tsx';
import { TypeChips } from './type-chips.tsx';
import { Utility } from '../../../utils/utility.ts';

const styles = stylex.create({
	wide: {
		flex: '2 1 240px'
	},
	narrow: {
		flex: '1 1 200px'
	}
});

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// Stands for the character a reminder belongs to among the reminders a step can be filled in from
const ownerID = '__owner';

interface Props {
	character: Character;
	// Whether this is a step a reminder wakes someone for, so it can be filled in from the character it belongs to
	reminderWake?: boolean;
	step: ShowPlayer;
	onChange: (step: ShowPlayer) => void;
}

export const StepEditor = (props: Props) => {
	const step = props.step;
	const reminders = HomebrewCharacterLogic.getReminders(props.character);
	const reminderOptions = reminders.map(r => ({ id: r.id, label: r.label || 'Untitled reminder' }));
	// Text can only be filled in from a reminder that has secret text
	const secretOptions = reminders.filter(r => GameLogic.getSecretEffects(r).length > 0).map(r => ({ id: r.id, label: r.label || 'Untitled reminder' }));
	// A choice can only place a reminder that goes on another player
	const outcomeOptions = reminders.filter(r => r.data.type === 'assigned').map(r => ({ id: r.id, label: r.label || 'Untitled reminder' }));
	// For a reminder's wake: the character the reminder belongs to, or its player
	const ownerOptions = props.reminderWake ? [ { id: ownerID, label: HomebrewEditorLogic.ownerLabel(props.character) } ] : [];
	const update = (changes: Partial<ShowPlayer>) => props.onChange({ ...step, ...changes } as ShowPlayer);

	// The answer the app can work out from the grimoire, for steps that have one
	const getAnswer = () => {
		if ((step.type !== ShowPlayerType.Prompt) && (step.type !== ShowPlayerType.Character) && (step.type !== ShowPlayerType.YesNo) && (step.type !== ShowPlayerType.Number) && (step.type !== ShowPlayerType.Alignment)) {
			return null;
		}
		const rule = step.data?.answer ?? null;
		const setRule = (answer: typeof rule) => update({ data: { ...(step.data ?? {}), answer: answer } } as Partial<ShowPlayer>);
		return (
			<FieldRow>
				<Field label='Work out the answer' hint='Filled in from the grimoire, for you to check'>
					<PickerButton
						label={rule ? capitalise(HomebrewEditorLogic.getAnswerLabel(rule.type)) : 'You choose it'}
						title='Work out the answer'
						options={[ { id: 'none', label: 'You choose it' }, ...HomebrewEditorLogic.getAnswerRuleTypes(step.type).map(t => ({ id: t, label: capitalise(HomebrewEditorLogic.getAnswerLabel(t)) })) ]}
						selectedID={rule?.type ?? 'none'}
						onChange={id => setRule(id === 'none' ? null : HomebrewEditorLogic.createAnswerRule(id as Parameters<typeof HomebrewEditorLogic.createAnswerRule>[ 0 ]))}
					/>
				</Field>
				{
					rule && ('role' in rule) ?
						<Field label='Character type'>
							<Segmented
								options={[ RoleType.Townsfolk, RoleType.Outsider, RoleType.Minion, RoleType.Demon ].map(r => ({ id: r, label: r }))}
								selectedID={rule.role}
								onChange={id => setRule({ ...rule, role: id as RoleType })}
							/>
						</Field>
						: null
				}
				{
					rule?.type === 'reminder_count' ?
						<Field label='Reminder' hint={reminders.length > 0 ? 'Counts the players who have it' : 'Add a reminder to count'}>
							<PickerButton
								label={reminders.find(r => r.id === rule.modifierID)?.label || 'Choose a reminder'}
								title='Reminder'
								options={reminders.map(r => ({ id: r.id, label: r.label || 'Untitled reminder' }))}
								selectedID={rule.modifierID}
								onChange={id => setRule({ ...rule, modifierID: id })}
							/>
						</Field>
						: null
				}
			</FieldRow>
		);
	};

	const getDetails = () => {
		switch (step.type) {
			case ShowPlayerType.Prompt:
				return (
					<>
						<Field label='Fill in from a reminder' hint={secretOptions.length > 0 ? 'Adds the secret text chosen on it, eg the secret word' : 'Needs a reminder with a secret text effect'}>
							<PickerButton
								label={secretOptions.find(r => r.id === step.data?.fromReminder)?.label ?? 'None'}
								title='Fill in from a reminder'
								options={[ { id: 'none', label: 'None' }, ...secretOptions ]}
								selectedID={step.data?.fromReminder ?? 'none'}
								onChange={id => {
									const answer = step.data?.answer ?? null;
									const data = { ...(id === 'none' ? {} : { fromReminder: id }), ...(answer ? { answer: answer } : {}) };
									update({ data: Object.keys(data).length > 0 ? data : null });
								}}
							/>
						</Field>
						{getAnswer()}
					</>
				);
			case ShowPlayerType.YouAre:
				return <Toggle label='Include their alignment' checked={step.data.includeAlignment} onChange={value => update({ data: { includeAlignment: value } })} />;
			case ShowPlayerType.Character:
				return (
					<>
						<Field label='Fill in from a reminder' hint='The character of the player holding it'>
							<PickerButton
								label={[ ...ownerOptions, ...reminderOptions ].find(r => r.id === (step.data.fromOwner ? ownerID : step.data.fromReminder))?.label ?? 'None'}
								title='Fill in from a reminder'
								options={[ { id: 'none', label: 'None' }, ...ownerOptions, ...reminderOptions ]}
								selectedID={step.data.fromOwner ? ownerID : (step.data.fromReminder ?? 'none')}
								onChange={id => {
									const { fromOwner: _, ...data } = step.data;
									update({ data: id === ownerID ? { ...data, fromReminder: null, fromOwner: true } : { ...data, fromReminder: id === 'none' ? null : id } });
								}}
							/>
						</Field>
						{getAnswer()}
					</>
				);
			case ShowPlayerType.Player:
				return (
					<FieldRow>
						<Field label='How many players'>
							<Stepper label='How many players' value={step.data.count} min={1} max={6} onChange={value => update({ data: { ...step.data, count: value } })} />
						</Field>
						{
							(ownerOptions.length + reminderOptions.length) > 0 ?
								<Field label='Fill in from reminders' hint='The players holding them, in seat order'>
									<Chips
										options={[ ...ownerOptions, ...reminderOptions ]}
										selectedIDs={step.data.fromOwner ? [ ownerID, ...step.data.fromReminders ] : step.data.fromReminders}
										onToggle={id => {
											const { fromOwner, ...data } = step.data;
											update({ data: id === ownerID ? { ...data, ...(fromOwner ? {} : { fromOwner: true }) } : { ...step.data, fromReminders: Utility.toggle(step.data.fromReminders, id) } });
										}}
									/>
								</Field>
								: null
						}
					</FieldRow>
				);
			case ShowPlayerType.YesNo:
			case ShowPlayerType.Number:
			case ShowPlayerType.Alignment:
				return getAnswer();
			case ShowPlayerType.ChoosePlayers: {
				const outcome = step.data.outcome;
				return (
					<>
						<FieldRow>
							<Field label='At least'>
								<Stepper label='At least' value={step.data.min} min={0} max={step.data.max} onChange={value => update({ data: { ...step.data, min: value } })} />
							</Field>
							<Field label='At most'>
								<Stepper label='At most' value={step.data.max} min={Math.max(1, step.data.min)} max={10} onChange={value => update({ data: { ...step.data, max: value } })} />
							</Field>
							<Field label='Who they can choose'>
								<Chips
									options={[ { id: 'not_self', label: 'Not themselves' }, { id: 'alive', label: 'Alive' }, { id: 'dead', label: 'Dead' }, { id: 'not_previous', label: 'Not last night\'s' } ]}
									selectedIDs={step.data.restrictions}
									onToggle={id => update({ data: { ...step.data, restrictions: Utility.toggle(step.data.restrictions, id as ChoiceRestriction) } })}
								/>
							</Field>
						</FieldRow>
						<FieldRow>
							<Field label='Then' hint={outcomeOptions.length === 0 ? 'Add a reminder that goes on another player to place it on who they choose' : undefined}>
								<PickerButton
									label={outcome ? (outcomeOptions.find(r => r.id === outcome.modifierID)?.label ?? 'A reminder') : 'Nothing happens'}
									title='Place a reminder on who they choose'
									options={[ { id: 'none', label: 'Nothing happens' }, ...outcomeOptions.map(r => ({ id: r.id, label: `They get “${r.label}”` })) ]}
									selectedID={outcome?.modifierID ?? 'none'}
									disabled={outcomeOptions.length === 0}
									onChange={id => update({ data: { ...step.data, outcome: id === 'none' ? null : { modifierID: id, action: outcome?.action ?? 'place' } } })}
								/>
							</Field>
							{
								outcome ?
									<Field label='And'>
										<Segmented
											options={[ { id: 'place', label: 'Nothing else' }, { id: 'kill', label: 'They die' }, { id: 'revive', label: 'They live again' } ]}
											selectedID={outcome.action}
											onChange={id => update({ data: { ...step.data, outcome: { ...outcome, action: id as 'place' | 'kill' | 'revive' } } })}
										/>
									</Field>
									: null
							}
						</FieldRow>
						{
							outcome ?
								<Toggle label='Or on themselves' description='eg the Sailor: either they or the player they choose' checked={!!outcome.orSelf} onChange={value => update({ data: { ...step.data, outcome: { ...outcome, orSelf: value } } })} />
								: null
						}
					</>
				);
			}
			case ShowPlayerType.ChooseYesNo:
				return (
					<Toggle
						label='A no skips the rest'
						description='eg “Do you want to use your ability?”'
						checked={!!step.data?.gate}
						onChange={value => update({ data: { gate: value } })}
					/>
				);
			case ShowPlayerType.ChooseCharacters:
				return (
					<>
						<FieldRow>
							<Field label='At least'>
								<Stepper label='At least' value={step.data.min} min={0} max={step.data.max} onChange={value => update({ data: { ...step.data, min: value } })} />
							</Field>
							<Field label='At most'>
								<Stepper label='At most' value={step.data.max} min={Math.max(1, step.data.min)} max={10} onChange={value => update({ data: { ...step.data, max: value } })} />
							</Field>
							<Field label='Which characters'>
								<InPlayChoice inPlay={step.data.inPlay} onChange={value => update({ data: { ...step.data, inPlay: value } })} />
							</Field>
						</FieldRow>
						<Field label='Of these types' hint='None chosen means any character'>
							<TypeChips types={step.data.types} onChange={types => update({ data: { ...step.data, types: types } })} />
						</Field>
					</>
				);
			default:
				return null;
		}
	};

	if (step.type === ShowPlayerType.StorytellerAction) {
		return (
			<Field label='What you do' hint='Nothing is shown to the player'>
				<Multiline value={step.data.action} placeholder='eg Put the Lit reminder by the player they point at' minRows={2} onChange={action => update({ data: { action: action.slice(0, HomebrewCharacterLogic.textLength) } })} />
			</Field>
		);
	}

	return (
		<>
			<FieldRow>
				<div {...stylex.props(styles.wide)}>
					<Field label='Shown to the player'>
						<TextBox value={step.text} placeholder='Optional' maxLength={80} onChange={text => update({ text: text })} />
					</Field>
				</div>
				<div {...stylex.props(styles.narrow)}>
					<Field label='Your note'>
						<TextBox value={step.note} placeholder='Only you see this' maxLength={120} onChange={note => update({ note: note })} />
					</Field>
				</div>
			</FieldRow>
			{getDetails()}
		</>
	);
};
