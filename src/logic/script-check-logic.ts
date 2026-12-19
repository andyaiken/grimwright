import type { ScriptAdvice, ScriptAdviceCondition, ScriptFinding, ScriptFindingKind } from '../models/script-advice';
import { AbilityStyle } from '../enums/ability-style';
import { AlignmentType } from '../enums/alignment-type';
import { BagAdjustmentType } from '../enums/bag-adjustment-type';
import type { Character } from '../models/character';
import { CharacterLogic } from './character-logic';
import { EffectType } from '../enums/effect-type';
import { GameLogic } from './game-logic';
import { ModifierType } from '../enums/modifier-type';
import { RoleType } from '../enums/role-type';
import type { Script } from '../models/script';
import { ScriptLogic } from './script-logic';
import { ScriptTrait } from '../enums/script-trait';
import { ScriptType } from '../enums/script-type';
import { ShowPlayerType } from '../enums/show-player-type';

// The characters players can be: Travellers come and go, so the checks don't count on them
const coreRoles = [ RoleType.Townsfolk, RoleType.Outsider, RoleType.Minion, RoleType.Demon ];

// The traits that mean what a good player learns might not be true
const misinformation = [ ScriptTrait.Drunkenness, ScriptTrait.Poisoning, ScriptTrait.Misregistration, ScriptTrait.FalseInformation ];

// The steps that tell a player something
const informationSteps = [ ShowPlayerType.Character, ShowPlayerType.Player, ShowPlayerType.Role, ShowPlayerType.Alignment, ShowPlayerType.YesNo, ShowPlayerType.Number, ShowPlayerType.Grimoire ];

// Things that give a character away when it's the only one on the script that can do them
const giveaways: { trait: ScriptTrait, title: string, text: string }[] = [
	{ trait: ScriptTrait.ExtraNightDeath, title: 'can cause an extra death at night', text: 'When more players die in a night than the Demon could have killed, everyone knows it\'s in play.' },
	{ trait: ScriptTrait.NoNightDeath, title: 'can stop a death at night', text: 'A night with no death tells everyone it\'s in play.' },
	{ trait: ScriptTrait.Resurrection, title: 'can bring a player back to life', text: 'A player coming back to life tells everyone it\'s in play.' },
	{ trait: ScriptTrait.ExecutionSurvival, title: 'can survive execution', text: 'An execution that fails tells everyone it\'s in play.' }
];

// How Townsfolk abilities are used; a full script usually has some of each
const townsfolkStyles: { styles: AbilityStyle[], label: string }[] = [
	{ styles: [ AbilityStyle.FirstNight ], label: 'only on the first night' },
	{ styles: [ AbilityStyle.EachNight, AbilityStyle.EachNightStar ], label: 'every night' },
	{ styles: [ AbilityStyle.OncePerGame ], label: 'once per game' },
	{ styles: [ AbilityStyle.Triggered, AbilityStyle.Passive ], label: 'without being used (a passive or triggered ability)' }
];

// What games on the script will be like
const expectations: { trait: ScriptTrait, min: number, title: string, text: string }[] = [
	{ trait: ScriptTrait.ExtraNightDeath, min: 2, title: 'More than one player can die in a night', text: 'A night\'s deaths don\'t show how many the Demon killed.' },
	{ trait: ScriptTrait.ExecutionSurvival, min: 2, title: 'Executions can fail', text: 'An executed player might not die.' },
	{ trait: ScriptTrait.Resurrection, min: 2, title: 'Dead players can come back to life', text: 'Death isn\'t always the end.' },
	{ trait: ScriptTrait.CharacterChange, min: 1, title: 'Characters can change during the game', text: 'A player might not stay what they started as.' },
	{ trait: ScriptTrait.ExtraEvil, min: 1, title: 'A player can join the evil team', text: 'The evil team might grow during the game.' },
	{ trait: ScriptTrait.Madness, min: 1, title: 'Madness is in play', text: 'Players may have to argue for things they know aren\'t true.' },
	{ trait: ScriptTrait.WinCondition, min: 1, title: 'There are other ways to win or lose', text: 'The game can end without the Demon dying or only two players being left alive.' },
	{ trait: ScriptTrait.Expert, min: 1, title: 'Best with an experienced group', text: 'These characters are hard to play or to run.' }
];

interface Context {
	script: Script;
	// The characters players can be
	core: Character[];
	// Every character on the script, with its Travellers, Fabled and Loric
	listed: Character[];
	// The characters players can be that aren't on the script
	pool: Character[];
	type: ScriptType;
}

