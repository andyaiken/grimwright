import { CardList } from '../../controls/card-list';
import type { Character } from '../../../models/character';
import { HomebrewEditorLogic } from '../../../logic/homebrew-editor-logic';
import { PickerButton } from '../../controls/picker-button';
import { Plus } from 'lucide-react';
import type { ShowPlayer } from '../../../models/show-player';
import { ShowPlayerType } from '../../../enums/show-player-type';
import { StepEditor } from './step-editor.tsx';
import { Utility } from '../../../utils/utility';
import { useState } from 'react';

interface Props {
	// The character the steps belong to, for its reminders
	character: Character;
	// Whether these are the steps a reminder wakes someone for, so they can be filled in from the character it belongs to
	reminderWake?: boolean;
	steps: ShowPlayer[];
	emptyText: string;
	onChange: (steps: ShowPlayer[]) => void;
}

// What happens when a player is woken, step by step
export const StepList = (props: Props) => {
	const [ openID, setOpenID ] = useState<string | null>(null);

	const onAdd = (type: ShowPlayerType) => {
		const step = HomebrewEditorLogic.createStep(type, props.character.id);
		props.onChange([ ...props.steps, step ]);
		setOpenID(step.id);
	};

	return (
		<>
			<CardList
				items={props.steps.map((step, index) => ({
					id: step.id,
					eyebrow: HomebrewEditorLogic.getStepLabel(step.type),
					title: HomebrewEditorLogic.describeStep(step, props.character),
					subtitle: (step.type !== ShowPlayerType.StorytellerAction) && step.text ? `“${step.text}”` : undefined,
					content: <StepEditor character={props.character} reminderWake={props.reminderWake} step={step} onChange={s => props.onChange(Utility.replaceAt(props.steps, index, s))} />
				}))}
				openID={openID}
				onOpen={setOpenID}
				onMove={(index, direction) => props.onChange(Utility.moveAt(props.steps, index, direction))}
				onRemove={index => props.onChange(Utility.removeAt(props.steps, index))}
				removeLabel='Remove Step'
				emptyText={props.emptyText}
			/>
			<div>
				<PickerButton
					icon={Plus}
					label='Add A Step'
					title='Add A Step'
					options={HomebrewEditorLogic.stepTypes.map(t => ({ id: t.type, label: t.label }))}
					selectedID={null}
					onChange={id => onAdd(id as ShowPlayerType)}
				/>
			</div>
		</>
	);
};
