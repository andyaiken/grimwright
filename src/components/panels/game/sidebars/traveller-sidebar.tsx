import { AlignmentType } from '../../../../enums/alignment-type';
import { Button } from '../../../controls/button';
import type { Character } from '../../../../models/character';
import { Chips } from '../../../controls/chips';
import { Expander } from '../../../controls/expander';
import type { Game } from '../../../../models/game';
import { PhaseLogic } from '../../../../logic/phase-logic';
import { RoleType } from '../../../../enums/role-type';
import { Segmented } from '../../../controls/segmented';
import { Spacer } from '../../../controls/spacer';
import { Text } from '../../../controls/text';
import { TextBox } from '../../../controls/textbox';
import { useState } from 'react';

interface Props {
	game: Game;
	onChange: (game: Game) => void;
}

export const TravellerSidebar = (props: Props) => {
	const [ name, setName ] = useState('');
	const [ characterID, setCharacterID ] = useState<string | null>(null);
	const [ alignment, setAlignment ] = useState<AlignmentType>(AlignmentType.Good);
	const [ afterPlayerID, setAfterPlayerID ] = useState<string | null>(null);

	const travellers = PhaseLogic.getAvailableTravellers(props.game);
	const scriptTravellers = travellers.onScript;
	const otherTravellers = travellers.others;
	const after = PhaseLogic.getTravellerSeat(props.game, afterPlayerID);

	const toOptions = (characters: Character[]) => characters.map(c => ({ id: c.id, label: c.name, role: RoleType.Traveller, character: c }));
	const onToggleCharacter = (id: string) => setCharacterID(current => current === id ? null : id);

	return (
		<Spacer>
			<Text>Player name</Text>
			<TextBox value={name} placeholder='Traveller' onChange={setName} />
			<Text>Traveller</Text>
			{
				scriptTravellers.length > 0 ?
					<Chips options={toOptions(scriptTravellers)} selectedIDs={characterID ? [ characterID ] : []} onToggle={onToggleCharacter} />
					: <Text type='dimmed'>None left on this script</Text>
			}
			{
				otherTravellers.length > 0 ?
					<Expander label='Travellers not on this script'>
						<Chips options={toOptions(otherTravellers)} selectedIDs={characterID ? [ characterID ] : []} onToggle={onToggleCharacter} />
					</Expander>
					: null
			}
			<Text>Alignment</Text>
			<Segmented
				options={[ AlignmentType.Good, AlignmentType.Evil ].map(a => ({ id: a, label: a }))}
				selectedID={alignment}
				onChange={id => setAlignment(id === AlignmentType.Evil ? AlignmentType.Evil : AlignmentType.Good)}
			/>
			<Text>Sits clockwise after</Text>
			<Chips
				options={props.game.players.map(p => ({ id: p.id, label: p.name, secondary: p.character?.name, role: p.character?.role ?? null, character: p.character, alignment: p.alignment }))}
				selectedIDs={after ? [ after.id ] : []}
				onToggle={setAfterPlayerID}
			/>
			<Button
				type='primary'
				label='Add Traveller'
				disabled={!characterID}
				onClick={() => {
					if (!characterID) {
						return;
					}
					props.onChange(PhaseLogic.addTraveller(props.game, {
						name: name.trim() || 'Traveller',
						characterID: characterID,
						alignment: alignment,
						afterPlayerID: after?.id ?? null
					}));
					setName('');
					setCharacterID(null);
					setAlignment(AlignmentType.Good);
					setAfterPlayerID(null);
				}}
			/>
		</Spacer>
	);
};
