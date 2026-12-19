import * as stylex from '@stylexjs/stylex';
import { BookOpen, ChevronLeft, Copy, FileText, Globe, Play, Plus, Share, Upload, UserRound } from 'lucide-react';
import { type OnlineScript, OnlineScriptLogic } from '../../logic/online-script-logic';
import { font, palette, space } from '../../tokens.stylex';
import { useMemo, useRef, useState } from 'react';
import { Button } from '../controls/button';
import { Callout } from '../controls/callout';
import type { ChangeEvent } from 'react';
import type { Character } from '../../models/character';
import { CharacterLogic } from '../../logic/character-logic';
import { CharacterPanel } from '../panels/character-panel';
import { Expander } from '../controls/expander';
import { FindScriptPanel } from '../panels/script/find-script-panel';
import type { Game } from '../../models/game';
import { HomebrewCharacterEditor } from '../panels/homebrew/homebrew-character-editor';
import { HomebrewCharacterLogic } from '../../logic/homebrew-character-logic';
import { HomebrewScriptEditor } from '../panels/homebrew/homebrew-script-editor';
import { JinxListPanel } from '../panels/script/jinx-list-panel';
import { ListPicker } from '../controls/list-picker';
import { ListPickerLabel } from '../controls/list-picker-label';
import { PageHeader } from '../controls/page-header';
import type { Script } from '../../models/script';
import { ScriptCheckLogic } from '../../logic/script-check-logic';
import { ScriptCheckPanel } from '../panels/script/script-check-panel';
import { ScriptLogic } from '../../logic/script-logic';
import { ScriptPanel } from '../panels/script/script-panel';
import { ScriptSource } from '../../enums/script-source';
import { SearchBox } from '../controls/search-box';
import { Segmented } from '../controls/segmented';
import { Sheet } from '../controls/sheet';
import { Text } from '../controls/text';
import { Utility } from '../../utils/utility';
import { useFeatureFlag } from '../../context/settings-context';

interface Props {
	homebrew: Script[];
	characters: Character[];
	game: Game | null;
	onScriptsChange: (homebrew: Script[]) => void;
	onCharactersChange: (characters: Character[]) => void;
	onCancel: () => void;
	// Starts setting up a new game of this script
	onPlayScript: (scriptID: string) => void;
}

const styles = stylex.create({
	browsePage: {
		height: '100%',
		width: '100%',
		display: 'flex',
		flexDirection: 'column',
		overflow: 'hidden',
		padding: `${space.lg} ${space.xl} ${space.xl} ${space.xl}`,
		gap: space.lg,
		backgroundColor: palette.background,
		color: palette.text
	},
	body: {
		display: 'flex',
		flexDirection: 'row',
		flex: '1 1 0',
		minHeight: 0,
		gap: space.xl
	},
	// The search box stays put while the list under it scrolls
	sidebar: {
		width: '260px',
		flexShrink: 0,
		display: 'flex',
		flexDirection: 'column',
		gap: space.lg
	},
	list: {
		flex: '1 1 0',
		minHeight: 0,
		overflowY: 'auto',
		display: 'flex',
		flexDirection: 'column',
		gap: space.xxl
	},
	section: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm
	},
	empty: {
		fontSize: font.sm,
		color: palette.textDimmed
	},
	// Shown until something is chosen from the list
	placeholder: {
		flex: '1 1 0',
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'center',
		gap: space.sm,
		textAlign: 'center',
		color: palette.textDimmed
	},
	placeholderTitle: {
		marginTop: space.sm,
		color: palette.text,
		fontSize: font.lg,
		fontWeight: '600'
	},
	detail: {
		flex: '1 1 0',
		minWidth: 0,
		display: 'flex',
		flexDirection: 'column',
		gap: space.md
	},
	detailHeader: {
		display: 'flex',
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: space.md
	},
	actions: {
		flexShrink: 0,
		display: 'flex',
		gap: space.sm
	},
	column: {
		flex: '1 1 0',
		overflowY: 'auto',
		display: 'flex',
		flexDirection: 'column',
		gap: space.md
	}
});

