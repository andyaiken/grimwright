import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef } from 'react';
import { Button } from '../../../../controls/button.tsx';
import { Callout } from '../../../../controls/callout.tsx';
import { CharacterLogic } from '../../../../../logic/character-logic.ts';
import type { Game } from '../../../../../models/game.ts';
import { Group } from '../../../../controls/group.tsx';
import { NightLogic } from '../../../../../logic/night-logic.ts';
import { PhaseType } from '../../../../../enums/phase-type.ts';
import { RoleType } from '../../../../../enums/role-type.ts';
import { Spacer } from '../../../../controls/spacer.tsx';
import { Text } from '../../../../controls/text.tsx';
import type { Wake } from '../../../../../logic/night-logic.ts';
import { styles } from './wake-panel.styles.ts';

export const WakeCharacterChangeOutcome = (props: { game: Game, wake: Wake, index: number, focus: boolean, onApply: () => void, onSkip: () => void }) => {
	const ref = useRef<HTMLDivElement>(null);
	const focus = props.focus;
	useEffect(() => {
		if (focus) {
			const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			ref.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
		}
	}, [ focus ]);
	const planned = NightLogic.getCharacterChange(props.game, props.wake, props.index);
	if (!planned) {
		return null;
	}

	const name = (id: string) => CharacterLogic.getCharacter(id).name;
	const lines = planned.changes.map(c => {
		const turns = c.alignment !== c.player.alignment ? `, and turns ${c.alignment.toLowerCase()}` : '';
		return `${c.player.name} becomes the ${name(c.characterID)}${turns}`;
	});
	const demonNote = (planned.change.type === 'become') && planned.changes.some(c => (CharacterLogic.getCharacter(c.characterID).role === RoleType.Demon) && (c.player.character?.role !== RoleType.Demon))
		? planned.change.ifDemonMade ?? null
		: null;
	const closed = props.game.phase.type !== PhaseType.Night;

	return (
		<div ref={ref} {...stylex.props(styles.scrollTarget)}>
			<Group>
				<Spacer>
					<Text type='h3'>{planned.change.type === 'swap_with_demon' ? 'Swap characters' : 'Change characters'}</Text>
					{lines.map(l => <Text key={l}>{l}</Text>)}
					{demonNote ? <Callout type='warning'><Text>{demonNote}</Text></Callout> : null}
					<Text type='dimmed'>Wake them to show their new character. Undoing the wake does not undo this.</Text>
					<Spacer orientation='horizontal'>
						<Button type='primary' label='Change Characters' disabled={closed} onClick={props.onApply} />
						<Button label='Skip' disabled={closed} onClick={props.onSkip} />
					</Spacer>
				</Spacer>
			</Group>
		</div>
	);
};