export class ScriptCheckLogic {
	// Each trait, with what it means for a character to have it
	static traits: { trait: ScriptTrait, label: string, description: string }[] = [
		{ trait: ScriptTrait.Information, label: 'Learns things', description: 'Learns something about the game' },
		{ trait: ScriptTrait.Drunkenness, label: 'Causes drunkenness', description: 'Can make a player drunk' },
		{ trait: ScriptTrait.Poisoning, label: 'Causes poisoning', description: 'Can poison a player' },
		{ trait: ScriptTrait.Misregistration, label: 'Registers falsely', description: 'Can make a player register as another alignment or type' },
		{ trait: ScriptTrait.FalseInformation, label: 'Other false information', description: 'Can make what good players learn false in some other way' },
		{ trait: ScriptTrait.OutsiderCount, label: 'Changes the Outsider count', description: 'Changes how many Outsiders are in play' },
		{ trait: ScriptTrait.ExtraNightDeath, label: 'Extra night deaths', description: 'Can cause an extra death at night' },
		{ trait: ScriptTrait.NoNightDeath, label: 'Stops night deaths', description: 'Can cause a night with no death' },
		{ trait: ScriptTrait.Resurrection, label: 'Resurrection', description: 'Can bring a dead player back to life' },
		{ trait: ScriptTrait.ExecutionSurvival, label: 'Survives execution', description: 'Can stop an executed player dying' },
		{ trait: ScriptTrait.ExtraEvil, label: 'Adds to evil', description: 'Can add a player to the evil team' },
		{ trait: ScriptTrait.CharacterChange, label: 'Changes characters', description: 'Can change which character a player is' },
		{ trait: ScriptTrait.Madness, label: 'Madness', description: 'Uses madness' },
		{ trait: ScriptTrait.WinCondition, label: 'Win condition', description: 'Adds another way to win or lose' },
		{ trait: ScriptTrait.Expert, label: 'For experts', description: 'Hard to play or to run' }
	];

	static getTraitLabel = (trait: ScriptTrait) => {
		return ScriptCheckLogic.traits.find(t => t.trait === trait)?.label ?? trait;
	};

	// #region Traits

	// A character's traits: the ones it was given, or for a homebrew character whose author hasn't chosen any, the ones that can be worked out
	static getTraits = (character: Character): ScriptTrait[] => {
		return character.traits ?? ScriptCheckLogic.deriveTraits(character);
	};

	// The traits that show in how a character is built: its night steps, its reminders' effects, and its bag changes
	static deriveTraits = (character: Character): ScriptTrait[] => {
		const found = new Set<ScriptTrait>();

		if ([ ...character.wakesFirstNight, ...character.wakesOtherNights ].some(step => informationSteps.includes(step.type))) {
			found.add(ScriptTrait.Information);
		}

		character.modifiers.forEach(m => {
			if (m.type === ModifierType.PlayerModifier) {
				m.data.effects.forEach(e => {
					switch (e.type) {
						case EffectType.IsDrunk:
							found.add(ScriptTrait.Drunkenness);
							break;
						case EffectType.IsPoisoned:
							found.add(ScriptTrait.Poisoning);
							break;
						case EffectType.CanRegisterAs:
							// A reminder that only fools its owner's ability (eg a red herring) doesn't mislead anyone else
							if (!e.data.onlyToOwner) {
								found.add(ScriptTrait.Misregistration);
							}
							break;
						case EffectType.IsProtected:
							if (e.data.fromMurder) {
								found.add(ScriptTrait.NoNightDeath);
							}
							if (e.data.fromExecution) {
								found.add(ScriptTrait.ExecutionSurvival);
							}
							break;
						case EffectType.IsMadAs:
							found.add(ScriptTrait.Madness);
							break;
						case EffectType.HasWinCondition:
							found.add(ScriptTrait.WinCondition);
							break;
					}
				});
			} else if (m.type === ModifierType.BagModifier) {
				if (m.data.adjustments.some(a => ScriptCheckLogic.changesOutsiderCount(character, a))) {
					found.add(ScriptTrait.OutsiderCount);
				}
			}
		});

		if (character.buffet?.changesAlignment) {
			found.add(ScriptTrait.ExtraEvil);
		}

		// In the order the traits are listed
		return ScriptCheckLogic.traits.map(t => t.trait).filter(t => found.has(t));
	};

