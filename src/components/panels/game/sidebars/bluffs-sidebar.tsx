import { Button } from '../../../controls/button';
import { Center } from '../../../controls/center';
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

// The Demon's bluffs, and adding or removing them; and any different ones other players were given (eg a Lunatic, or Minions with the Snitch)
export const BluffsSidebar = (props: Props) => {
	const toggleBluff = (id: string) => props.onChange(PhaseLogic.toggleBluff(props.game, id));

	const demonIDs = props.game.bluffs.map(c => c.id).join(',');
	const others = props.game.players.filter(p => p.bluffs && (p.bluffs.map(c => c.id).join(',') !== demonIDs));

	return (
		<Spacer>
			{props.game.bluffs.length === 0 ? <Text type='dimmed'>None</Text> : null}
			{
				props.game.bluffs.map(c => (
					<Center key={c.id}>
						<CharacterPanel
							character={c}
							action={<Button type='quiet' icon={X} iconOnly={true} label={`Remove ${c.name}`} onClick={() => toggleBluff(c.id)} />}
						/>
					</Center>
				))
			}
			<Divider />
			<Text>Add a bluff</Text>
			<Chips
				options={PhaseLogic.getBluffOptions(props.game).map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
				selectedIDs={props.game.bluffs.map(c => c.id)}
				onToggle={toggleBluff}
			/>
			{
				others.length > 0 ?
					<>
						<Divider />
						<Text type='h3'>Other bluffs</Text>
						{
							others.map(p => (
								<Text key={p.id}>
									{p.name} ({p.character?.name ?? 'no character'}): {(p.bluffs ?? []).map(c => c.name).join(', ') || 'none'}
								</Text>
							))
						}
					</>
					: null
			}
		</Spacer>
	);
};
