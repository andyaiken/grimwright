import * as stylex from '@stylexjs/stylex';
import { ArrowLeftRight, Bell, ClipboardCheck, Diamond, Moon, MoonStar, Plus, Settings2, UserRound, X } from 'lucide-react';
import { AbilityHints } from './ability-hints.tsx';
import { AbilityStyle } from '../../../enums/ability-style';
import { AlertList } from './alert-list.tsx';
import { Button } from '../../controls/button';
import { Callout } from '../../controls/callout';
import type { Character } from '../../../models/character';
import { CharacterLogic } from '../../../logic/character-logic';
import { CharacterPanel } from '../character-panel';
import { ConfirmButton } from '../../controls/confirm-button';
import { EditorLayout } from '../../controls/editor-layout';
import { Field } from './field';
import { HomebrewCharacterLogic } from '../../../logic/homebrew-character-logic';
import { HomebrewEditorLogic } from '../../../logic/homebrew-editor-logic';
import { Multiline } from '../../controls/multiline';
import { PickerButton } from '../../controls/picker-button';
import { ReminderList } from './reminder-list.tsx';
import { RoleType } from '../../../enums/role-type';
import { ScriptCheckEditor } from './script-check-editor.tsx';
import { Segmented } from '../../controls/segmented';
import { SetupEditor } from './setup-editor.tsx';
import { StepList } from './step-list';
import { Text } from '../../controls/text';
import { TextBox } from '../../controls/textbox';
import { Toggle } from '../../controls/toggle';
import { space } from '../../../tokens.stylex';
import { useState } from 'react';

const styles = stylex.create({
	grow: {
		flex: '1 1 0',
		minWidth: 0
	},
	row: {
		display: 'flex',
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: space.sm
	}
});

type Tab = 'character' | 'first' | 'other' | 'reminders' | 'alerts' | 'setup' | 'jinxes' | 'checks';

interface EditorProps {
	character: Character;
	uses: string[];
	// The homebrew scripts this character isn't on yet
	scripts: { id: string, name: string }[];
	onAddToScript: (scriptID: string) => void;
	onChange: (character: Character) => void;
	onDelete: () => void;
	onDone: () => void;
}

