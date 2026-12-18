import { Button } from '../../../controls/button';
import { Center } from '../../../controls/center';
import { CharacterLogic } from '../../../../logic/character-logic';
import { CharacterPanel } from '../../character-panel';
import { Chips } from '../../../controls/chips';
import { Divider } from '../../../controls/divider';
import type { Game } from '../../../../models/game';
import { PhaseLogic } from '../../../../logic/phase-logic';
import { Spacer } from '../../../controls/spacer';
import { Text } from '../../../controls/text';
import { X } from 'lucide-react';

interface Props {
	game: Game;
	onChange: (game: Game) => void;
}

// Fabled and Loric in play, and adding or removing them
export const FabledLoricSidebar = (props: Props) => {
	const toggleOther = (id: string) => props.onChange(PhaseLogic.toggleOtherCharacter(props.game, id));

	return (
		<Spacer>
			{
				props.game.otherCharacters.map(c => (
					<Center key={c.id}>
						<CharacterPanel
							character={c}
							action={<Button type='quiet' icon={X} iconOnly={true} label={`Remove ${c.name}`} onClick={() => toggleOther(c.id)} />}
						/>
					</Center>
				))
			}
			{props.game.otherCharacters.length === 0 ? <Text type='dimmed'>None</Text> : null}
			<Divider />
			<Text>Add a Fabled or Loric</Text>
			<Chips
				options={CharacterLogic.getFabledAndLoric().map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
				selectedIDs={props.game.otherCharacters.map(c => c.id)}
				onToggle={toggleOther}
			/>
		</Spacer>
	);
};