	private static changesOutsiderCount = (character: Character, adjustment: Extract<Character[ 'modifiers' ][ number ], { type: ModifierType.BagModifier }>[ 'data' ][ 'adjustments' ][ number ]) => {
		switch (adjustment.type) {
			case BagAdjustmentType.ChangeRoleCount:
				return (adjustment.data.role === RoleType.Outsider) && ((adjustment.data.options === null) || adjustment.data.options.some(n => n !== 0));
			case BagAdjustmentType.SetRoleCount:
				return adjustment.data.role === RoleType.Outsider;
			case BagAdjustmentType.AddCharacter:
				// An added Outsider takes a Townsfolk's place
				return (adjustment.data.characterID !== character.id) && (ScriptCheckLogic.find(adjustment.data.characterID)?.role === RoleType.Outsider);
			case BagAdjustmentType.ReplaceRole:
				return (adjustment.data.role === RoleType.Outsider) || (ScriptCheckLogic.find(adjustment.data.characterID)?.role === RoleType.Outsider);
			default:
				return false;
		}
	};

	// Turns a trait on or off; from then on the character's traits are the ones its author chose
	static toggleTrait = (character: Character, trait: ScriptTrait): Character => {
		const traits = ScriptCheckLogic.getTraits(character);
		const chosen = traits.includes(trait) ? traits.filter(t => t !== trait) : [ ...traits, trait ];
		return { ...character, traits: ScriptCheckLogic.traits.map(t => t.trait).filter(t => chosen.includes(t)) };
	};

	// Goes back to the traits that can be worked out
	static clearTraits = (character: Character): Character => {
		const { traits: _, ...rest } = character;
		return rest;
	};

	// Traits from a file, keeping only those we know; undefined if the file has none
	static readTraits = (value: unknown): ScriptTrait[] | undefined => {
		if (!Array.isArray(value)) {
			return undefined;
		}
		return ScriptCheckLogic.traits.map(t => t.trait).filter(t => value.includes(t));
	};

	// Advice from a file, keeping only what's well formed; undefined if the file has none
	static readAdvice = (value: unknown): ScriptAdvice[] | undefined => {
		if (!Array.isArray(value)) {
			return undefined;
		}
		const known = Object.values(ScriptTrait) as string[];
		const strings = (list: unknown) => Array.isArray(list) ? list.filter(x => typeof x === 'string') : [];
		const advice: ScriptAdvice[] = [];
		value.forEach((entry: unknown) => {
			const a = entry as Partial<ScriptAdvice> | null;
			const condition = a?.condition as { type?: unknown, characterIDs?: unknown, traits?: unknown, count?: unknown } | undefined;
			if (!a || (typeof a !== 'object') || (typeof a.id !== 'string') || (typeof a.text !== 'string') || !condition || (typeof condition !== 'object')) {
				return;
			}
			let read: ScriptAdviceCondition | null = null;
			if ((condition.type === 'with') || (condition.type === 'without')) {
				read = { type: condition.type, characterIDs: strings(condition.characterIDs) };
			} else if ((condition.type === 'fewer_than') || (condition.type === 'at_least')) {
				const count = Number(condition.count);
				read = {
					type: condition.type,
					traits: strings(condition.traits).filter(t => known.includes(t)) as ScriptTrait[],
					count: Number.isFinite(count) ? Math.min(Math.max(Math.round(count), 1), ScriptCheckLogic.maxAdviceCount) : 1
				};
			}
			if (read) {
				advice.push({ id: a.id, condition: read, severity: a.severity === 'warning' ? 'warning' : 'note', text: a.text.slice(0, ScriptCheckLogic.adviceLength) });
			}
		});
		return advice;
	};

	static adviceLength = 250;
	static maxAdviceCount = 9;

	// #endregion

	// #region Checking

	// Everything the checker has to say about a script, most serious first. A script with nobody to play has nothing to check.
	static check = (script: Script): ScriptFinding[] => {
		const listed = [ ...ScriptLogic.getCharacters(script), ...ScriptLogic.getOtherCharacters(script) ];
		const core = listed.filter(c => coreRoles.includes(c.role));
		if (core.length === 0) {
			return [];
		}

		const context: Context = {
			script: script,
			core: core,
			listed: listed,
			pool: CharacterLogic.getCharacters().filter(c => coreRoles.includes(c.role) && !listed.some(l => l.id === c.id)),
			type: script.type
		};

		const findings = [
			...ScriptCheckLogic.checkCounts(context),
			...ScriptCheckLogic.checkSetup(context),
			// A Teensyville script is too small to cover everything a full script should
			...(script.type === ScriptType.RavenswoodBluff ? ScriptCheckLogic.checkBalance(context) : []),
			...ScriptCheckLogic.checkAdvice(context),
			...ScriptCheckLogic.checkUnknown(context),
			...ScriptCheckLogic.getExpectations(context)
		];

		// A warning about the evil team growing already says that it can
		const grows = findings.some(f => f.id === 'extra-evil');
		const order: ScriptFindingKind[] = [ 'problem', 'warning', 'note', 'expect' ];
		return order.flatMap(kind => findings.filter(f => (f.kind === kind) && !(grows && (f.id === `expect-${ScriptTrait.ExtraEvil}`))));
	};

