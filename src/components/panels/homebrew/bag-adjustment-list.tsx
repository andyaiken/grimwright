import { AdjustmentEditor } from './adjustment-editor.tsx';
import type { BagAdjustment } from '../../../models/bag-adjustment.ts';
import { BagAdjustmentType } from '../../../enums/bag-adjustment-type.ts';
import { CardList } from '../../controls/card-list.tsx';
import type { Character } from '../../../models/character.ts';
import { DescriptionLogic } from '../../../logic/description-logic.ts';
import { HomebrewEditorLogic } from '../../../logic/homebrew-editor-logic.ts';
import { PickerButton } from '../../controls/picker-button.tsx';
import { Plus } from 'lucide-react';
import { Utility } from '../../../utils/utility.ts';
import { useState } from 'react';

export const BagAdjustmentList = (props: { character: Character, adjustments: BagAdjustment[], onChange: (adjustments: BagAdjustment[]) => void }) => {
	const [ openIndex, setOpenIndex ] = useState<number | null>(null);

	return (
		<>
			<CardList
				items={props.adjustments.map((a, index) => ({
					id: `${index}`,
					title: DescriptionLogic.describeAdjustment(a),
					content: <AdjustmentEditor adjustment={a} onChange={adjustment => props.onChange(Utility.replaceAt(props.adjustments, index, adjustment))} />
				}))}
				openID={openIndex === null ? null : `${openIndex}`}
				onOpen={id => setOpenIndex(id === null ? null : Number(id))}
				onRemove={index => {
					props.onChange(Utility.removeAt(props.adjustments, index));
					setOpenIndex(null);
				}}
				removeLabel='Remove Change'
				emptyText='No bag changes: you adjust the bag by hand.'
			/>
			<div>
				<PickerButton
					icon={Plus}
					label='Add A Bag Change'
					title='Add A Bag Change'
					options={HomebrewEditorLogic.adjustmentTypes.map(t => ({ id: t.type, label: t.label }))}
					selectedID={null}
					onChange={id => {
						props.onChange([ ...props.adjustments, HomebrewEditorLogic.createAdjustment(id as BagAdjustmentType, props.character.id) ]);
						setOpenIndex(props.adjustments.length);
					}}
				/>
			</div>
		</>
	);
};
