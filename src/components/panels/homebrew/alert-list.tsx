import { AlertEditor } from './alert-editor.tsx';
import { Button } from '../../controls/button.tsx';
import { CardList } from '../../controls/card-list.tsx';
import type { Character } from '../../../models/character.ts';
import { HomebrewEditorLogic } from '../../../logic/homebrew-editor-logic.ts';
import { Plus } from 'lucide-react';
import { Utility } from '../../../utils/utility.ts';
import { useState } from 'react';

interface Props {
	character: Character;
	onChange: (character: Character) => void;
}

// Moments in the game when the Storyteller should be reminded of this character's ability, eg when the Demon attacks it
export const AlertList = (props: Props) => {
	const [ openID, setOpenID ] = useState<string | null>(null);
	const c = props.character;
	const alerts = HomebrewEditorLogic.getAlerts(c);

	const add = () => {
		const alert = HomebrewEditorLogic.createAlert(c.id);
		props.onChange({ ...c, alerts: [ ...alerts, alert ] });
		setOpenID(alert.id);
	};

	return (
		<>
			<CardList
				items={alerts.map((a, index) => ({
					id: a.id,
					title: HomebrewEditorLogic.describeAlertTrigger(a, c),
					subtitle: a.text || 'No message yet',
					content: <AlertEditor character={c} alert={a} onChange={alert => props.onChange({ ...c, alerts: Utility.replaceAt(alerts, index, alert) })} />
				}))}
				openID={openID}
				onOpen={setOpenID}
				onRemove={index => props.onChange({ ...c, alerts: Utility.removeAt(alerts, index) })}
				removeLabel='Remove Alert'
				emptyText='No alerts. Add one for each moment the Storyteller should remember this ability, eg when it would stop a death.'
			/>
			<div>
				<Button icon={Plus} label='Add An Alert' onClick={add} />
			</div>
		</>
	);
};