	// How many findings want something done about them, for a badge
	static countConcerns = (findings: ScriptFinding[]) => {
		return findings.filter(f => (f.kind === 'problem') || (f.kind === 'warning')).length;
	};

	// The findings in a few words, eg '1 problem, 2 warnings'; empty for a script with nothing to check
	static getSummary = (findings: ScriptFinding[]) => {
		if (findings.length === 0) {
			return '';
		}
		const count = (kind: ScriptFindingKind, noun: string) => {
			const n = findings.filter(f => f.kind === kind).length;
			return n === 0 ? [] : [ `${n} ${noun}${n === 1 ? '' : 's'}` ];
		};
		return [ ...count('problem', 'problem'), ...count('warning', 'warning') ].join(', ') || 'No problems found';
	};

	static getKindLabel = (kind: ScriptFindingKind) => {
		switch (kind) {
			case 'problem':
				return 'Problems';
			case 'warning':
				return 'Warnings';
			case 'note':
				return 'Worth knowing';
			case 'expect':
				return 'What to expect';
		}
	};

	// The findings of each kind, leaving out any kind with none
	static getGroups = (findings: ScriptFinding[]): { kind: ScriptFindingKind, label: string, findings: ScriptFinding[] }[] => {
		const kinds: ScriptFindingKind[] = [ 'problem', 'warning', 'note', 'expect' ];
		return kinds
			.map(kind => ({ kind: kind, label: ScriptCheckLogic.getKindLabel(kind), findings: findings.filter(f => f.kind === kind) }))
			.filter(g => g.findings.length > 0);
	};

	// The player counts a script of this type is for
	private static getPlayerCounts = (type: ScriptType) => {
		return type === ScriptType.Teensy ? [ 5, 6 ] : [ 7, 8, 9, 10, 11, 12, 13, 14, 15 ];
	};

	// The most of a role that a game needs before any character changes the bag
	private static getMostNeeded = (type: ScriptType, role: RoleType) => {
		return Math.max(...ScriptCheckLogic.getPlayerCounts(type).map(players => GameLogic.getBaseRoleCounts(players)[ role ]));
	};

	// Whether the script has enough of each role to fill a bag, and about as many as scripts usually do
	private static checkCounts = (context: Context): ScriptFinding[] => {
		const findings: ScriptFinding[] = [];
		const suggested = ScriptLogic.getSuggestedCounts(context.type);

		coreRoles.forEach(role => {
			const have = context.core.filter(c => c.role === role).length;
			const plural = CharacterLogic.getPlural(role);

			if ((role === RoleType.Demon) && (have === 0)) {
				findings.push({ id: 'no-demon', kind: 'problem', title: 'No Demon', text: 'Every game needs a Demon.', characterIDs: [], suggestionIDs: [] });
				return;
			}

			// The smallest game the script can't fill
			const short = ScriptCheckLogic.getPlayerCounts(context.type).find(players => GameLogic.getBaseRoleCounts(players)[ role ] > have);
			if (short !== undefined) {
				const needed = GameLogic.getBaseRoleCounts(short)[ role ];
				findings.push({
					id: `fill-${role}`,
					kind: 'problem',
					title: `Not enough ${plural}`,
					text: `A game of ${short} players needs ${needed}, but the script has ${have === 0 ? 'none' : have}.`,
					characterIDs: [],
					suggestionIDs: []
				});
				return;
			}

			const range = suggested[ role ];
			if (!range) {
				return;
			}
			const usual = range.min === range.max ? `${range.min}` : `${range.min} to ${range.max}`;
			if (have < range.min) {
				// Scripts with a single Demon are common, so this is only worth knowing
				const reasons: Partial<Record<RoleType, string>> = {
					[ RoleType.Townsfolk ]: 'With fewer, the same characters turn up game after game, and evil has less to bluff as.',
					[ RoleType.Outsider ]: 'With fewer, good can soon work out which Outsiders are in play.',
					[ RoleType.Minion ]: 'With fewer, good can soon work out which Minions are in play.',
					[ RoleType.Demon ]: 'With fewer, good has less to work out about the Demon.'
				};
				findings.push({
					id: `few-${role}`,
					kind: role === RoleType.Demon ? 'note' : 'warning',
					title: `Only ${have} ${have === 1 ? role : plural}`,
					text: `A ${context.type} script usually has ${usual}. ${reasons[ role ]}`,
					characterIDs: [],
					suggestionIDs: []
				});
			} else if (have > range.max) {
				findings.push({
					id: `many-${role}`,
					// One over is common in scripts that are played a lot, so it's only worth knowing
					kind: have > range.max + 1 ? 'warning' : 'note',
					title: `${have} ${plural}`,
					text: `A ${context.type} script usually has ${usual}. More gives players a lot to read and remember, and may not fit on a sheet.`,
					characterIDs: [],
					suggestionIDs: []
				});
			}
		});

		return findings;
	};

