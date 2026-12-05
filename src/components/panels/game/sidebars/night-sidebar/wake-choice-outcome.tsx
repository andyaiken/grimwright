import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import { AlertLogic } from '../../../../../logic/alert-logic.ts';
import { Button } from '../../../../controls/button.tsx';
import { Callout } from '../../../../controls/callout.tsx';
import { Chips } from '../../../../controls/chips.tsx';
import { Expander } from '../../../../controls/expander.tsx';
import type { Game } from '../../../../../models/game.ts';
import { Group } from '../../../../controls/group.tsx';
import { NightLogic } from '../../../../../logic/night-logic.ts';
import { PhaseType } from '../../../../../enums/phase-type.ts';
import { Spacer } from '../../../../controls/spacer.tsx';
import { Text } from '../../../../controls/text.tsx';
import { Toggle } from '../../../../controls/toggle.tsx';
import { Utility } from '../../../../../utils/utility.ts';
import type { Wake } from '../../../../../logic/night-logic.ts';
import { styles } from './wake-panel.styles.ts';

export const WakeChoiceOutcome = (props: { game: Game, wake: Wake, index: number, chosenIDs: string[], focus: boolean, primary?: boolean, onApply: (ids: string[]) => void, onSkip: () => void }) => {
	const [ selectedIDs, setSelectedIDs ] = useState(props.chosenIDs);
	const ref = useRef<HTMLDivElement>(null);
	const focus = props.focus;
	useEffect(() => {
		if (focus) {
			const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			ref.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
		}
	}, [ focus ]);
	const choice = NightLogic.getChoiceOutcome(props.game, props.wake, props.index);
	if (!choice) {
		return null;
	}

	const { outcome, modifier, inOrder } = choice;
	const labels = NightLogic.getOutcomeLabels(outcome.action, modifier);
	const options = NightLogic.getOutcomeTargets(props.game, outcome.action).map(p => ({ id: p.id, label: p.name, secondary: p.character?.name, role: p.character?.role ?? null }));
	const selected = selectedIDs.filter(id => options.some(option => option.id === id));
	const valid = NightLogic.isOutcomeSelectionValid(modifier, selected, inOrder);
	const selfID = outcome.orSelf ? props.wake.playerID : null;
	const shownIDs = [ ...props.chosenIDs, ...(selfID ? [ selfID ] : []), ...selected ].filter((id, n, all) => all.indexOf(id) === n && options.some(o => o.id === id));
	const toggle = (id: string) => setSelectedIDs(modifier.data.max === 1 ? (selected.includes(id) ? [] : [ id ]) : Utility.toggle(selected, id));
	const others = options.filter(o => !shownIDs.includes(o.id));
	const verb = outcome.action === 'kill' ? 'Kill' : (outcome.action === 'revive' ? 'Revive' : `${modifier.label} on`);
	const alerts = outcome.action === 'kill' ? AlertLogic.getAlerts(props.game, AlertLogic.getNightKillEvents(props.game, props.wake.playerID), selected) : [];

	const names = props.game.players.filter(p => selected.includes(p.id)).map(p => p.name);
	const nameOf = (id: string) => props.game.players.find(p => p.id === id)?.name ?? '?';
	const heading = inOrder.length > 0
		? selected.map((id, n) => `${(n === 0 ? modifier : inOrder[ n - 1 ]).label} on ${nameOf(id)}`).join(', ')
		: `${verb} ${names.length > 0 ? names.join(', ') : 'nobody'}`;
	const toggles = shownIDs.map(id => {
		const option = options.find(o => o.id === id);
		return option ?
			<Toggle
				key={id}
				block={true}
				label={`${verb} ${option.label}`}
				description={props.chosenIDs.includes(id) ? 'Their choice' : (id === selfID ? 'Themselves' : 'Added by you')}
				checked={selected.includes(id)}
				onChange={() => toggle(id)}
			/>
			: null;
	});
	const someoneElse = others.length > 0 ? <Chips options={others} selectedIDs={[]} onToggle={toggle} /> : null;

	return (
		<div ref={ref} {...stylex.props(styles.scrollTarget)}>
			<Group>
				<Spacer>
					<Text type='h3'>{heading}</Text>
					{outcome.action === 'place' && modifier.data.text ? <Text type='dimmed'>{modifier.data.text}</Text> : null}
					{alerts.map(a => <Callout key={a} type='warning'><Text>{a}</Text></Callout>)}
					{outcome.orSelf ? toggles : null}
					<Spacer orientation='horizontal'>
						<Button
							type={(props.primary ?? true) ? 'primary' : 'default'}
							label={labels.button}
							disabled={!valid || props.game.phase.type !== PhaseType.Night}
							onClick={() => props.onApply(selected)}
						/>
						<Button label='Skip' disabled={props.game.phase.type !== PhaseType.Night} onClick={props.onSkip} />
					</Spacer>
					{
						inOrder.length > 0 ?
							null
							:
							<Expander startOpen={selected.length === 0} label={outcome.orSelf ? 'Someone else' : 'Change who'} secondary={modifier.data.max !== null && modifier.data.max > 1 ? `Up to ${modifier.data.max}` : undefined}>
								<Spacer>
									{outcome.orSelf ? null : toggles}
									{someoneElse}
									<Text type='dimmed'>Undoing the wake does not undo this.</Text>
								</Spacer>
							</Expander>
					}
				</Spacer>
			</Group>
		</div>
	);
};
