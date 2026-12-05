import { Button } from '../../controls/button.tsx';
import { CardList } from '../../controls/card-list.tsx';
import type { Character } from '../../../models/character.ts';
import { DescriptionLogic } from '../../../logic/description-logic.ts';
import { HomebrewCharacterLogic } from '../../../logic/homebrew-character-logic.ts';
import { HomebrewEditorLogic } from '../../../logic/homebrew-editor-logic.ts';
import type { PlayerModifier } from '../../../models/modifier.ts';
import { Plus } from 'lucide-react';
import { ReminderEditor } from './reminder-editor.tsx';
import { useState } from 'react';

interface Props {
	character: Character;
	onChange: (character: Character) => void;
}

// The reminders a character can place, each with what it does to the player it's on
export const ReminderList = (props: Props) => {
	const [ openID, setOpenID ] = useState<string | null>(null);
	const c = props.character;
	const reminders = HomebrewCharacterLogic.getReminders(c);

	// Reminders sit among the character's other modifiers, so they're changed in place
	const replace = (reminder: PlayerModifier) => props.onChange({ ...c, modifiers: c.modifiers.map(m => m.id === reminder.id ? reminder : m) });
	const remove = (index: number) => props.onChange(HomebrewCharacterLogic.removeReminder(c, reminders[ index ].id));
	const add = () => {
		const reminder = HomebrewEditorLogic.createReminder(c.id);
		props.onChange({ ...c, modifiers: [ ...c.modifiers, reminder ] });
		setOpenID(reminder.id);
	};

	return (
		<>
			<CardList
				items={reminders.map(r => ({
					id: r.id,
					title: r.label || 'Untitled reminder',
					subtitle: [ ...DescriptionLogic.describePlayerModifier(r), ...r.data.effects.map(e => HomebrewEditorLogic.getEffectLabel(e.type)) ].join(' · '),
					content: <ReminderEditor character={c} reminder={r} onChange={replace} />
				}))}
				openID={openID}
				onOpen={setOpenID}
				onRemove={remove}
				removeLabel='Remove Reminder'
				emptyText='No reminders. Add one for each token this character puts in the grimoire.'
			/>
			<div>
				<Button icon={Plus} label='Add A Reminder' onClick={add} />
			</div>
		</>
	);
};
