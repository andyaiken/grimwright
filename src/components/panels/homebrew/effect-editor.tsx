import type { Character } from '../../../models/character.ts';
import type { Effect } from '../../../models/effect.ts';
import { EffectType } from '../../../enums/effect-type.ts';
import { Field } from './field.tsx';
import { FieldRow } from './field-row.tsx';
import { HomebrewCharacterLogic } from '../../../logic/homebrew-character-logic.ts';
import { InPlayChoice } from './in-play-choice.tsx';
import { Multiline } from '../../controls/multiline.tsx';
import { Segmented } from '../../controls/segmented.tsx';
import { StepList } from './step-list.tsx';
import { Text } from '../../controls/text.tsx';
import { TextBox } from '../../controls/textbox.tsx';
import { Toggle } from '../../controls/toggle.tsx';
import { TypeChips } from './type-chips.tsx';

export const EffectEditor = (props: { character: Character, effect: Effect, onChange: (effect: Effect) => void }) => {
	const e = props.effect;
	const update = (data: Effect[ 'data' ]) => props.onChange({ ...e, data: data } as Effect);

	switch (e.type) {
		case EffectType.BelievesTheyAre:
		case EffectType.HasTheAbilityOf:
		case EffectType.IsMadAs: {
			const restrictions = e.data.restrictions;
			return (
				<>
					<Field label='A character of type' hint='You choose the character when you place the reminder'>
						<TypeChips types={restrictions.types} onChange={value => update({ ...e.data, restrictions: { ...restrictions, types: value } })} />
					</Field>
					<Field label='From the script'>
						<InPlayChoice inPlay={restrictions.inPlay} onChange={value => update({ ...e.data, restrictions: { ...restrictions, inPlay: value } })} />
					</Field>
				</>
			);
		}
		case EffectType.CanRegisterAs:
			return (
				<>
					<Field label='Might register as'>
						<TypeChips types={e.data.registerAs} onChange={value => update({ ...e.data, registerAs: value })} />
					</Field>
					<Toggle label='Only to this character' description='eg a red herring' checked={e.data.onlyToOwner} onChange={value => update({ ...e.data, onlyToOwner: value })} />
				</>
			);
		case EffectType.IsProtected:
			return (
				<FieldRow>
					<Toggle label='From execution' checked={e.data.fromExecution} onChange={value => update({ ...e.data, fromExecution: value })} />
					<Toggle label='From dying at night' checked={e.data.fromMurder} onChange={value => update({ ...e.data, fromMurder: value })} />
				</FieldRow>
			);
		case EffectType.HasSecret:
			return (
				<Field label='What the text is' hint='You choose the text itself during setup'>
					<TextBox value={e.data.label} placeholder='eg Secret word' maxLength={HomebrewCharacterLogic.nameLength} onChange={label => update({ ...e.data, label: label })} />
				</Field>
			);
		case EffectType.HasVoteModified:
		case EffectType.HasWinCondition:
			return (
				<Field label={e.type === EffectType.HasVoteModified ? 'How their vote changes' : 'Their win condition'}>
					<Multiline value={e.data.text} placeholder={e.type === EffectType.HasVoteModified ? 'eg Their vote counts twice' : 'eg If they are executed, evil wins'} minRows={1} onChange={text => update({ text: text.slice(0, HomebrewCharacterLogic.textLength) })} />
				</Field>
			);
		case EffectType.IsWoken:
			return (
				<>
					<Field label='Woken' hint='Just after this character, in the night order'>
						<Segmented
							options={[ { id: 'first', label: 'First night' }, { id: 'other', label: 'Other nights' }, { id: 'all', label: 'Every night' } ]}
							selectedID={e.data.nights}
							onChange={id => update({ ...e.data, nights: id as 'first' | 'other' | 'all' })}
						/>
					</Field>
					<Toggle label='Every night the reminder is on them' description='Otherwise only the first time, eg to learn they have been chosen' checked={!!e.data.repeats} onChange={value => update({ ...e.data, repeats: value })} />
					<Field label='When they wake'>
						<StepList character={props.character} reminderWake={true} steps={e.data.show} emptyText='Nothing happens yet.' onChange={steps => update({ ...e.data, show: steps })} />
					</Field>
				</>
			);
		case EffectType.IsDrunk:
		case EffectType.IsPoisoned:
			return <Text type='dimmed'>Nothing to set: the player has no ability while it's on them.</Text>;
		case EffectType.KeepsAbility:
			return <Text type='dimmed'>Nothing to set: the player's ability keeps working, and they keep waking, after they die.</Text>;
	}
};
