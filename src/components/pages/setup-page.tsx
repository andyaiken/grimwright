import * as stylex from '@stylexjs/stylex';
import { type BagChoices, type NewGameData, SetupLogic, type SetupStart } from '../../logic/setup-logic';
import { ChevronLeft, ChevronRight, Dices, type LucideIcon, Play, RotateCcw, ScrollText, Shapes, ShoppingBag, Users } from 'lucide-react';
import type { DraftSettings, DuplicateSetting, JinxSetting, LinkSetting, MulliganSchedule } from '../../models/draft';
import { NightRail, type RailItem } from '../panels/game/sidebars/night-sidebar/night-rail';
import { font, palette, radius, space } from '../../tokens.stylex';
import { useMemo, useState } from 'react';
import { BuffetLogic } from '../../logic/buffet-logic';
import { Button } from '../controls/button';
import { Callout } from '../controls/callout';
import type { Character } from '../../models/character';
import { CharacterLogic } from '../../logic/character-logic';
import { CharacterRow } from '../panels/character-row';
import { Chips } from '../controls/chips';
import { ColourLogic } from '../../logic/colour-logic';
import { ConfirmButton } from '../controls/confirm-button';
import { Divider } from '../controls/divider';
import { DraftLogic } from '../../logic/draft-logic';
import { Expander } from '../controls/expander';
import { GameLogic } from '../../logic/game-logic';
import { GameMode } from '../../enums/game-mode';
import { JinxListPanel } from '../panels/script/jinx-list-panel';
import { ListPicker } from '../controls/list-picker';
import { ListPickerLabel } from '../controls/list-picker-label';
import { ModifierPanel } from '../panels/modifier/modifier-panel';
import { PageHeader } from '../controls/page-header';
import type { RoleCountChanges } from '../../models/game';
import { RoleType } from '../../enums/role-type';
import { RuleListPanel } from '../panels/script/rule-list-panel';
import type { Script } from '../../models/script';
import { ScriptLogic } from '../../logic/script-logic';
import { ScriptPanel } from '../panels/script/script-panel';
import { SearchBox } from '../controls/search-box';
import { Segmented } from '../controls/segmented';
import { Spacer } from '../controls/spacer';
import { Stepper } from '../controls/stepper';
import { Text } from '../controls/text';
import { TextBox } from '../controls/textbox';
import { Toggle } from '../controls/toggle';
import { Utility } from '../../utils/utility';

interface Props {
	setupInfo: SetupStart | null;
	scripts: Script[];
	onStart: (data: NewGameData) => void;
	onCancel: () => void;
	// Starting replaces the saved game, so it asks first
	replacesGame: boolean;
}

type Step = 'players' | 'script' | 'bag' | 'types';

// The third step depends on the mode: the bag in a Standard game; in the buffet modes, how many seats are dealt each type
const getSteps = (mode: GameMode): { id: Step, title: string, icon: LucideIcon }[] => [
	{ id: 'players', title: 'Players', icon: Users },
	{ id: 'script', title: GameLogic.isBuffet(mode) ? 'Pool' : 'Script', icon: ScrollText },
	GameLogic.isBuffet(mode) ? { id: 'types', title: mode === GameMode.SushiBuffet ? 'Draft' : 'Types', icon: Shapes } : { id: 'bag', title: 'Bag', icon: ShoppingBag }
];

const modes: { id: GameMode, description: string }[] = [
	{ id: GameMode.Standard, description: 'Characters are drawn from the bag.' },
	{ id: GameMode.WhaleBuffet, description: 'Each player is dealt a character type, then picks any character of that type.' },
	{ id: GameMode.SushiBuffet, description: 'Each player is dealt a character type, then drafts a character from a few they are offered.' }
];

const bagRoles = [ RoleType.Townsfolk, RoleType.Outsider, RoleType.Minion, RoleType.Demon ];
// The roles whose counts the Storyteller can change; Townsfolk make up the rest
const adjustableRoles = [ RoleType.Outsider, RoleType.Minion, RoleType.Demon ];