	// Whether the script has what its characters' bag changes call for
	private static checkSetup = (context: Context): ScriptFinding[] => {
		const findings: ScriptFinding[] = [];

		context.core.forEach(c => {
			c.modifiers.filter(m => m.type === ModifierType.BagModifier).forEach(m => {
				m.data.adjustments.forEach(adjustment => {
					switch (adjustment.type) {
						case BagAdjustmentType.ChangeRoleCount: {
							const role = adjustment.data.role;
							const most = Math.max(0, ...(adjustment.data.options ?? []));
							const have = context.core.filter(x => x.role === role).length;
							const needed = ScriptCheckLogic.getMostNeeded(context.type, role) + most;
							// A script already short of the role has that problem to fix first
							if ((most > 0) && coreRoles.includes(role) && (have < needed) && (have >= ScriptCheckLogic.getMostNeeded(context.type, role))) {
								const plural = CharacterLogic.getPlural(role);
								findings.push({
									id: `setup-${c.id}-${role}`,
									kind: 'warning',
									title: `Not enough ${plural} for the ${c.name}`,
									text: `With the ${c.name} in play, a game can need ${needed} ${plural}, but the script has ${have}.`,
									characterIDs: [ c.id ],
									suggestionIDs: []
								});
							}
							break;
						}
						case BagAdjustmentType.AddCharacter:
						case BagAdjustmentType.ReplaceRole: {
							const other = ScriptCheckLogic.find(adjustment.data.characterID);
							if (other && (other.id !== c.id) && !context.listed.some(l => l.id === other.id)) {
								findings.push({
									id: `needs-${c.id}-${other.id}`,
									kind: 'problem',
									title: `The ${c.name} needs the ${other.name}`,
									text: `The ${c.name} puts the ${other.name} in the bag, so it has to be on the script too.`,
									characterIDs: [ c.id ],
									suggestionIDs: [ other.id ]
								});
							}
							break;
						}
					}
				});
			});
		});

		return findings;
	};

