import * as stylex from '@stylexjs/stylex';
import { BookOpen, ClipboardCheck, Plus, ScrollText, Users, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../../controls/button';
import type { Character } from '../../../models/character';
import { CharacterListPanel } from '../script/character-list-panel';
import { CharacterLogic } from '../../../logic/character-logic';
import { Chips } from '../../controls/chips';
import { ConfirmButton } from '../../controls/confirm-button';
import { EditorLayout } from '../../controls/editor-layout';
import { Field } from './field';
import { FieldRow } from './field-row';
import { Multiline } from '../../controls/multiline';
import type { Script } from '../../../models/script';
import { ScriptCheckLogic } from '../../../logic/script-check-logic';
import { ScriptCheckPanel } from '../script/script-check-panel';
import { ScriptLogic } from '../../../logic/script-logic';
import { ScriptPanel } from '../script/script-panel';
import { ScriptType } from '../../../enums/script-type';
import { SearchBox } from '../../controls/search-box';
import { Segmented } from '../../controls/segmented';
import { Text } from '../../controls/text';
import { TextBox } from '../../controls/textbox';
import { space } from '../../../tokens.stylex';

interface Props {
	script: Script;
	onChange: (script: Script) => void;
	onDelete: () => void;
	onDone: () => void;
}

type Tab = 'details' | 'characters' | 'rules' | 'check';

const styles = stylex.create({
	grow: {
		flex: '1 1 0',
		minWidth: 0
	},
	rule: {
		display: 'flex',
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: space.sm
	},
	rules: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm
	}
});

export const HomebrewScriptEditor = (props: Props) => {
	const [ tab, setTab ] = useState<Tab>('details');
	const [ search, setSearch ] = useState<string>('');
	const s = props.script;
	const update = props.onChange;
	const on = ScriptLogic.getCharacters(s);
	const others = ScriptLogic.getOtherCharacters(s);
	// How many problems and warnings the checker has, shown beside its tab so they're noticed while editing
	const concerns = useMemo(() => ScriptCheckLogic.countConcerns(ScriptCheckLogic.check(s)), [ s ]);

	const getDetails = () => {
		return (
			<>
				<Field label='Name'>
					<TextBox value={s.name} placeholder='Script name' maxLength={50} selectOnFocus={s.name === 'New Script'} onChange={name => update({ ...s, name: name })} />
				</Field>
				<Field label='Type' hint='Sets the suggested number of each kind of character'>
					<div>
						<Segmented options={Object.values(ScriptType).map(t => ({ id: t, label: t }))} selectedID={s.type} onChange={id => update({ ...s, type: id as ScriptType })} />
					</div>
				</Field>
				<FieldRow>
					<div {...stylex.props(styles.grow)}>
						<Field label='Author'>
							<TextBox value={s.author ?? ''} placeholder='Who wrote it' maxLength={50} onChange={author => update({ ...s, author: author })} />
						</Field>
					</div>
					<div {...stylex.props(styles.grow)}>
						<Field label='Almanac' hint='A web page about the script'>
							<TextBox value={s.almanac ?? ''} placeholder='https://' maxLength={250} onChange={almanac => update({ ...s, almanac: almanac })} />
						</Field>
					</div>
				</FieldRow>
			</>
		);
	};

	const getRules = () => {
		const rules = s.rules ?? [];
		return (
			<div {...stylex.props(styles.rules)}>
				{
					rules.map((r, n) => (
						<div key={n} {...stylex.props(styles.rule)}>
							<div {...stylex.props(styles.grow)}>
								<Multiline value={r} autoFocus={(r === '') && (n === rules.length - 1)} placeholder='A rule the Storyteller explains at the start' minRows={1} onChange={text => update(ScriptLogic.updateRule(s, n, text.slice(0, ScriptLogic.ruleLength)))} />
							</div>
							<Button type='quiet' icon={X} iconOnly={true} label='Remove rule' onClick={() => update(ScriptLogic.removeRule(s, n))} />
						</div>
					))
				}
				{rules.length === 0 ? <Text type='dimmed'>No custom rules.</Text> : null}
				<div>
					<Button icon={Plus} label='Add Rule' onClick={() => update(ScriptLogic.addRule(s))} />
				</div>
			</div>
		);
	};

	const getCharacters = () => {
		const query = search.trim().toLowerCase();
		const addable = ScriptLogic.getAddableCharacters(s);
		const available = query === '' ? addable : addable.filter(c => c.name.toLowerCase().includes(query) || c.ability.toLowerCase().includes(query));
		return (
			<>
				<Text type='h3'>On this script</Text>
				{/* The counts are compared with the suggested numbers for the script's type */}
				<CharacterListPanel
					characters={on}
					roles={ScriptLogic.scriptRoles}
					getNote={(r, count) => ScriptLogic.getCountLabel(s.type, r, count)}
					isError={(r, count) => ScriptLogic.isOverSuggested(s.type, r, count)}
					action='included'
					onClick={(c: Character) => update(ScriptLogic.removeCharacter(s, c.id))}
				/>
				<Text type='h3'>Add characters</Text>
				<SearchBox value={search} placeholder='Search by name or ability' label='Search characters to add' onChange={setSearch} />
				{available.length === 0 ? <Text type='dimmed'>{query === '' ? 'Every character is on the script.' : `No characters match “${search.trim()}”.`}</Text> : null}
				<CharacterListPanel
					characters={available}
					roles={ScriptLogic.scriptRoles}
					action='add'
					onClick={(c: Character) => update(ScriptLogic.addCharacter(s, c.id))}
					monogramScope={[ ...on, ...addable ]}
				/>
				<Text type='h3'>Fabled and Loric</Text>
				<Text type='dimmed'>Added to the game when this script is chosen</Text>
				<Chips
					options={CharacterLogic.getFabledAndLoric().map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
					selectedIDs={s.otherCharacterIDs ?? []}
					onToggle={id => update(ScriptLogic.toggleOtherCharacter(s, id))}
				/>
			</>
		);
	};

	const getContent = () => {
		switch (tab) {
			case 'details':
				return getDetails();
			case 'characters':
				return getCharacters();
			case 'rules':
				return getRules();
			case 'check':
				return <ScriptCheckPanel script={s} onAdd={id => update(ScriptLogic.addSuggestion(s, id))} />;
		}
	};

	const sections: { id: Tab, label: string, icon: typeof BookOpen, note?: string }[] = [
		{ id: 'details', label: 'Details', icon: BookOpen },
		{ id: 'characters', label: 'Characters', icon: Users, note: String(on.length + others.length) },
		{ id: 'rules', label: 'Rules', icon: ScrollText, note: String(ScriptLogic.getRules(s).length || '') },
		{ id: 'check', label: 'Check', icon: ClipboardCheck, note: String(concerns || '') }
	];

	return (
		<EditorLayout
			kind='Homebrew script'
			title={s.name || 'Unnamed script'}
			actions={
				<>
					<ConfirmButton key={s.id} label='Delete' confirmLabel='Delete Script' onConfirm={props.onDelete} />
					<Button type='primary' label='Done' onClick={props.onDone} />
				</>
			}
			navLabel='Part of the script'
			sections={sections}
			selectedID={tab}
			onSelect={id => setTab(id as Tab)}
			preview={<ScriptPanel script={s} characters={[ ...on, ...others ]} jinxCharacters={on} />}
		>
			<Text type='h2'>{sections.find(x => x.id === tab)?.label}</Text>
			{getContent()}
		</EditorLayout>
	);
};