// The character, one part at a time, beside a live preview of the result
export const HomebrewCharacterEditor = (props: EditorProps) => {
	const [ tab, setTab ] = useState<Tab>('character');
	const c = props.character;
	const update = props.onChange;

	const getNight = (firstNight: boolean) => {
		const wakes = HomebrewCharacterLogic.wakes(c, firstNight);
		const after = HomebrewCharacterLogic.getWakeAfter(c, firstNight);
		return (
			<>
				<Toggle label={firstNight ? 'Wakes on the first night' : 'Wakes on other nights'} checked={wakes} onChange={value => update(HomebrewCharacterLogic.setWakes(c, firstNight, value))} />
				{
					wakes ?
						<>
							<Field label='Wakes after'>
								<div>
									<PickerButton
										label={CharacterLogic.getNightOrderLabel(after ?? '')}
										title='Wakes after'
										options={HomebrewCharacterLogic.getWakeAfterOptions(c, firstNight).map(id => ({ id: id, label: CharacterLogic.getNightOrderLabel(id) }))}
										selectedID={after}
										onChange={id => update(HomebrewCharacterLogic.setWakeAfter(c, firstNight, id))}
									/>
								</div>
							</Field>
							<Field label='When they wake'>
								<StepList
									character={c}
									steps={HomebrewCharacterLogic.getSteps(c, firstNight)}
									emptyText='Add a step: with none, the character won&apos;t be woken.'
									onChange={steps => update(HomebrewCharacterLogic.setSteps(c, firstNight, steps))}
								/>
							</Field>
						</>
						: null
				}
			</>
		);
	};

	const getContent = () => {
		switch (tab) {
			case 'character':
				return (
					<>
						<Field label='Name'>
							<TextBox value={c.name} placeholder='Character name' maxLength={HomebrewCharacterLogic.nameLength} selectOnFocus={c.name === 'New Character'} onChange={name => update({ ...c, name: name })} />
						</Field>
						<Field label='Role'>
							<Segmented overflow='menu' label='Role' options={Object.values(RoleType).map(r => ({ id: r, label: r }))} selectedID={c.role} onChange={id => update({ ...c, role: id as RoleType })} />
						</Field>
						<Field label='Ability'>
							<Multiline value={c.ability} placeholder='What the character does' minRows={2} onChange={ability => update({ ...c, ability: ability.slice(0, HomebrewCharacterLogic.abilityLength) })} />
						</Field>
						<AbilityHints character={c} onFix={ability => update({ ...c, ability: ability.slice(0, HomebrewCharacterLogic.abilityLength) })} onSetStyle={style => update(HomebrewEditorLogic.setAbilityStyle(c, style))} />
						<Field label='Ability style' hint='How the ability is used, shown beside the character and on Sushi Buffet draft cards with Tor'>
							<PickerButton
								label={c.abilityStyle ?? 'Not set'}
								title='Ability style'
								options={[ { id: '', label: 'Not set' }, ...Object.values(AbilityStyle).map(s => ({ id: s, label: s })) ]}
								selectedID={c.abilityStyle ?? ''}
								onChange={id => update(HomebrewEditorLogic.setAbilityStyle(c, id === '' ? null : id as AbilityStyle))}
							/>
						</Field>
						<Field label='Almanac' hint='A web page about the character, linked from the script sheet'>
							<TextBox value={c.almanac ?? ''} placeholder='https://' maxLength={250} onChange={almanac => update({ ...c, almanac: almanac })} />
						</Field>
						<Field label='Used on'>
							<Text type='dimmed'>{props.uses.length > 0 ? `${props.uses.join(', ')}; take it off to delete it.` : 'No scripts yet'}</Text>
							{
								props.scripts.length > 0 ?
									<div>
										<PickerButton icon={Plus} label='Add To A Script' title='Add to a script' options={props.scripts.map(s => ({ id: s.id, label: s.name }))} selectedID={null} onChange={props.onAddToScript} />
									</div>
									: null
							}
						</Field>
					</>
				);
			case 'first':
				return getNight(true);
			case 'other':
				return getNight(false);
			case 'reminders':
				return <ReminderList character={c} onChange={update} />;
			case 'alerts':
				return <AlertList character={c} onChange={update} />;
			case 'setup':
				return <SetupEditor character={c} onChange={update} />;
			case 'checks':
				return <ScriptCheckEditor character={c} onChange={update} />;
			case 'jinxes':
				return (
					<>
						{
							c.jinxes.map((j, n) => (
								<div key={j.characterID} {...stylex.props(styles.row)}>
									<div {...stylex.props(styles.grow)}>
										<Field label={CharacterLogic.getName(j.characterID)}>
											<Multiline value={j.text} placeholder='How the rules change when both are on the script' minRows={1} autoFocus={j.text === ''} onChange={text => update(HomebrewCharacterLogic.updateJinx(c, n, text.slice(0, HomebrewCharacterLogic.textLength)))} />
										</Field>
									</div>
									<Button type='quiet' icon={X} iconOnly={true} label='Remove jinx' onClick={() => update(HomebrewCharacterLogic.removeJinx(c, n))} />
								</div>
							))
						}
						{c.jinxes.length === 0 ? <Text type='dimmed'>No jinxes.</Text> : null}
						<div>
							<PickerButton
								icon={Plus}
								label='Add A Jinx'
								title='Jinx with'
								options={HomebrewCharacterLogic.getJinxOptions(c).map(o => ({ id: o.id, label: `${o.name} (${o.role})` }))}
								selectedID={null}
								onChange={id => update(HomebrewCharacterLogic.addJinx(c, id))}
							/>
						</div>
					</>
				);
		}
	};

	const sections: { id: Tab, label: string, icon: typeof UserRound, note?: string }[] = [
		{ id: 'character', label: 'Character', icon: UserRound },
		{ id: 'first', label: 'First night', icon: MoonStar },
		{ id: 'other', label: 'Other nights', icon: Moon },
		{ id: 'reminders', label: 'Reminders', icon: Diamond, note: String(HomebrewCharacterLogic.getReminders(c).length || '') },
		{ id: 'alerts', label: 'Alerts', icon: Bell, note: String(HomebrewEditorLogic.getAlerts(c).length || '') },
		{ id: 'setup', label: 'Setup', icon: Settings2 },
		{ id: 'jinxes', label: 'Jinxes', icon: ArrowLeftRight, note: String(c.jinxes.length || '') },
		{ id: 'checks', label: 'Script checks', icon: ClipboardCheck, note: String(c.advice?.length || '') }
	];

	// Things added but left blank, which would otherwise show up empty on the character and in games
	const count = (n: number, one: string, many: string) => n === 0 ? [] : [ n === 1 ? one : `${n} ${many}` ];
	const unfinished = [
		...count(HomebrewCharacterLogic.getReminders(c).filter(r => r.label.trim() === '').length, 'a reminder has no name', 'reminders have no name'),
		...count(HomebrewEditorLogic.getAlerts(c).filter(a => a.text.trim() === '').length, 'an alert has no text', 'alerts have no text'),
		...count(c.jinxes.filter(j => j.text.trim() === '').length, 'a jinx has no text', 'jinxes have no text'),
		...count((c.advice ?? []).filter(a => a.text.trim() === '').length, 'a piece of advice has no text', 'pieces of advice have no text')
	];

	return (
		<EditorLayout
			kind='Homebrew character'
			title={c.name || 'Unnamed character'}
			actions={
				<>
					<ConfirmButton key={c.id} label='Delete' confirmLabel='Delete Character' disabled={props.uses.length > 0} onConfirm={props.onDelete} />
					<Button type='primary' label='Done' onClick={props.onDone} />
				</>
			}
			navLabel='Part of the character'
			sections={sections}
			selectedID={tab}
			onSelect={id => setTab(id as Tab)}
			preview={<CharacterPanel character={c} />}
		>
			<Text type='h2'>{sections.find(s => s.id === tab)?.label}</Text>
			{unfinished.length > 0 ? <Callout type='warning'>Still to finish: {unfinished.join('; ')}. Fill it in or remove it, or it shows up blank.</Callout> : null}
			{getContent()}
		</EditorLayout>
	);
};