	// Whether a full script gives both teams enough to work with, and nothing that gives a character away
	private static checkBalance = (context: Context): ScriptFinding[] => {
		const findings: ScriptFinding[] = [];
		const { core } = context;
		const ids = (characters: Character[]) => characters.map(c => c.id);
		const isEvil = (c: Character) => CharacterLogic.getAlignment(c.role) === AlignmentType.Evil;

		// Misinformation
		const misleading = ScriptCheckLogic.withTraits(core, misinformation);
		const misleadingPool = ScriptCheckLogic.withTraits(context.pool, misinformation);
		if (misleading.length === 0) {
			findings.push({
				id: 'misinformation-none',
				kind: 'warning',
				title: 'Nothing gives false information',
				text: 'No character can make a player drunk or poisoned, or register as something they aren\'t, so good can trust everything they learn.',
				characterIDs: [],
				suggestionIDs: ids(misleadingPool)
			});
		} else {
			if (misleading.length <= 2) {
				findings.push({
					id: 'misinformation-few',
					kind: 'note',
					title: 'Little false information',
					text: `Only ${ScriptCheckLogic.list(misleading)} can make what good learns untrue, so good can trust most of it.`,
					characterIDs: ids(misleading),
					suggestionIDs: ids(misleadingPool)
				});
			} else if (misleading.length > 8) {
				findings.push({
					id: 'misinformation-many',
					kind: 'note',
					title: 'A lot of false information',
					text: `${misleading.length} characters can make what good learns untrue. Good may find they can't trust anything.`,
					characterIDs: ids(misleading),
					suggestionIDs: []
				});
			}
			if (!misleading.some(isEvil)) {
				findings.push({
					id: 'misinformation-good',
					kind: 'warning',
					title: 'Evil can\'t cause false information',
					text: `What good learns can only be made untrue by good characters (${ScriptCheckLogic.list(misleading)}), so evil has no say in who is misled.`,
					characterIDs: ids(misleading),
					suggestionIDs: ids(misleadingPool.filter(isEvil))
				});
			}
		}

		// Information
		const informed = ScriptCheckLogic.withTraits(core.filter(c => c.role === RoleType.Townsfolk), [ ScriptTrait.Information ]);
		if (informed.length <= 4) {
			findings.push({
				id: 'information-few',
				kind: informed.length <= 1 ? 'warning' : 'note',
				title: informed.length <= 1 ? 'Good has almost nothing to learn' : 'Good has little to learn',
				text: informed.length === 0
					? 'No Townsfolk learns anything, so good has only what players say and do to go on.'
					: `Only ${ScriptCheckLogic.list(informed)} ${informed.length === 1 ? 'learns' : 'learn'} anything. Good will mostly have what players say and do to go on.`,
				characterIDs: ids(informed),
				suggestionIDs: []
			});
		}
		// Abilities that only work on later nights, or when something happens, leave the first day with nothing to talk about
		const late = [ AbilityStyle.EachNightStar, AbilityStyle.Triggered, AbilityStyle.Passive ];
		const learners = ScriptCheckLogic.withTraits(core.filter(c => !isEvil(c)), [ ScriptTrait.Information ]);
		if ((learners.length > 0) && learners.every(c => c.abilityStyle && late.includes(c.abilityStyle))) {
			findings.push({
				id: 'information-late',
				kind: 'warning',
				title: 'Good learns nothing before the first day',
				text: 'Every character that learns something has to wait for a later night, or for something to happen, so the first day has nothing to go on.',
				characterIDs: ids(learners),
				suggestionIDs: []
			});
		}

		// The Outsider count
		const counters = ScriptCheckLogic.withTraits(core, [ ScriptTrait.OutsiderCount ]);
		const counterPool = ScriptCheckLogic.withTraits(context.pool, [ ScriptTrait.OutsiderCount ]);
		if (counters.length === 0) {
			findings.push({
				id: 'outsiders-fixed',
				kind: 'warning',
				title: 'The Outsider count never changes',
				text: 'Good can count the players claiming to be Outsiders, and know when one of them is bluffing.',
				characterIDs: [],
				suggestionIDs: ids(counterPool)
			});
		} else if (counters.length === 1) {
			findings.push({
				id: 'outsiders-single',
				kind: 'note',
				title: `Only the ${counters[ 0 ].name} changes the Outsider count`,
				text: `If the number of Outsiders is unusual, good knows the ${counters[ 0 ].name} is in play.`,
				characterIDs: ids(counters),
				suggestionIDs: ids(counterPool)
			});
		}

		// Things only one character can do
		giveaways.forEach(g => {
			const able = ScriptCheckLogic.withTraits(core, [ g.trait ]);
			if (able.length === 1) {
				findings.push({
					id: `single-${g.trait}`,
					kind: 'note',
					title: `Only the ${able[ 0 ].name} ${g.title}`,
					text: g.text,
					characterIDs: ids(able),
					suggestionIDs: ids(ScriptCheckLogic.withTraits(context.pool, [ g.trait ]))
				});
			}
		});

		// Surviving execution
		const survivors = ScriptCheckLogic.withTraits(core, [ ScriptTrait.ExecutionSurvival ]);
		if ((survivors.length > 1) && !survivors.some(isEvil)) {
			findings.push({
				id: 'execution-good',
				kind: 'warning',
				title: 'Only good players can survive execution',
				text: `${ScriptCheckLogic.list(survivors, true)} are all good, so a player who survives an execution is proved good.`,
				characterIDs: ids(survivors),
				suggestionIDs: ids(ScriptCheckLogic.withTraits(context.pool, [ ScriptTrait.ExecutionSurvival ]).filter(isEvil))
			});
		}

		// A bigger evil team
		const recruiters = ScriptCheckLogic.withTraits(core, [ ScriptTrait.ExtraEvil ]);
		const spirit = ScriptCheckLogic.find('spiritofivory');
		if ((recruiters.length > 1) && !context.listed.some(c => c.id === spirit?.id)) {
			findings.push({
				id: 'extra-evil',
				kind: 'warning',
				title: 'The evil team can grow by more than one player',
				text: `${ScriptCheckLogic.list(recruiters, true)} can each add a player to the evil team. With more than one of them in play, good can be badly outnumbered${spirit ? `; the ${spirit.name} stops that` : ''}.`,
				characterIDs: ids(recruiters),
				suggestionIDs: spirit ? [ spirit.id ] : []
			});
		}

		// How the Townsfolk's abilities are used; a Townsfolk with no ability style could be any of them
		const townsfolk = core.filter(c => c.role === RoleType.Townsfolk);
		if (townsfolk.every(c => c.abilityStyle)) {
			const missing = townsfolkStyles.filter(group => !townsfolk.some(c => group.styles.includes(c.abilityStyle!)));
			if (missing.length > 0) {
				findings.push({
					id: 'townsfolk-variety',
					kind: 'note',
					title: 'The Townsfolk could be more varied',
					text: `No Townsfolk has an ability that works ${ScriptCheckLogic.join(missing.map(m => m.label), 'or')}.`,
					characterIDs: [],
					suggestionIDs: []
				});
			}
		}

		return findings;
	};