const styles = stylex.create({
	setupPage: {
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
	summary: {
		display: 'flex',
		alignItems: 'center',
		flexWrap: 'wrap',
		gap: `${space.sm} ${space.xxl}`
	},
	fact: {
		display: 'flex',
		flexDirection: 'column'
	},
	factLabel: {
		fontSize: font.xs,
		color: palette.textDimmed
	},
	scriptGroup: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm
	},
	dots: {
		display: 'flex',
		flexWrap: 'wrap',
		gap: space.xs,
		alignItems: 'center',
		minHeight: '16px'
	},
	dot: {
		width: '12px',
		height: '12px',
		borderRadius: '50%',
		borderWidth: '2px',
		borderStyle: 'solid'
	},
	// The three steps share out a rail of modest width, rather than stretching across the whole page
	steps: {
		width: '100%',
		maxWidth: '760px',
		margin: '0 auto'
	},
	body: {
		flex: '1 1 0',
		minHeight: 0,
		overflowY: 'auto'
	},
	centred: {
		maxWidth: '760px',
		margin: '0 auto',
		display: 'flex',
		flexDirection: 'column',
		gap: space.lg
	},
	stepButtons: {
		display: 'flex',
		gap: space.sm
	},
	// The script step: the scripts on the left, and the chosen script's sheet beside them; each scrolls on its own
	scriptStep: {
		height: '100%',
		maxWidth: '1240px',
		margin: '0 auto',
		display: 'grid',
		gridTemplateColumns: {
			'default': 'minmax(0, 1fr) minmax(340px, 440px)',
			'@media (max-width: 1000px)': 'minmax(0, 1fr)'
		},
		gap: space.xl
	},
	scriptChooser: {
		minHeight: 0,
		overflowY: 'auto',
		display: 'flex',
		flexDirection: 'column',
		gap: space.lg
	},
	scriptPreview: {
		minHeight: 0,
		overflowY: 'auto',
		display: {
			'default': 'flex',
			'@media (max-width: 1000px)': 'none'
		},
		flexDirection: 'column',
		padding: space.xl,
		borderRadius: radius.medium,
		backgroundColor: palette.backgroundDark
	},
	playerCount: {
		display: 'flex',
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: '10px'
	},
	columns: {
		height: '100%',
		display: 'flex',
		flexDirection: 'row',
		gap: space.lg
	},
	column: {
		flex: '1 1 0',
		minWidth: 0,
		overflowY: 'auto',
		display: 'flex',
		flexDirection: 'column',
		gap: space.md,
		padding: space.md,
		borderRadius: radius.large,
		backgroundColor: palette.backgroundDark
	},
	group: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.xs
	},
	bagChoice: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm,
		padding: `0 ${space.md} ${space.sm} calc(40px + ${space.md} + ${space.md})`
	},
	countChanges: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: space.sm
	},
	countRow: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: space.md,
		padding: `0 ${space.md}`
	},
	// Inside the expander, which has its own padding
	countRowFull: {
		alignSelf: 'stretch',
		padding: 0
	},
	groupHeading: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: space.md,
		padding: `0 ${space.md}`
	},
	error: {
		color: palette.textError
	},
	unavailable: {
		opacity: 0.45
	}
});

