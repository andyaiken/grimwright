import { CardList } from '../../controls/card-list.tsx';
import type { Character } from '../../../models/character.ts';
import { DescriptionLogic } from '../../../logic/description-logic.ts';
import { HomebrewEditorLogic } from '../../../logic/homebrew-editor-logic.ts';
import { PickerButton } from '../../controls/picker-button.tsx';
import { Plus } from 'lucide-react';
import type { SeatingRequirement } from '../../../models/seating-requirement.ts';
import { SeatingRequirementEditor } from './seating-requirement-editor.tsx';
import { SeatingRequirementType } from '../../../enums/seating-requirement-type.ts';
import { Utility } from '../../../utils/utility.ts';
import { useState } from 'react';

export const SeatingRequirementList = (props: { character: Character, requirements: SeatingRequirement[], onChange: (requirements: SeatingRequirement[]) => void }) => {
	const [ openIndex, setOpenIndex ] = useState<number | null>(null);

	return (
		<>
			<CardList
				items={props.requirements.map((r, index) => ({
					id: `${index}`,
					title: DescriptionLogic.describeRequirement(r),
					content: <SeatingRequirementEditor character={props.character} requirement={r} onChange={requirement => props.onChange(Utility.replaceAt(props.requirements, index, requirement))} />
				}))}
				openID={openIndex === null ? null : `${openIndex}`}
				onOpen={id => setOpenIndex(id === null ? null : Number(id))}
				onRemove={index => {
					props.onChange(Utility.removeAt(props.requirements, index));
					setOpenIndex(null);
				}}
				removeLabel='Remove Rule'
				emptyText='No rules yet: you check the seating yourself.'
			/>
			<div>
				<PickerButton
					icon={Plus}
					label='Add A Seating Rule'
					title='Add A Seating Rule'
					options={HomebrewEditorLogic.requirementTypes.map(t => ({ id: t.type, label: t.label }))}
					selectedID={null}
					onChange={id => {
						props.onChange([ ...props.requirements, HomebrewEditorLogic.createRequirement(id as SeatingRequirementType) ]);
						setOpenIndex(props.requirements.length);
					}}
				/>
			</div>
		</>
	);
};