	// What the script's characters have to say about the rest of it
	private static checkAdvice = (context: Context): ScriptFinding[] => {
		const findings: ScriptFinding[] = [];

		context.core.forEach(c => {
			(c.advice ?? []).forEach(advice => {
				const text = advice.text.trim();
				const result = ScriptCheckLogic.meetsCondition(context, c, advice.condition);
				if (!result || !text) {
					return;
				}
				findings.push({
					id: `advice-${c.id}-${advice.id}`,
					kind: advice.severity,
					title: result.others.length > 0 ? `The ${c.name} with ${ScriptCheckLogic.list(result.others)}` : `The ${c.name}`,
					text: text,
					characterIDs: [ c.id, ...result.others.map(o => o.id) ],
					suggestionIDs: result.suggestions.map(s => s.id)
				});
			});
		});

		return findings;
	};

	// Whether a piece of advice applies; if so, the other characters on the script it's about, and those off it that would answer it
	private static meetsCondition = (context: Context, owner: Character, condition: ScriptAdviceCondition): { others: Character[], suggestions: Character[] } | null => {
		const rest = context.core.filter(c => c.id !== owner.id);
		switch (condition.type) {
			case 'with': {
				const others = context.listed.filter(c => (c.id !== owner.id) && condition.characterIDs.includes(c.id));
				return others.length > 0 ? { others: others, suggestions: [] } : null;
			}
			case 'without': {
				// With nobody named, there's nothing to be missing
				const named = condition.characterIDs.map(id => ScriptCheckLogic.find(id)).filter(c => c !== undefined);
				if ((named.length === 0) || named.some(n => context.listed.some(c => c.id === n.id))) {
					return null;
				}
				return { others: [], suggestions: named };
			}
			case 'fewer_than': {
				if (condition.traits.length === 0) {
					return null;
				}
				return ScriptCheckLogic.withTraits(rest, condition.traits).length < condition.count
					? { others: [], suggestions: ScriptCheckLogic.withTraits(context.pool.filter(c => c.id !== owner.id), condition.traits) }
					: null;
			}
			case 'at_least': {
				if (condition.traits.length === 0) {
					return null;
				}
				const others = ScriptCheckLogic.withTraits(rest, condition.traits);
				return others.length >= condition.count ? { others: others, suggestions: [] } : null;
			}
		}
	};

	// Homebrew characters the checker can't take into account, as nothing is known about them
	private static checkUnknown = (context: Context): ScriptFinding[] => {
		const unknown = context.core.filter(c => c.isHomebrew && (c.traits === undefined) && (ScriptCheckLogic.deriveTraits(c).length === 0));
		if (unknown.length === 0) {
			return [];
		}
		return [ {
			id: 'unknown',
			kind: 'note',
			title: unknown.length === 1 ? `The ${unknown[ 0 ].name} hasn't been given any traits` : 'Some characters haven\'t been given any traits',
			text: `These checks don't know what ${unknown.length === 1 ? 'it brings' : `${ScriptCheckLogic.list(unknown)} bring`} to the script. Choose ${unknown.length === 1 ? 'its' : 'their'} traits in the character editor, under Script checks.`,
			characterIDs: unknown.map(c => c.id),
			suggestionIDs: []
		} ];
	};

