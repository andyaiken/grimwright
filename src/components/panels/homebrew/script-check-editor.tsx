import { Plus, RotateCcw } from 'lucide-react';
import { AdviceEditor } from './advice-editor.tsx';
import { Button } from '../../controls/button.tsx';
import { CardList } from '../../controls/card-list.tsx';
import type { Character } from '../../../models/character.ts';
import { Chips } from '../../controls/chips.tsx';
import { Field } from './field.tsx';
import { ScriptCheckLogic } from '../../../logic/script-check-logic.ts';
import type { ScriptTrait } from '../../../enums/script-trait.ts';
import { Utility } from '../../../utils/utility.ts';
import { useState } from 'react';

interface Props {
	character: Character;
	onChange: (character: Character) => void;
}

// What the script checker should know about the character: what it brings to a script, and what to tell a script's author about it
export const ScriptCheckEditor = (props: Props) => {
	const [ openID, setOpenID ] = useState<string | null>(null);
	const c = props.character;
	const advice = c.advice ?? [];
	const chosen = c.traits !== undefined;

	const add = () => {
		const added = ScriptCheckLogic.createAdvice(c.id);
		props.onChange({ ...c, advice: [ ...advice, added ] });
		setOpenID(added.id);
	};

	return (
		<>
			<Field
				label='Traits'
				hint={
					chosen
						? 'What the character brings to a script. The script checker uses these to look for gaps, eg a script with nothing that changes the Outsider count.'
						: 'What the character brings to a script, worked out from its night steps, reminders and setup. Change any that are wrong: the script checker uses these to look for gaps.'
				}
			>
				<Chips
					options={ScriptCheckLogic.traits.map(t => ({ id: t.trait, label: t.label, secondary: t.description }))}
					selectedIDs={ScriptCheckLogic.getTraits(c)}
					onToggle={id => props.onChange(ScriptCheckLogic.toggleTrait(c, id as ScriptTrait))}
				/>
			</Field>
			{
				chosen ?
					<div>
						<Button type='quiet' icon={RotateCcw} label='Work Them Out Again' onClick={() => props.onChange(ScriptCheckLogic.clearTraits(c))} />
					</div>
					: null
			}
			<Field label='Advice' hint='Raised in the script checker when this character is on a script'>
				<CardList
					items={advice.map((a, index) => ({
						id: a.id,
						title: ScriptCheckLogic.describeCondition(a.condition),
						subtitle: a.text || 'No message yet',
						content: <AdviceEditor character={c} advice={a} onChange={changed => props.onChange({ ...c, advice: Utility.replaceAt(advice, index, changed) })} />
					}))}
					openID={openID}
					onOpen={setOpenID}
					onRemove={index => props.onChange({ ...c, advice: Utility.removeAt(advice, index) })}
					removeLabel='Remove Advice'
					emptyText='No advice. Add some for anything a script needs when this character is on it, or anything it clashes with.'
				/>
			</Field>
			<div>
				<Button icon={Plus} label='Add Advice' onClick={add} />
			</div>
		</>
	);
};