export const BrowsePage = (props: Props) => {
	const artwork = useFeatureFlag('artwork');
	const [ section, setSection ] = useState<'scripts' | 'characters'>('scripts');
	const [ selectedID, setSelectedID ] = useState<string | null>(null);
	const [ selectedCharacterID, setSelectedCharacterID ] = useState<string | null>(null);
	const [ editing, setEditing ] = useState<boolean>(false);
	const [ importMessage, setImportMessage ] = useState<{ type: 'warning' | 'error', text: string } | null>(null);
	// Searching botcscripts.com for a script to bring in
	const [ finding, setFinding ] = useState<boolean>(false);
	const fileInput = useRef<HTMLInputElement>(null);

	const [ search, setSearch ] = useState('');
	const searching = ScriptLogic.normaliseSearch(search) !== '';
	const scriptGroups = ScriptLogic.getGroups(ScriptLogic.getScripts(props.homebrew).filter(s => ScriptLogic.matchesSearch(s, search)));
	const matchesCharacter = (c: Character) => [ c.name, c.role, c.ability ].some(text => ScriptLogic.normaliseSearch(text).includes(ScriptLogic.normaliseSearch(search)));
	const officialCharacters = CharacterLogic.getOfficialCharacters();
	const allCharacters = [ ...officialCharacters, ...props.characters ];
	const characterGroups = [
		{ label: 'Built-in characters', characters: officialCharacters.filter(matchesCharacter) },
		{
			label: 'Homebrew characters',
			characters: props.characters
				.filter(matchesCharacter)
				.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true }))
		}
	].filter(g => g.characters.length > 0);

	const groups = section === 'scripts' ?
		scriptGroups.map(g => ({
			label: g.label,
			options: g.scripts.map(s => ({ id: s.id, label: <ListPickerLabel title={s.name || 'Unnamed script'} subtitle={ScriptLogic.getSummary(s)} /> }))
		}))
		:
		characterGroups.map(g => ({
			label: g.label,
			options: g.characters.map(c => ({ id: c.id, label: <ListPickerLabel title={c.name || 'Unnamed character'} subtitle={c.role} /> }))
		}));
	const script = section === 'scripts' ? ScriptLogic.findScript(props.homebrew, selectedID) : null;
	// What the script checker makes of the script, in a few words; empty for a script with nobody to play
	const checkSummary = useMemo(() => script ? ScriptCheckLogic.getSummary(ScriptCheckLogic.check(script)) : '', [ script ]);
	const character = section === 'characters' ? allCharacters.find(c => c.id === selectedCharacterID) ?? null : null;

	const onImport = async (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[ 0 ];
		// Clear it, so picking the same file again still triggers a change
		event.target.value = '';
		if (file) {
			await importFile(file);
		}
	};

	// A script file picked, or dropped onto the page from Files
	const importFile = async (file: File) => importText(file.name, await file.text());

	// A script picked from botcscripts.com comes in the same way as a file
	const importOnline = (found: OnlineScript) => {
		setFinding(false);
		importText(found.name, OnlineScriptLogic.toJSON(found));
	};

	const importText = (name: string, text: string) => {
		const result = ScriptLogic.importJSON(name, text);
		if (result.characters.length > 0) {
			props.onCharactersChange([ ...props.characters, ...result.characters ]);
		}
		if (result.script) {
			onAdd(result.script, false);
		}
		setImportMessage(result.message);
	};

	const onSelect = (id: string, edit: boolean = false) => {
		setSelectedID(section === 'scripts' ? id : null);
		setSelectedCharacterID(section === 'characters' ? id : null);
		setEditing(edit);
		setImportMessage(null);
	};

	const onAdd = (h: Script, edit: boolean) => {
		props.onScriptsChange([ ...props.homebrew, h ]);
		onSelect(h.id, edit);
	};

	const onUpdate = (h: Script) => {
		props.onScriptsChange(ScriptLogic.updateHomebrew(props.homebrew, h));
	};

	const onDelete = (id: string) => {
		props.onScriptsChange(ScriptLogic.removeHomebrew(props.homebrew, id));
		setSelectedID(null);
		setEditing(false);
	};

	const onAddCharacter = () => {
		const c = HomebrewCharacterLogic.create();
		props.onCharactersChange([ ...props.characters, c ]);
		onSelect(c.id, true);
	};

	const onDeleteCharacter = (id: string) => {
		props.onCharactersChange(HomebrewCharacterLogic.removeFromLibrary(props.characters, id));
		setSelectedCharacterID(null);
		setEditing(false);
	};

	const onCopyCharacter = (c: Character) => {
		const copy = HomebrewCharacterLogic.copyAsHomebrew(c);
		props.onCharactersChange([ ...props.characters, copy ]);
		onSelect(copy.id, true);
	};

	const onExportCharacter = (c: Character) => {
		const file = HomebrewCharacterLogic.getExport(c);
		void Utility.share(file.filename, file.json, 'application/json');
	};

	const onExport = (s: Script) => {
		const file = ScriptLogic.getExport(s);
		void Utility.share(file.filename, file.json, 'application/json');
	};

	// Loaded on first use, so the PDF code isn't part of starting the app
	const onExportPDF = async (s: Script) => {
		const { ScriptPDFLogic } = await import('../../logic/script-pdf-logic');
		const file = await ScriptPDFLogic.getExport(s, { artwork: artwork });
		await Utility.share(file.filename, file.bytes, 'application/pdf');
	};

	// Editing takes over the whole page, so the controls have room beside a live preview
	if (editing && script && (script.source === ScriptSource.Homebrew)) {
		return <HomebrewScriptEditor script={script} onChange={onUpdate} onDelete={() => onDelete(script.id)} onDone={() => setEditing(false)} />;
	}
	if (editing && character?.isHomebrew) {
		const uses = HomebrewCharacterLogic.getUses(character, props.homebrew, props.game);
		const addable = props.homebrew.filter(h => ![ ...h.characterIDs, ...(h.otherCharacterIDs ?? []) ].includes(character.id)).map(h => ({ id: h.id, name: h.name || 'Unnamed script' }));
		// A Fabled or Loric joins those the script calls for; anyone else joins its characters
		const addToScript = (id: string) => {
			const target = props.homebrew.find(h => h.id === id);
			if (target) {
				onUpdate(ScriptLogic.scriptRoles.includes(character.role) ? ScriptLogic.addCharacter(target, character.id) : ScriptLogic.toggleOtherCharacter(target, character.id));
			}
		};
		return <HomebrewCharacterEditor character={character} uses={uses} scripts={addable} onAddToScript={addToScript} onChange={u => props.onCharactersChange(HomebrewCharacterLogic.updateLibrary(props.characters, u))} onDelete={() => onDeleteCharacter(character.id)} onDone={() => setEditing(false)} />;
	}

	const scriptCharacters = script ? ScriptLogic.getCharacters(script) : [];
	const jinxedCharacters = character ? allCharacters.filter(other => character.jinxes.some(jinx => jinx.characterID === other.id)) : [];
	const canEdit = script?.source === ScriptSource.Homebrew || character?.isHomebrew;

	return (
		<div
			{...stylex.props(styles.browsePage)}
			onDragOver={
				section === 'scripts' ?
					e => {
						if (e.dataTransfer.types.includes('Files')) {
							e.preventDefault();
						}
					}
					: undefined
			}
			onDrop={
				section === 'scripts' ?
					e => {
						const file = e.dataTransfer.files[ 0 ];
						if (file) {
							e.preventDefault();
							void importFile(file);
						}
					}
					: undefined
			}
		>
			<PageHeader
				title='Browse'
				leading={{ label: '', icon: ChevronLeft, onClick: props.onCancel }}
				actions={
					<>
						{section === 'scripts' ? <Button icon={Globe} label='Find Online' onClick={() => setFinding(true)} /> : null}
						{section === 'scripts' ? <Button icon={Upload} label='Import' onClick={() => fileInput.current?.click()} /> : null}
						<Button icon={Plus} label={section === 'scripts' ? 'New Script' : 'New Character'} onClick={section === 'scripts' ? () => onAdd(ScriptLogic.createHomebrew(), true) : onAddCharacter} />
					</>
				}
			>
				<Segmented
					label='Browse'
					options={[ { id: 'scripts', label: 'Scripts' }, { id: 'characters', label: 'Characters' } ]}
					selectedID={section}
					onChange={id => {
						if (id === 'scripts' || id === 'characters') {
							setSection(id);
						}
					}}
				/>
			</PageHeader>
			{finding ? <Sheet title='Find a script on botcscripts.com' onClose={() => setFinding(false)}><FindScriptPanel onPick={importOnline} /></Sheet> : null}
			{section === 'scripts' ? <input ref={fileInput} type='file' accept='.json,application/json' hidden={true} onChange={e => void onImport(e)} /> : null}
			<div {...stylex.props(styles.body)}>
				<div {...stylex.props(styles.sidebar)}>
					<SearchBox value={search} label={section === 'scripts' ? 'Search scripts' : 'Search characters'} placeholder={section === 'scripts' ? 'Search scripts' : 'Search characters'} onChange={setSearch} />
					<nav aria-label={section === 'scripts' ? 'Scripts' : 'Characters'} {...stylex.props(styles.list)}>
						{groups.map(g => (
							<section key={g.label} {...stylex.props(styles.section)}>
								<Text type='label'>{g.label}</Text>
								<ListPicker options={g.options} selectedID={section === 'scripts' ? selectedID : selectedCharacterID} onChange={id => onSelect(id)} />
							</section>
						))}
						{
							!searching && (section === 'scripts' ? props.homebrew.length === 0 : props.characters.length === 0) ?
								<section {...stylex.props(styles.section)}>
									<Text type='label'>{section === 'scripts' ? 'Homebrew scripts' : 'Homebrew characters'}</Text>
									<div {...stylex.props(styles.empty)}>{section === 'scripts' ? 'None yet: make one with New script, or copy an official script' : 'None yet: make one with New character'}</div>
								</section>
								: null
						}
						{searching && (groups.length === 0) ? <div {...stylex.props(styles.empty)}>No {section} match “{search.trim()}”</div> : null}
					</nav>
				</div>
				<div {...stylex.props(styles.detail)}>
					{(section === 'scripts') && importMessage ? <Callout type={importMessage.type}>{importMessage.text}</Callout> : null}
					{
						script || character ?
							<div {...stylex.props(styles.detail)}>
								<div {...stylex.props(styles.detailHeader)}>
									<div {...stylex.props(styles.actions)}>
										<Button icon={Share} label='Share' onClick={() => script ? onExport(script) : character && onExportCharacter(character)} />
										{script ? <Button icon={FileText} label='PDF' onClick={() => void onExportPDF(script)} /> : null}
										<Button icon={Copy} label='Copy As Homebrew' onClick={() => script ? onAdd(ScriptLogic.copyAsHomebrew(script), true) : character && onCopyCharacter(character)} />
										{canEdit ? <Button label='Edit' onClick={() => setEditing(true)} /> : null}
										{script ? <Button type='primary' icon={Play} label='Play This Script' onClick={() => props.onPlayScript(script.id)} /> : null}
									</div>
								</div>
								<div {...stylex.props(styles.column)}>
									{script ? <ScriptPanel script={script} characters={[ ...scriptCharacters, ...ScriptLogic.getOtherCharacters(script) ]} jinxCharacters={scriptCharacters} /> : null}
									{
										script && checkSummary ?
											<Expander key={script.id} label='Script check' secondary={checkSummary}>
												<ScriptCheckPanel script={script} />
											</Expander>
											: null
									}
									{character ? <><CharacterPanel character={character} /><JinxListPanel characters={[ character, ...jinxedCharacters ]} /></> : null}
								</div>
							</div>
							:
							<div {...stylex.props(styles.placeholder)}>
								{section === 'scripts' ? <BookOpen size={40} strokeWidth={1.5} aria-hidden='true' /> : <UserRound size={40} strokeWidth={1.5} aria-hidden='true' />}
								<div {...stylex.props(styles.placeholderTitle)}>{section === 'scripts' ? 'Choose a script' : 'Choose a character'}</div>
								{section === 'scripts' ? <div>Or drop a script's JSON file anywhere on this page to import it</div> : null}
							</div>
					}
				</div>
			</div>
		</div>
	);
};