	// What games on the script will be like, for the Storyteller to bear in mind
	private static getExpectations = (context: Context): ScriptFinding[] => {
		// Jinxes change how pairs of characters work, so the Storyteller needs to know them before running the script
		const jinxes = CharacterLogic.getJinxes(context.listed);
		const pairs = jinxes
			.map(j => `${j.character.name} and ${j.other.name}`)
			.filter((pair, n, all) => all.indexOf(pair) === n);
		const jinxed: ScriptFinding = {
			id: 'expect-jinxes',
			kind: 'expect',
			title: pairs.length === 1 ? 'A jinx is in play' : `${pairs.length} jinxes are in play`,
			text: `These pairs work differently together: ${pairs.join('; ')}. The script sheet has the rules.`,
			characterIDs: [],
			suggestionIDs: []
		};

		return [ ...(pairs.length > 0 ? [ jinxed ] : []), ...ScriptCheckLogic.getTraitExpectations(context) ];
	};

	private static getTraitExpectations = (context: Context): ScriptFinding[] => {
		return expectations.flatMap(e => {
			const characters = ScriptCheckLogic.withTraits(context.core, [ e.trait ]);
			if (characters.length < e.min) {
				return [];
			}
			return [ { id: `expect-${e.trait}`, kind: 'expect' as const, title: e.title, text: e.text, characterIDs: characters.map(c => c.id), suggestionIDs: [] } ];
		});
	};

	// #endregion

	// #region Advice

	// The conditions advice can have, as a script's author would say them
	static conditionTypes: { type: ScriptAdviceCondition[ 'type' ], label: string }[] = [
		{ type: 'with', label: 'Any of these characters is on the script' },
		{ type: 'without', label: 'None of these characters is on the script' },
		{ type: 'fewer_than', label: 'Too few other characters have a trait' },
		{ type: 'at_least', label: 'Enough other characters have a trait' }
	];

	static createAdvice = (ownerID: string): ScriptAdvice => {
		return { id: `${ownerID}_advice_${Math.random().toString(36).slice(2, 10)}`, condition: { type: 'with', characterIDs: [] }, severity: 'note', text: '' };
	};

	// A condition of another type, keeping what the two have in common
	static createCondition = (type: ScriptAdviceCondition[ 'type' ], from: ScriptAdviceCondition): ScriptAdviceCondition => {
		if ((type === 'with') || (type === 'without')) {
			return { type: type, characterIDs: 'characterIDs' in from ? from.characterIDs : [] };
		}
		return 'traits' in from ? { type: type, traits: from.traits, count: from.count } : { type: type, traits: [], count: type === 'fewer_than' ? 2 : 1 };
	};

	// When a piece of advice is raised, in a line, eg 'When the Vortox is on the script'
	static describeCondition = (condition: ScriptAdviceCondition): string => {
		switch (condition.type) {
			case 'with':
			case 'without': {
				const names = condition.characterIDs.map(id => `the ${CharacterLogic.getName(id)}`);
				if (names.length === 0) {
					return 'Choose the characters';
				}
				return condition.type === 'with'
					? `When ${ScriptCheckLogic.join(names, 'or')} is on the script`
					: `When ${names.length === 1 ? `${names[ 0 ]} isn't` : `${ScriptCheckLogic.join(names, 'and')} aren't`} on the script`;
			}
			case 'fewer_than':
			case 'at_least': {
				if (condition.traits.length === 0) {
					return 'Choose the traits';
				}
				const traits = ScriptCheckLogic.join(condition.traits.map(t => `“${ScriptCheckLogic.getTraitLabel(t)}”`), 'or');
				return condition.type === 'fewer_than'
					? `When fewer than ${condition.count} other ${condition.count === 1 ? 'character has' : 'characters have'} ${traits}`
					: `When ${condition.count} or more other characters have ${traits}`;
			}
		}
	};

	// #endregion

	// #region Helpers

	static withTraits = (characters: Character[], traits: ScriptTrait[]) => {
		return characters.filter(c => ScriptCheckLogic.getTraits(c).some(t => traits.includes(t)));
	};

	private static find = (id: string) => {
		return CharacterLogic.getCharacters().find(c => c.id === id);
	};

	// eg 'the Monk, the Soldier and the Mayor'
	private static list = (characters: Character[], capital = false) => {
		const text = ScriptCheckLogic.join(characters.map(c => `the ${c.name}`), 'and');
		return capital ? text.charAt(0).toUpperCase() + text.slice(1) : text;
	};

	private static join = (items: string[], word: 'and' | 'or') => {
		return items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} ${word} ${items[ items.length - 1 ]}`;
	};

	// #endregion
}
