import type { ScriptAdvice, ScriptAdviceCondition } from '../../../models/script-advice.ts';
import type { Character } from '../../../models/character.ts';
import { CharacterLogic } from '../../../logic/character-logic.ts';
import { Chips } from '../../controls/chips.tsx';
import { Field } from './field.tsx';
import { FieldRow } from './field-row.tsx';
import { HomebrewEditorLogic } from '../../../logic/homebrew-editor-logic.ts';
import { Multiline } from '../../controls/multiline.tsx';
import { PickerButton } from '../../controls/picker-button.tsx';
import { Plus } from 'lucide-react';
import { ScriptCheckLogic } from '../../../logic/script-check-logic.ts';
import type { ScriptTrait } from '../../../enums/script-trait.ts';
import { Segmented } from '../../controls/segmented.tsx';
import { Stepper } from '../../controls/stepper.tsx';
import { Utility } from '../../../utils/utility.ts';

export const AdviceEditor = (props: { character: Character, advice: ScriptAdvice, onChange: (advice: ScriptAdvice) => void }) => {
	const a = props.advice;
	const update = (changes: Partial<ScriptAdvice>) => props.onChange({ ...a, ...changes });
	const setCondition = (condition: ScriptAdviceCondition) => update({ condition: condition });

	const getConditionChoice = (condition: ScriptAdviceCondition) => {
		switch (condition.type) {
			case 'with':
			case 'without': {
				const chosen = condition.characterIDs.map(id => CharacterLogic.getCharacters().find(c => c.id === id)).filter(c => c !== undefined);
				return (
					<Field label='Characters' hint='Tap one to take it off the list'>
						{
							chosen.length > 0 ?
								<Chips
									options={chosen.map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
									selectedIDs={chosen.map(c => c.id)}
									onToggle={id => setCondition({ ...condition, characterIDs: Utility.remove(condition.characterIDs, id) })}
								/>
								: null
						}
						<div>
							<PickerButton
								icon={Plus}
								label='Add A Character'
								title='Character'
								options={HomebrewEditorLogic.getCharacterOptions(props.character.id).filter(o => !condition.characterIDs.includes(o.id))}
								selectedID={null}
								onChange={id => setCondition({ ...condition, characterIDs: [ ...condition.characterIDs, id ] })}
							/>
						</div>
					</Field>
				);
			}
			case 'fewer_than':
			case 'at_least':
				return (
					<>
						<Field label='Traits' hint='A character with any of these counts'>
							<Chips
								options={ScriptCheckLogic.traits.map(t => ({ id: t.trait, label: t.label }))}
								selectedIDs={condition.traits}
								onToggle={id => setCondition({ ...condition, traits: Utility.toggle(condition.traits, id as ScriptTrait) })}
							/>
						</Field>
						<Field label={condition.type === 'fewer_than' ? 'Fewer than' : 'At least'} hint='How many of the script&apos;s other characters'>
							<Stepper
								value={condition.count}
								min={1}
								max={ScriptCheckLogic.maxAdviceCount}
								label='Characters'
								onChange={count => setCondition({ ...condition, count: count })}
							/>
						</Field>
					</>
				);
		}
	};

	return (
		<>
			<FieldRow>
				<Field label='Raise it when'>
					<div>
						<PickerButton
							label={ScriptCheckLogic.conditionTypes.find(t => t.type === a.condition.type)?.label ?? ''}
							title='Raise it when'
							options={ScriptCheckLogic.conditionTypes.map(t => ({ id: t.type, label: t.label }))}
							selectedID={a.condition.type}
							onChange={id => setCondition(ScriptCheckLogic.createCondition(id as ScriptAdviceCondition[ 'type' ], a.condition))}
						/>
					</div>
				</Field>
				<Field label='Shown as'>
					<Segmented
						options={[ { id: 'note', label: 'Worth knowing' }, { id: 'warning', label: 'A warning' } ]}
						selectedID={a.severity}
						onChange={id => update({ severity: id as ScriptAdvice[ 'severity' ] })}
					/>
				</Field>
			</FieldRow>
			{getConditionChoice(a.condition)}
			<Field label='Message' hint='Shown to whoever is building the script'>
				<Multiline value={a.text} placeholder='eg Without the Huntsman, the Damsel can only lose the game for good' minRows={1} autoFocus={a.text === ''} onChange={text => update({ text: text.slice(0, ScriptCheckLogic.adviceLength) })} />
			</Field>
		</>
	);
};