export const SetupPage = (props: Props) => {
	const setupInfo = props.setupInfo;
	const initialScript = (setupInfo?.scriptID ?? null) === null
		? null
		: setupInfo?.scriptID === ScriptLogic.allCharactersID
			? ScriptLogic.getAllCharactersScript()
			: props.scripts.find(s => s.id === setupInfo?.scriptID) ?? null;
	// Playing again with the same players (re-racking, or a rematch) keeps how many there are
	const playerNames = setupInfo?.playerNames ?? null;
	const [ players, setPlayers ] = useState<number>(playerNames?.length ?? 8);
	// A re-rack or a rematch keeps the mode
	const [ mode, setMode ] = useState<GameMode>(setupInfo?.mode ?? GameMode.Standard);
	const buffet = GameLogic.isBuffet(mode);
	const steps = getSteps(mode);
	// With nothing else to go on, a Standard game starts on Trouble Brewing, if it suits the player count
	const getDefaultScript = (count: number, gameMode: GameMode) => {
		const tb = GameLogic.isBuffet(gameMode) ? undefined : props.scripts.find(s => s.id === 'tb');
		return tb && SetupLogic.isScriptSuitable(tb, count) ? Utility.copy(tb) : null;
	};
	const [ script, setScript ] = useState<Script | null>(() => initialScript ? Utility.copy(initialScript) : getDefaultScript(playerNames?.length ?? 8, setupInfo?.mode ?? GameMode.Standard));
	// Whether the Storyteller picked the script (here or while browsing), rather than it being the default
	const [ scriptPicked, setScriptPicked ] = useState(initialScript !== null);
	const [ bagIDs, setBagIDs ] = useState<string[]>([]);
	const [ bagChoices, setBagChoices ] = useState<BagChoices>([]);
	const [ bluffIDs, setBluffIDs ] = useState<string[]>([]);
	// A script picked while browsing gets its suggested Fabled and Loric, as if it had been picked here
	const [ otherIDs, setOtherIDs ] = useState<string[]>(() => ((setupInfo?.kind === 'script') && initialScript) ? ScriptLogic.addSuggestedOtherCharacters(initialScript, []) : (setupInfo?.otherCharacterIDs ?? []));
	// While re-racking with the script found, the player count and script are fixed
	const fixed = (setupInfo?.kind === 'rerack') && (initialScript !== null);
	// Re-racking keeps the players and script, so it starts on the bag; otherwise it starts with the players
	const [ step, setStep ] = useState<Step>(fixed ? (GameLogic.isBuffet(setupInfo?.mode ?? GameMode.Standard) ? 'types' : 'bag') : 'players');
	// A small game can use a full script too, but only if the Storyteller asks; not saved between setups
	const [ showFullScripts, setShowFullScripts ] = useState(false);
	const allowFullScripts = showFullScripts && SetupLogic.canOfferFullScripts(players);
	// Changes to the usual character type counts; a re-rack keeps them
	const [ roleCountChanges, setRoleCountChanges ] = useState<RoleCountChanges>(setupInfo?.roleCountChanges ?? {});
	// Sushi Buffet: null means the defaults for the pool; a re-rack keeps the settings
	const [ draftSettings, setDraftSettings ] = useState<DraftSettings | null>(setupInfo?.draftSettings ?? null);

	const bagCharacters = bagIDs.map(CharacterLogic.getCharacter);
	const others = otherIDs.map(CharacterLogic.getCharacter);
	// In the buffet modes there's no bag: these are how many seats are dealt each type
	const counts = buffet
		? { counts: SetupLogic.getDealCounts(players, roleCountChanges), modifiers: [] }
		: GameLogic.getRoleCounts(players, bagCharacters, others, roleCountChanges);
	// The counts without the Storyteller's changes, to show what they would usually be
	const usualCounts = buffet ? SetupLogic.getDealCounts(players) : GameLogic.getRoleCounts(players, bagCharacters, others).counts;
	// Most characters go in once; some can go in more than once, eg the Village Idiot, Legion, or anything the Pope allows
	const getMaxCopies = (c: Character) => SetupLogic.getMaxCopies(players, c, bagCharacters, others);
	const scriptCharacters = useMemo(() => script ? ScriptLogic.getCharacters(script) : [], [ script ]);
	const monograms = useMemo(() => CharacterLogic.getMonograms(scriptCharacters), [ scriptCharacters ]);
	// Teensyville games have no bluffs
	const bluffCount = SetupLogic.getBluffCount(players);

	// Hiding the full scripts drops one that was chosen, as it can no longer be seen
	const onShowFullScripts = (value: boolean) => {
		setShowFullScripts(value);
		if (!value && (script !== null) && !SetupLogic.isScriptSuitable(script, players)) {
			setScript(null);
			setBagIDs([]);
			setBagChoices([]);
			setBluffIDs([]);
		}
	};

	// Sets a role's count by changing how far it is from the usual count
	const onChangeCount = (role: RoleType, value: number) => {
		setRoleCountChanges(changes => ({ ...changes, [ role ]: (changes[ role ] ?? 0) + value - counts.counts[ role ] }));
	};

	const onSelectPlayers = (value: number) => {
		setPlayers(value);
		// The changes were made for the old player count
		setRoleCountChanges({});
		if ((script !== null) && !ScriptLogic.isAllCharacters(script) && !SetupLogic.isScriptSuitable(script, value, showFullScripts)) {
			setScript(getDefaultScript(value, mode));
			setBagIDs([]);
			setBagChoices([]);
			setBluffIDs([]);
		} else if (script === null) {
			setScript(getDefaultScript(value, mode));
		}
	};

	const onSelectScript = (id: string) => {
		const s = id === ScriptLogic.allCharactersID ? ScriptLogic.getAllCharactersScript() : props.scripts.find(s => s.id === id);
		setScript(s || null);
		setScriptPicked(true);
		// Which hidden characters can be drafted depends on the pool
		setDraftSettings(null);
		setBagIDs([]);
		setBagChoices([]);
		setBluffIDs([]);
		// It stays on this step, so the chosen script's sheet can be read before moving on
		if (s) {
			setOtherIDs(ids => ScriptLogic.addSuggestedOtherCharacters(s, ids));
		}
	};

	// The bag and its counts mean something different in each mode, so changing mode starts them again.
	// The buffet modes default to every character; a Standard game can't use that, as there'd be no sensible bag to build from it
	const onSelectMode = (value: GameMode) => {
		setMode(value);
		setBagIDs([]);
		setBagChoices([]);
		setBluffIDs([]);
		setRoleCountChanges({});
		if (GameLogic.isBuffet(value) && (script === null)) {
			setScript(ScriptLogic.getAllCharactersScript());
		}
		if (!GameLogic.isBuffet(value) && (script !== null) && ScriptLogic.isAllCharacters(script)) {
			setScript(getDefaultScript(players, value));
		}
	};

	// A role has room while fewer of its characters are in the bag than it needs
	// (a duplicate can take another role's place, eg the Pope's, so the counts are worked out again with it in)
	const hasRoom = (c: Character) => {
		const ids = [ ...bagIDs, c.id ];
		const after = GameLogic.getRoleCounts(players, ids.map(CharacterLogic.getCharacter), others, roleCountChanges).counts;
		return (ids.length <= players) && bagRoles.every(r => SetupLogic.getBagCharacters(scriptCharacters, ids, r).length <= Math.max(after[ r ], SetupLogic.getBagCharacters(scriptCharacters, bagIDs, r).length));
	};

	const onAdd = (c: Character) => {
		if (!hasRoom(c)) {
			return;
		}
		setBagIDs(ids => SetupLogic.addToBag(ids, c.id, getMaxCopies(c)));
	};

	// Each copy can have a different choice, so remove the one whose row was clicked
	const onRemoveBag = (index: number) => {
		setBagChoices(choices => bagIDs.map((_, n) => choices[n] ?? {}).filter((_, n) => n !== index));
		setBagIDs(ids => ids.filter((_, n) => n !== index));
	};

	// A dot per slot, filled in the role's colour as characters go in; extras beyond the slots show as errors
	const getDots = (filled: number, total: number, role: RoleType | null) => {
		const colour = role ? ColourLogic.roleColour(role) : palette.textDimmed;
		const count = Math.max(total, filled);
		return (
			<span role='img' {...stylex.props(styles.dots)} aria-label={`${filled} of ${total}`}>
				{
					Array.from({ length: count }, (_, i) => (
						<span
							key={i}
							{...stylex.props(styles.dot)}
							style={{ borderColor: i < total ? colour : palette.textError, backgroundColor: i < filled ? (i < total ? colour : palette.textError) : 'transparent' }}
						/>
					))
				}
			</span>
		);
	};

	const getRow = (c: Character, action: 'add' | 'included', onClick?: () => void, key: string = c.id, note?: string) => (
		<CharacterRow key={key} character={c} monogram={monograms.get(c.id) ?? CharacterLogic.getMonogram(c.name)} action={onClick ? action : null} note={note} onClick={onClick} />
	);

	const getSummary = () => (
		<div {...stylex.props(styles.summary)}>
			{
				bagRoles.map(r => (
					<div key={r} {...stylex.props(styles.fact)}>
						<span {...stylex.props(styles.factLabel)}>{CharacterLogic.getPlural(r)}</span>
						{getDots(buffet ? counts.counts[ r ] : SetupLogic.getBagCharacters(scriptCharacters, bagIDs, r).length, counts.counts[ r ], r)}
					</div>
				))
			}
			{
				(bluffCount > 0) && !buffet ?
					<div {...stylex.props(styles.fact)}>
						<span {...stylex.props(styles.factLabel)}>Bluffs</span>
						{getDots(bluffIDs.length, bluffCount, null)}
					</div>
					: null
			}
		</div>
	);

	const getModePicker = () => (
		<>
			<Text type='h2'>Game type</Text>
			<Segmented label='Game type' options={modes.map(m => ({ id: m.id, label: m.id }))} selectedID={mode} onChange={id => onSelectMode(id as GameMode)} />
			<Text type='dimmed'>{modes.find(m => m.id === mode)?.description}</Text>
		</>
	);

	const getPlayersStep = () => (
		<div {...stylex.props(styles.centred)}>
			{
				playerNames ?
					<Callout>{setupInfo?.kind === 'rerack' ? 'Re-racking' : 'Playing again'} for {playerNames.every(SetupLogic.isDefaultName) ? `the same ${playerNames.length} players` : playerNames.join(', ')}.</Callout>
					:
					<>
						<Text type='h2'>How many players?</Text>
						<div {...stylex.props(styles.playerCount)}>
							<Stepper label='Players' value={players} min={5} max={15} onChange={onSelectPlayers} />
							{getSummary()}
						</div>
						<Text type='dimmed'>You name the players and seat them once the game starts, so names can go round the table as people sit down.</Text>
					</>
			}
			{getModePicker()}
			{
				fixed ?
					null
					:
					<div>
						{
							// With a script already picked (eg from browsing), skip past choosing one; the default still gets shown
							script && (scriptPicked || buffet) ?
								<Button type='primary' label={`Next: ${steps[ 2 ].title}`} trailingIcon={ChevronRight} onClick={() => setStep(buffet ? 'types' : 'bag')} />
								:
								<Button type='primary' label={buffet ? 'Next: Pool' : 'Next: Script'} trailingIcon={ChevronRight} onClick={() => setStep('script')} />
						}
					</div>
			}
		</div>
	);

	const [ search, setSearch ] = useState('');
	const searched = props.scripts.filter(s => ScriptLogic.matchesSearch(s, search));
	const scriptGroups = ScriptLogic.getGroups(SetupLogic.getScriptsForPlayers(searched, players));
	// Full scripts come after the Teensyville ones, so the usual choice stays first
	const fullScriptGroups = allowFullScripts
		? ScriptLogic.getGroups(SetupLogic.getScriptsForPlayers(searched, players, true).filter(s => !SetupLogic.isScriptSuitable(s, players)))
		: [];

	const getScriptGroups = (groups: { label: string, scripts: Script[] }[], prefix: string) => groups.map(g => (
		<section key={`${prefix}-${g.label}`} {...stylex.props(styles.scriptGroup)}>
			<Text type='label'>{g.label}</Text>
			<ListPicker
				layout='grid'
				options={g.scripts.map(s => ({ id: s.id, label: <ListPickerLabel title={s.name || 'Unnamed script'} subtitle={ScriptLogic.getSummary(s)} /> }))}
				selectedID={script ? script.id : null}
				onChange={onSelectScript}
			/>
		</section>
	));

	const getScriptStep = () => fixed
		? (
			<div {...stylex.props(styles.centred)}>
				<Callout>Re-racking keeps the {buffet ? 'pool' : 'script'}: {script?.name}.</Callout>
			</div>
		)
		: (
			<div {...stylex.props(styles.scriptStep)}>
				<div {...stylex.props(styles.scriptChooser)}>
					<Text type='h2'>{buffet ? 'Which characters can players pick from?' : 'Which script?'}</Text>
					{
						buffet ?
							<ListPicker
								layout='grid'
								options={[ { id: ScriptLogic.allCharactersID, label: <ListPickerLabel title='All characters' subtitle='Every official and homebrew character' /> } ]}
								selectedID={script ? script.id : null}
								onChange={onSelectScript}
							/>
							: null
					}
					<SearchBox value={search} label='Search scripts' placeholder='Search scripts' onChange={setSearch} />
					{
						(scriptGroups.length === 0) && (fullScriptGroups.length === 0) ?
							<Text type='dimmed'>
								{
									search.trim()
										? `No scripts match “${search.trim()}”`
										: SetupLogic.canOfferFullScripts(players) ? 'There are no scripts for 5 or 6 players yet.' : 'There are no scripts for this many players yet.'
								}
							</Text>
							: null
					}
					{getScriptGroups(scriptGroups, 'suited')}
					{
						SetupLogic.canOfferFullScripts(players) ?
							<Toggle
								label='Show full scripts'
								description='Scripts written for 7 or more players can be used in a smaller game too'
								checked={showFullScripts}
								onChange={onShowFullScripts}
							/>
							: null
					}
					{getScriptGroups(fullScriptGroups, 'full')}
					<div {...stylex.props(styles.stepButtons)}>
						<Button type='quiet' icon={ChevronLeft} label='Back: Players' onClick={() => setStep('players')} />
						{script ? <Button type='primary' label={`Next: ${steps[ 2 ].title}`} trailingIcon={ChevronRight} onClick={() => setStep(buffet ? 'types' : 'bag')} /> : null}
					</div>
				</div>
				{
					script ?
						<aside aria-label='Chosen script' {...stylex.props(styles.scriptPreview)}>
							<ScriptPanel script={script} characters={[ ...scriptCharacters, ...ScriptLogic.getOtherCharacters(script) ]} jinxCharacters={scriptCharacters} />
						</aside>
						: null
				}
			</div>
		);

	// Most games use no Fabled or Loric, so they're tucked away; a re-rack that carries some over starts open
	const getOthers = () => (
		<Expander label='Fabled and Loric' secondary={otherIDs.length > 0 ? `${otherIDs.length} chosen` : undefined} startOpen={otherIDs.length > 0}>
			<Chips
				options={CharacterLogic.getFabledAndLoric().map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
				selectedIDs={otherIDs}
				onToggle={id => setOtherIDs(ids => Utility.toggle(ids, id))}
			/>
		</Expander>
	);

	// Few games change how many of each type the bag needs, so it's tucked away; a re-rack that carries changes over starts open
	const getCountChanges = () => {
		const changed = SetupLogic.hasRoleCountChanges(roleCountChanges);
		return (
			<Expander label='Adjust the counts' secondary={changed ? 'Changed' : undefined} startOpen={changed}>
				<div {...stylex.props(styles.countChanges)}>
					<Text type='dimmed'>Change how many of each character type the bag needs.</Text>
					{
						adjustableRoles.map(r => (
							<div key={r} {...stylex.props(styles.countRow, styles.countRowFull)}>
								<Text type='label'>{CharacterLogic.getPlural(r)}</Text>
								<Stepper label={CharacterLogic.getPlural(r)} value={counts.counts[ r ]} min={0} max={counts.counts[ r ] + counts.counts[ RoleType.Townsfolk ]} onChange={value => onChangeCount(r, value)} />
							</div>
						))
					}
					<Button type='quiet' icon={RotateCcw} label='Use The Usual Counts' disabled={!changed} onClick={() => setRoleCountChanges({})} />
				</div>
			</Expander>
		);
	};

	// Whale Buffet: the bluffs are chosen before anyone picks, so one may need swapping once the picks are in
	const getBuffetBluffs = () => {
		if (!script || (bluffCount === 0)) {
			return null;
		}
		const candidates = BuffetLogic.getBluffCandidates({ script });
		return (
			<>
				<Divider />
				<div {...stylex.props(styles.groupHeading)}>
					<Text type='h3'>Bluffs: {bluffIDs.length} of {bluffCount}</Text>
					<Button icon={Dices} label='Fill Randomly' disabled={bluffIDs.length >= bluffCount} onClick={() => setBluffIDs(ids => BuffetLogic.fillBluffs(candidates, ids, bluffCount))} />
				</div>
				<Text type='dimmed'>Nobody has picked yet, so a bluff might end up in play. You can swap it once the picks are in.</Text>
				<Expander label='Choose bluffs' secondary={bluffIDs.map(id => CharacterLogic.getName(id)).join(', ') || undefined}>
					<Chips
						options={candidates.map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
						selectedIDs={bluffIDs}
						onToggle={id => setBluffIDs(ids => ids.includes(id) ? ids.filter(x => x !== id) : SetupLogic.addToBluffs(players, ids, id))}
					/>
				</Expander>
			</>
		);
	};

	// Sushi Buffet: how the offers are made
	const getDraftSettings = () => {
		if (!script) {
			return null;
		}
		const settings = draftSettings ?? DraftLogic.getDefaultSettings(script);
		const update = (changes: Partial<DraftSettings>) => setDraftSettings({ ...settings, ...changes });
		const hidden = DraftLogic.getHiddenInPool(script);
		const torExcluded = DraftLogic.getTorExcludedInPool(script);
		const torLoricID = 'tor';
		// Each seat sees three characters and may see more after mulligans, so a pool with fewer than three per seat of a type will run short
		const small = DraftLogic.isPoolSmall(script, counts.counts, settings);
		return (
			<>
				<Divider />
				<Text type='h3'>Offers</Text>
				<Spacer>
					<Text type='label'>Mulligans</Text>
					<Segmented
						label='Mulligans'
						options={[
							{ id: '3-2-1', label: '3, then 2, then 1' },
							{ id: '3-1', label: '3, then 1' },
							{ id: 'none', label: 'None' }
						]}
						selectedID={settings.mulligans}
						onChange={id => update({ mulligans: id as MulliganSchedule })}
					/>
					<Text type='dimmed'>How many characters each offer has. A player can swap an offer for a smaller one.</Text>
				</Spacer>
				<Toggle
					label='Recycle unchosen characters'
					description={small ? 'The pool is small for this many players, so this is suggested.' : 'Characters a player turned down can be offered again.'}
					checked={settings.recycle}
					onChange={value => update({ recycle: value })}
				/>
				<Toggle
					label='Ivory draft'
					description='At most one character that can change a player&apos;s alignment.'
					checked={settings.ivory}
					onChange={value => update({ ivory: value })}
				/>
				<Spacer>
					<Text type='label'>Jinxed characters</Text>
					<Segmented
						label='Jinxed characters'
						options={[
							{ id: 'allow', label: 'Allow' },
							{ id: 'reduce', label: 'Reduce' },
							{ id: 'block', label: 'Block' }
						]}
						selectedID={settings.jinxes}
						onChange={id => update({ jinxes: id as JinxSetting })}
					/>
					<Text type='dimmed'>What happens to a character with a jinx against one already drafted. Reduce makes it half as likely.</Text>
				</Spacer>
				<Spacer>
					<Text type='label'>Linked characters</Text>
					<Segmented
						label='Linked characters'
						options={[
							{ id: 'unlinked', label: 'Unlinked' },
							{ id: 'needs', label: 'Needs' },
							{ id: 'adds', label: 'Adds' }
						]}
						selectedID={settings.linked}
						onChange={id => update({ linked: id as LinkSetting })}
					/>
					<Text type='dimmed'>
						{
							{
								unlinked: 'A character that needs another in play (eg the Huntsman and the Damsel) is drafted like any other.',
								needs: 'A character that needs another in play is only offered once the other has been drafted.',
								adds: 'Drafting a character that needs another in play gives the other to a seat still to draft.'
							}[ settings.linked ]
						}
					</Text>
				</Spacer>
				<Spacer>
					<Text type='label'>Duplicates</Text>
					<Segmented
						label='Duplicates'
						options={[
							{ id: 'none', label: 'None' },
							{ id: 'standard', label: 'Standard' },
							{ id: 'more', label: 'More' },
							{ id: 'lots', label: 'Lots' }
						]}
						selectedID={settings.duplicates}
						onChange={id => update({ duplicates: id as DuplicateSetting })}
					/>
					<Text type='dimmed'>Whether a character already drafted can be offered again. More and Lots make it a quarter or two fifths of each offer.</Text>
				</Spacer>
				<Toggle
					label='Tor'
					description='Players draft blind: cards show only how each ability is used, eg Each Night* or Once per Game. Some characters leave the pool.'
					checked={settings.tor}
					onChange={value => {
						update({ tor: value });
						// The Tor Loric comes and goes with the switch, so the grimoire shows the game is played with it
						setOtherIDs(ids => value ? (ids.includes(torLoricID) ? ids : [ ...ids, torLoricID ]) : ids.filter(id => id !== torLoricID));
					}}
				/>
				{
					settings.tor && (torExcluded.length > 0) ?
						<>
							<Text type='dimmed'>Left out with Tor. Turn one on to put it back in the pool. You might also want to take the Princess and the Golem out of the pool.</Text>
							{
								torExcluded.map(c => (
									<Toggle
										key={c.id}
										label={c.name}
										checked={settings.torIncludedIDs.includes(c.id)}
										onChange={value => update({ torIncludedIDs: value ? [ ...settings.torIncludedIDs, c.id ] : settings.torIncludedIDs.filter(id => id !== c.id) })}
									/>
								))
							}
						</>
						: null
				}
				{
					hidden.length > 0 ?
						<>
							<Text type='h3'>Hidden characters</Text>
							<Text type='dimmed'>They&apos;re never offered, but during the draft you can make a player one of them.</Text>
							{
								hidden.map(c => (
									<Toggle
										key={c.id}
										label={c.name}
										checked={settings.hiddenIDs.includes(c.id)}
										onChange={value => update({ hiddenIDs: value ? [ ...settings.hiddenIDs, c.id ] : settings.hiddenIDs.filter(id => id !== c.id) })}
									/>
								))
							}
						</>
						: null
				}
			</>
		);
	};

	// The buffet modes: how many seats are dealt each type; Townsfolk make up the rest
	const getTypesStep = () => {
		if (!script) {
			return <div {...stylex.props(styles.centred)}><Callout>Choose a pool first.</Callout></div>;
		}

		return (
			<div {...stylex.props(styles.centred)}>
				<Text type='h2'>How many of each type?</Text>
				<Text type='dimmed'>When the game starts, each seat is dealt one of these types at random. You can change a seat&apos;s type during setup.</Text>
				{
					bagRoles.map(r => {
						const usual = usualCounts[ r ] !== counts.counts[ r ] ? ` (usually ${usualCounts[ r ]})` : '';
						return (
							<div key={r} {...stylex.props(styles.countRow)}>
								<Text type='label'>{CharacterLogic.getPlural(r)}: {counts.counts[ r ]}{usual}</Text>
								{
									adjustableRoles.includes(r) ?
										<Stepper label={CharacterLogic.getPlural(r)} value={counts.counts[ r ]} min={0} max={counts.counts[ r ] + counts.counts[ RoleType.Townsfolk ]} onChange={value => onChangeCount(r, value)} />
										: getDots(counts.counts[ r ], counts.counts[ r ], r)
								}
							</div>
						);
					})
				}
				{mode === GameMode.WhaleBuffet ? getBuffetBluffs() : null}
				{mode === GameMode.SushiBuffet ? getDraftSettings() : null}
				<Divider />
				{getOthers()}
			</div>
		);
	};

	// Bluffs are good characters that aren't in the bag; once they're all chosen, only those stay on show, so a swap starts by taking one out
	const getBluffChips = () => {
		const full = bluffIDs.length >= bluffCount;
		const candidates = scriptCharacters.filter(c => bluffIDs.includes(c.id) || (!full && SetupLogic.bluffRoles.includes(c.role) && !bagIDs.includes(c.id)));
		return (
			<Chips
				options={candidates.map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
				selectedIDs={bluffIDs}
				onToggle={id => setBluffIDs(ids => ids.includes(id) ? SetupLogic.removeOne(ids, id) : SetupLogic.addToBluffs(players, ids, id))}
			/>
		);
	};

	const getBagStep = () => {
		if (!script) {
			return <div {...stylex.props(styles.centred)}><Callout>Choose a script first.</Callout></div>;
		}

		return (
			<div {...stylex.props(styles.columns)}>
				<div {...stylex.props(styles.column)}>
					<div {...stylex.props(styles.groupHeading)}>
						<Text type='h3'>Characters</Text>
					</div>
					{
						bagRoles.map(r => {
							const list = SetupLogic.getAddableCharacters(scriptCharacters, r, bagIDs, bluffIDs, getMaxCopies);
							if (list.length === 0) {
								return null;
							}
							return (
								<section key={r} {...stylex.props(styles.group)}>
									<div {...stylex.props(styles.groupHeading)}><Text type='label'>{CharacterLogic.getPlural(r)}</Text></div>
									{
										list.map(c => {
											// A character that's already in shows how many copies are, so adding another is clearly a duplicate
											const inBag = SetupLogic.countCopies(bagIDs, c.id);
											const note = inBag > 0 ? `${inBag} in the bag` : undefined;
											return hasRoom(c) ?
												getRow(c, 'add', () => onAdd(c), c.id, note)
												: <div key={c.id} {...stylex.props(styles.unavailable)}>{getRow(c, 'add', undefined, c.id, note)}</div>;
										})
									}
								</section>
							);
						})
					}
				</div>
				<div {...stylex.props(styles.column)}>
					<div {...stylex.props(styles.groupHeading)}>
						<Text type='h3'>Chosen</Text>
						<Button
							icon={Dices}
							label='Fill The Rest Randomly'
							disabled={(bagIDs.length >= players) && (bluffIDs.length >= bluffCount)}
							onClick={() => {
								const filled = SetupLogic.fillBag(players, scriptCharacters, bagIDs, bluffIDs, others, bagChoices, roleCountChanges);
								setBagIDs(filled.bagIDs);
								setBluffIDs(filled.bluffIDs);
							}}
						/>
					</div>
					{script ? <RuleListPanel script={script} labelled={true} /> : null}
					{counts.modifiers.map(m => <Callout key={`${m.characterID}-${m.modifier.id}`}><ModifierPanel modifier={m.modifier} owner={CharacterLogic.getCharacter(m.characterID).name} display='summary' /></Callout>)}
					<JinxListPanel
						characters={[
							...SetupLogic.getSelectedCharacters(scriptCharacters, [ ...bagIDs, ...bluffIDs ]),
							...SetupLogic.getSelectedCharacters(CharacterLogic.getFabledAndLoric(), otherIDs)
						]}
					/>
					{
						bagRoles.map(r => {
							const count = counts.counts[ r ];
							const usual = usualCounts[ r ] !== count ? ` (usually ${usualCounts[ r ]})` : '';
							const list = bagCharacters.map((character, index) => ({ character, index })).filter(item => item.character.role === r);
							if ((count === 0) && (list.length === 0)) {
								return null;
							}
							const over = SetupLogic.isRoleOverfull(scriptCharacters, bagIDs, r, count);
							return (
								<section key={r} {...stylex.props(styles.group)}>
									<div {...stylex.props(styles.groupHeading)}>
										<Text type='label' error={over}>{CharacterLogic.getPlural(r)}: {list.length} of {count}{usual}</Text>
										{getDots(list.length, count, r)}
									</div>
									{list.map(({ character, index }) => (
										<div key={`${character.id}-${index}`}>
											{getRow(character, 'included', () => onRemoveBag(index))}
											{SetupLogic.getBagCharacterEffects(character).map(({ modifier, effect }) => {
												const options = SetupLogic.getBagChoiceOptions(scriptCharacters, bagIDs, otherIDs, effect);
												const selected = bagChoices[index]?.[effect.id] ?? '';
												const choice = options.find(c => c.id === selected);
												const secondary = choice?.name ?? (selected ? 'Choose again' : options.length === 0 ? 'No eligible characters' : 'Choice required');
												return (
													<section key={`${modifier.id}-${effect.id}`} {...stylex.props(styles.bagChoice)}>
														<Expander label='Choose character' secondary={secondary}>
															<Spacer>
																<Text>{modifier.data.text}</Text>
																{selected && !choice ? <Text type='dimmed'>The previous choice is no longer available. Choose again.</Text> : null}
																{options.length === 0 ? <Text type='dimmed'>No eligible characters on this script.</Text> : null}
																<Chips
																	options={options.map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
																	selectedIDs={choice ? [ selected ] : []}
																	onToggle={id => setBagChoices(choices => bagIDs.map((_, n) => n === index
																		? { ...choices[n], [effect.id]: selected === id ? '' : id }
																		: choices[n] ?? {}))}
																/>
															</Spacer>
														</Expander>
													</section>
												);
											})}
											{SetupLogic.getBagSecretEffects(character).map(({ modifier, effect }) => {
												const text = bagChoices[index]?.[effect.id] ?? '';
												return (
													<section key={`${modifier.id}-${effect.id}`} {...stylex.props(styles.bagChoice)}>
														<Expander label={`Choose ${(effect.data.label || 'secret').toLowerCase()}`} secondary={text.trim() ? `“${text.trim()}”` : 'Optional'}>
															<Spacer>
																<Text>{modifier.data.text}</Text>
																<TextBox
																	value={text}
																	placeholder='Leave blank to choose it later'
																	maxLength={100}
																	onChange={value => setBagChoices(choices => bagIDs.map((_, n) => n === index
																		? { ...choices[n], [effect.id]: value }
																		: choices[n] ?? {}))}
																/>
															</Spacer>
														</Expander>
													</section>
												);
											})}
										</div>
									))}
								</section>
							);
						})
					}
					{
						bluffCount > 0 ?
							<>
								<Divider />
								<section {...stylex.props(styles.group)}>
									<div {...stylex.props(styles.groupHeading)}>
										<Text type='label'>Bluffs: {bluffIDs.length} of {bluffCount}</Text>
										{getDots(bluffIDs.length, bluffCount, null)}
									</div>
									{getBluffChips()}
								</section>
							</>
							: null
					}
					<Divider />
					{getOthers()}
					{getCountChanges()}
				</div>
			</div>
		);
	};

	const canStart = (script !== null) && (buffet
		? bagRoles.every(r => counts.counts[ r ] >= 0)
		: (bagIDs.length === players) && SetupLogic.areBagChoicesComplete(scriptCharacters, bagCharacters, otherIDs, bagChoices));
	const start = () => props.onStart(buffet
		? {
			players,
			script: script!,
			bagIDs: [],
			bluffIDs: mode === GameMode.WhaleBuffet ? bluffIDs.slice(0, bluffCount) : [],
			otherCharacterIDs: otherIDs,
			bagChoices: [],
			roleCountChanges,
			mode,
			draftSettings: mode === GameMode.SushiBuffet ? (draftSettings ?? DraftLogic.getDefaultSettings(script!)) : undefined
		}
		: { players, script: script!, bagIDs, bluffIDs, otherCharacterIDs: otherIDs, bagChoices, roleCountChanges, mode });

	// The rail shows each step's choice so far, ticking it off once it's made
	const done: Record<Step, boolean> = {
		players: fixed || (script !== null),
		script: script !== null,
		bag: canStart,
		types: canStart
	};
	const evil = counts.counts[ RoleType.Minion ] + counts.counts[ RoleType.Demon ];
	const details: Record<Step, string> = {
		players: buffet ? `${players} players, ${mode}` : `${players} players`,
		script: script ? script.name : 'Not chosen',
		bag: script ? `${bagIDs.length} of ${players}` : 'After script',
		types: script ? `${players - evil} good, ${evil} evil` : 'After pool'
	};
	const railItems: RailItem[] = steps.map(s => ({
		id: s.id,
		monogram: null,
		icon: s.icon,
		role: null,
		title: s.title,
		detail: details[ s.id ],
		complete: done[ s.id ]
	}));

	return (
		<div {...stylex.props(styles.setupPage)}>
			<PageHeader
				title='New Game'
				leading={{ label: 'Cancel', onClick: props.onCancel }}
				actions={
					props.replacesGame ?
						<ConfirmButton
							type='primary'
							icon={Play}
							label='Start'
							confirmLabel='Replace It'
							message='There is a game in progress. Starting this one replaces it.'
							disabled={!canStart}
							onConfirm={start}
						/>
						:
						<Button type='primary' icon={Play} label='Start' disabled={!canStart} onClick={start} />
				}
			/>
			<div {...stylex.props(styles.steps)}>
				<NightRail label='Setup steps' fill={true} items={railItems} selectedID={step} onSelect={id => setStep(id as Step)} />
			</div>
			<div {...stylex.props(styles.body)}>
				{step === 'players' ? getPlayersStep() : null}
				{step === 'script' ? getScriptStep() : null}
				{step === 'bag' ? getBagStep() : null}
				{step === 'types' ? getTypesStep() : null}
			</div>
		</div>
	);
};
