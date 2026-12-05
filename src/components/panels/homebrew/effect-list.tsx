import { CardList } from '../../controls/card-list.tsx';
import type { Character } from '../../../models/character.ts';
import { DescriptionLogic } from '../../../logic/description-logic.ts';
import type { Effect } from '../../../models/effect.ts';
import { EffectEditor } from './effect-editor.tsx';
import { EffectType } from '../../../enums/effect-type.ts';
import { HomebrewEditorLogic } from '../../../logic/homebrew-editor-logic.ts';
import { PickerButton } from '../../controls/picker-button.tsx';
import { Plus } from 'lucide-react';
import { Utility } from '../../../utils/utility.ts';
import { useState } from 'react';

export const EffectList = (props: { character: Character, effects: Effect[], onChange: (effects: Effect[]) => void }) => {
	const [ openID, setOpenID ] = useState<string | null>(null);

	const add = (type: EffectType) => {
		const effect = HomebrewEditorLogic.createEffect(type, props.character.id);
		props.onChange([ ...props.effects, effect ]);
		setOpenID(effect.id);
	};

	return (
		<>
			<CardList
				items={props.effects.map((e, index) => ({
					id: e.id,
					eyebrow: HomebrewEditorLogic.getEffectLabel(e.type),
					title: DescriptionLogic.describeEffect(e),
					content: <EffectEditor character={props.character} effect={e} onChange={effect => props.onChange(Utility.replaceAt(props.effects, index, effect))} />
				}))}
				openID={openID}
				onOpen={setOpenID}
				onRemove={index => props.onChange(Utility.removeAt(props.effects, index))}
				removeLabel='Remove Effect'
				emptyText='Just a marker: it does nothing to the player.'
			/>
			<div>
				<PickerButton
					icon={Plus}
					label='Add An Effect'
					title='Add An Effect'
					options={HomebrewEditorLogic.effectTypes.map(t => ({ id: t.type, label: t.label }))}
					selectedID={null}
					onChange={id => add(id as EffectType)}
				/>
			</div>
		</>
	);
};
