import type { Alert, AlertCondition, AlertEvent, AlertSubject } from '../models/alert';
import type { AnswerRule, ShowPlayer } from '../models/show-player';
import type { BagModifier, PlayerModifier, SeatingModifier } from '../models/modifier';
import type { BuffetRules, Character } from '../models/character';
import type { AbilityStyle } from '../enums/ability-style';
import { AlignmentType } from '../enums/alignment-type';
import type { BagAdjustment } from '../models/bag-adjustment';
import { BagAdjustmentType } from '../enums/bag-adjustment-type';
import { CharacterLogic } from './character-logic';
import { DescriptionLogic } from './description-logic';
import type { Effect } from '../models/effect';
import { EffectType } from '../enums/effect-type';
import { Factory } from './factory';
import { ModifierType } from '../enums/modifier-type';
import { RoleType } from '../enums/role-type';
import type { SeatingRequirement } from '../models/seating-requirement';
import { SeatingRequirementType } from '../enums/seating-requirement-type';
import { ShowPlayerType } from '../enums/show-player-type';
import { Utility } from '../utils/utility';

type AnswerRuleType = AnswerRule[ 'type' ];
type AlertSubjectType = AlertSubject[ 'type' ];

// The building blocks of a homebrew character, as the editor offers them: what each is called, what a new one starts as,
// and a one-line summary of each for the editor's lists
export class HomebrewEditorLogic {
	// The roles a bag can hold, for bag adjustments
	static bagRoles = [ RoleType.Townsfolk, RoleType.Outsider, RoleType.Minion, RoleType.Demon ];

	// Good, Evil and every role, for restrictions like 'a Minion or Demon player'
	static allTypes: (AlignmentType | RoleType)[] = [ AlignmentType.Good, AlignmentType.Evil, ...Object.values(RoleType) ];

	// The role a type stands for, so its chip can wear the role's colour; Good and Evil aren't roles
	static getTypeRole = (type: AlignmentType | RoleType): RoleType | null => {
		return (type === AlignmentType.Good) || (type === AlignmentType.Evil) ? null : type;
	};

	private static newID = (ownerID: string) => `${ownerID}_${Utility.guid().slice(0, 8)}`;

	// #region Steps

	static stepTypes: { type: ShowPlayerType, label: string }[] = [
		{ type: ShowPlayerType.StorytellerAction, label: 'Storyteller action' },
		{ type: ShowPlayerType.Prompt, label: 'Text only' },
		{ type: ShowPlayerType.ChoosePlayers, label: 'They choose players' },
		{ type: ShowPlayerType.ChooseCharacters, label: 'They choose characters' },
		{ type: ShowPlayerType.ChooseYesNo, label: 'They answer yes or no' },
		{ type: ShowPlayerType.Player, label: 'Show players' },
		{ type: ShowPlayerType.Character, label: 'Show a character' },
		{ type: ShowPlayerType.Number, label: 'Show a number' },
		{ type: ShowPlayerType.YesNo, label: 'Show yes or no' },
		{ type: ShowPlayerType.Role, label: 'Show a character type' },
		{ type: ShowPlayerType.Alignment, label: 'Show an alignment' },
		{ type: ShowPlayerType.YouAre, label: 'Show their character' },
		{ type: ShowPlayerType.DemonIs, label: 'Show who the Demon is' },
		{ type: ShowPlayerType.MinionsAre, label: 'Show who the Minions are' },
		{ type: ShowPlayerType.BluffsAre, label: 'Show bluffs' },
		{ type: ShowPlayerType.Grimoire, label: 'Show the Grimoire' }
	];

	static getStepLabel = (type: ShowPlayerType) => {
		return HomebrewEditorLogic.stepTypes.find(t => t.type === type)?.label ?? type;
	};

	static createStep = (type: ShowPlayerType, ownerID: string): ShowPlayer => {
		const id = HomebrewEditorLogic.newID(ownerID);
		switch (type) {
			case ShowPlayerType.Prompt:
				return Factory.createShowPlayerPrompt({ id: id, text: '' });
			case ShowPlayerType.YouAre:
				return Factory.createShowPlayerYouAre({ id: id, text: 'You are' });
			case ShowPlayerType.Character:
				return Factory.createShowPlayerCharacter({ id: id, text: 'This character' });
			case ShowPlayerType.Player:
				return Factory.createShowPlayerPlayer({ id: id, text: 'This player' });
			case ShowPlayerType.Role:
				return Factory.createShowPlayerRole({ id: id, text: 'This type of character' });
			case ShowPlayerType.Alignment:
				return Factory.createShowPlayerAlignment({ id: id, text: 'This alignment' });
			case ShowPlayerType.Grimoire:
				return Factory.createShowPlayerGrimoire({ id: id, text: 'This is the Grimoire' });
			case ShowPlayerType.YesNo:
				return Factory.createShowPlayerYesNo({ id: id });
			case ShowPlayerType.Number:
				return Factory.createShowPlayerNumber({ id: id });
			case ShowPlayerType.DemonIs:
				return Factory.createShowPlayerDemonIs({ id: id, text: 'This is your Demon' });
			case ShowPlayerType.MinionsAre:
				return Factory.createShowPlayerMinionsAre({ id: id, text: 'These are your Minions' });
			case ShowPlayerType.BluffsAre:
				return Factory.createShowPlayerBluffsAre({ id: id, text: 'These characters are not in play' });
			case ShowPlayerType.ChoosePlayers:
				return Factory.createShowPlayerChoosePlayers({ id: id, text: 'Choose a player', min: 1, max: 1 });
			case ShowPlayerType.ChooseCharacters:
				return Factory.createShowPlayerChooseCharacters({ id: id, text: 'Choose a character', min: 1, max: 1 });
			case ShowPlayerType.ChooseYesNo:
				return Factory.createShowPlayerChooseYesNo({ id: id, text: 'Yes or no?' });
			case ShowPlayerType.StorytellerAction:
				return Factory.createShowPlayerStorytellerAction({ id: id, action: '' });
		}
	};

	// eg '1 player' or '1–2 characters'
	private static describeRange = (min: number, max: number, noun: string) => {
		const range = min === max ? `${max}` : `${min}–${max}`;
		return `${range} ${noun}${max === 1 ? '' : 's'}`;
	};

	private static reminderLabel = (character: Character, modifierID: string | null) => {
		const reminder = character.modifiers.find(m => m.id === modifierID);
		return reminder ? `“${reminder.label || 'Untitled'}”` : 'a reminder';
	};

	// The character a reminder belongs to, as a reminder's wake step can be filled in from it, eg 'The King'
	static ownerLabel = (character: Character) => {
		return character.name.trim() ? `The ${character.name.trim()}` : 'This character';
	};

	// What a step does, in a line, eg 'They choose 1 player, who gets “Poisoned”'
	static describeStep = (step: ShowPlayer, character: Character): string => {
		const answer = (rule: AnswerRule | null | undefined) => rule ? `: ${HomebrewEditorLogic.getAnswerLabel(rule)}` : '';
		switch (step.type) {
			case ShowPlayerType.StorytellerAction:
				return step.data.action.trim() || 'Something the Storyteller does';
			case ShowPlayerType.Prompt:
				return (step.data?.fromReminder ? `Shows text, from ${HomebrewEditorLogic.reminderLabel(character, step.data.fromReminder)}` : 'Shows text') + answer(step.data?.answer);
			case ShowPlayerType.YouAre:
				return step.data.includeAlignment ? 'Shows their character and alignment' : 'Shows their character';
			case ShowPlayerType.Character: {
				let from = '';
				if (step.data.fromOwner) {
					from = `, ${HomebrewEditorLogic.ownerLabel(character).replace(/^T/, 't')}`;
				} else if (step.data.fromReminder) {
					from = `, from ${HomebrewEditorLogic.reminderLabel(character, step.data.fromReminder)}`;
				}
				return `Shows a character${from}${answer(step.data.answer)}`;
			}
			case ShowPlayerType.Player: {
				const sources = [ ...(step.data.fromOwner ? [ HomebrewEditorLogic.ownerLabel(character).replace(/^T/, 't') ] : []), ...step.data.fromReminders.map(id => HomebrewEditorLogic.reminderLabel(character, id)) ];
				const from = sources.length > 0 ? `, from ${sources.join(' and ')}` : '';
				return `Shows ${step.data.count === 1 ? 'a player' : `${step.data.count} players`}${from}`;
			}
			case ShowPlayerType.Role:
				return 'Shows a character type';
			case ShowPlayerType.Alignment:
				return 'Shows an alignment';
			case ShowPlayerType.Grimoire:
				return 'Shows the Grimoire';
			case ShowPlayerType.YesNo:
				return `Shows yes or no${answer(step.data?.answer)}`;
			case ShowPlayerType.Number:
				return `Shows a number${answer(step.data?.answer)}`;
			case ShowPlayerType.DemonIs:
				return 'Shows who the Demon is';
			case ShowPlayerType.MinionsAre:
				return 'Shows who the Minions are';
			case ShowPlayerType.BluffsAre:
				return 'Shows three characters not in play';
			case ShowPlayerType.ChoosePlayers: {
				const outcome = step.data.outcome;
				const result = !outcome
					? ''
					: outcome.action === 'kill'
						? ', who dies'
						: outcome.action === 'revive' ? ', who comes back to life' : `, who gets ${HomebrewEditorLogic.reminderLabel(character, outcome.modifierID)}`;
				return `They choose ${HomebrewEditorLogic.describeRange(step.data.min, step.data.max, 'player')}${result}`;
			}
			case ShowPlayerType.ChooseCharacters: {
				const types = step.data.types.length > 0 ? ` (${DescriptionLogic.describeTypes(step.data.types)})` : '';
				return `They choose ${HomebrewEditorLogic.describeRange(step.data.min, step.data.max, 'character')}${types}`;
			}
			case ShowPlayerType.ChooseYesNo:
				return step.data?.gate ? 'They answer yes or no; a no skips the rest' : 'They answer yes or no';
		}
	};

	// The answers the app can work out for each kind of step
	static getAnswerRuleTypes = (type: ShowPlayerType): AnswerRuleType[] => {
		switch (type) {
			case ShowPlayerType.Prompt:
				return [ 'nearest_evil_direction' ];
			case ShowPlayerType.Number:
				return [ 'evil_living_neighbours', 'evil_pairs', 'dead_evil', 'demon_to_minion', 'chosen_woke_tonight', 'reminder_count' ];
			case ShowPlayerType.Character:
				return [ 'executed_character', 'chosen_character', 'chosen_character_with_other', 'in_play' ];
			case ShowPlayerType.YesNo:
				return [ 'chosen_include', 'chosen_same_alignment', 'nominated_today', 'voted_today' ];
			case ShowPlayerType.Alignment:
				return [ 'chosen_alignment' ];
			default:
				return [];
		}
	};

	static createAnswerRule = (type: AnswerRuleType): AnswerRule => {
		switch (type) {
			case 'chosen_include':
			case 'voted_today':
				return { type: type, role: RoleType.Demon };
			case 'nominated_today':
				return { type: type, role: RoleType.Minion };
			case 'in_play':
				return { type: type, role: RoleType.Outsider };
			case 'reminder_count':
				// The editor asks which reminder
				return { type: type, modifierID: '' };
			default:
				return { type: type };
		}
	};

	static getAnswerLabel = (rule: AnswerRule | AnswerRuleType): string => {
		const type = typeof rule === 'string' ? rule : rule.type;
		switch (type) {
			case 'evil_living_neighbours':
				return 'evil living neighbours';
			case 'evil_pairs':
				return 'pairs of evil neighbours';
			case 'dead_evil':
				return 'dead evil players';
			case 'demon_to_minion':
				return 'steps from the Demon to a Minion';
			case 'executed_character':
				return 'who was executed today';
			case 'chosen_character':
				return 'the chosen player\'s character';
			case 'chosen_character_with_other':
				return 'the chosen player\'s character, and one of the other alignment';
			case 'chosen_woke_tonight':
				return 'how many chosen players woke tonight';
			case 'reminder_count':
				return 'how many players have a reminder';
			case 'nearest_evil_direction':
				return 'which way the nearest evil player sits';
			case 'chosen_include': {
				const role = typeof rule === 'string' ? null : (rule as { role?: RoleType }).role;
				return `whether a chosen player is ${role ? `a ${role}` : 'a character type'}`;
			}
			case 'chosen_same_alignment':
				return 'whether the chosen players share an alignment';
			case 'chosen_alignment':
				return 'the chosen player\'s alignment';
			case 'nominated_today':
			case 'voted_today':
			case 'in_play': {
				const role = typeof rule === 'string' ? null : (rule as { role?: RoleType }).role;
				const kind = role ? `a ${role}` : 'a character type';
				return type === 'in_play'
					? `the ${role ?? 'characters of a type'}${role ? ' characters' : ''} in play`
					: `whether ${kind} ${type === 'nominated_today' ? 'nominated' : 'voted'} today`;
			}
		}
	};

	// #endregion

	// #region Alerts

	static alertEvents: { event: AlertEvent, label: string, verb: string }[] = [
		{ event: 'night_death', label: 'Dies at night', verb: 'dies at night' },
		{ event: 'demon_kill', label: 'Killed by the Demon', verb: 'is killed by the Demon' },
		{ event: 'day_death', label: 'Dies by day, not executed', verb: 'dies during the day' },
		{ event: 'execution', label: 'Executed', verb: 'is executed' },
		{ event: 'nominated', label: 'Nominated', verb: 'is nominated' },
		{ event: 'nominates', label: 'Nominates', verb: 'nominates' }
	];

	static alertSubjectTypes: { type: AlertSubjectType, label: string }[] = [
		{ type: 'self', label: 'This character' },
		{ type: 'neighbours', label: 'Their living neighbours' },
		{ type: 'ally', label: 'Someone on their team' },
		{ type: 'anyone', label: 'Anyone' },
		{ type: 'is', label: 'Someone of a type' },
		{ type: 'reminder', label: 'Someone with a reminder' },
		{ type: 'character', label: 'Another character' }
	];

	static alertConditions: { id: AlertCondition | 'always', label: string }[] = [
		{ id: 'always', label: 'Always' },
		{ id: 'good_neighbours', label: 'Both neighbours good' },
		{ id: 'five_alive', label: 'Five or more alive' },
		{ id: 'more_than_three_alive', label: 'More than three alive' }
	];

	static getAlerts = (character: Character): Alert[] => {
		return character.alerts ?? [];
	};

	static createAlert = (ownerID: string): Alert => {
		return Factory.createAlert({ id: HomebrewEditorLogic.newID(ownerID), events: [ 'night_death', 'execution' ], subject: { type: 'self' }, text: '' });
	};

	// A new subject of this type, starting with the first sensible choice
	static createAlertSubject = (type: AlertSubjectType, character: Character): AlertSubject => {
		switch (type) {
			case 'is':
				return { type: 'is', role: AlignmentType.Good };
			case 'reminder':
				return { type: 'reminder', modifierID: character.modifiers.find(m => (m.type === ModifierType.PlayerModifier) && (m.data.type === 'assigned'))?.id ?? '' };
			case 'character':
				return { type: 'character', characterID: '' };
			default:
				return { type: type };
		}
	};

	// eg 'This character dies at night or is executed'
	static describeAlertTrigger = (alert: Alert, character: Character): string => {
		const subject = alert.subject;
		const who = (() => {
			switch (subject.type) {
				case 'self':
					return 'This character';
				case 'neighbours':
					return 'A living neighbour';
				case 'ally':
					return 'Someone on their team';
				case 'anyone':
					return 'Anyone';
				case 'is':
					return `${/^[AEIOU]/.test(subject.role) ? 'An' : 'A'} ${subject.role} player`;
				case 'reminder':
					return `The player with ${HomebrewEditorLogic.reminderLabel(character, subject.modifierID)}`;
				case 'character':
					return subject.characterID ? `The ${DescriptionLogic.describeCharacter(subject.characterID)}` : 'Another character';
			}
		})();
		const verbs = HomebrewEditorLogic.alertEvents.filter(e => alert.events.includes(e.event)).map(e => e.verb);
		const what = verbs.length > 0 ? verbs.join(' or ') : 'never (choose when)';
		const condition = alert.condition ? ` (${HomebrewEditorLogic.alertConditions.find(c => c.id === alert.condition)?.label.toLowerCase()})` : '';
		return `${who} ${what}${condition}`;
	};

	// #endregion

	// #region Reminders and effects

	static createReminder = (ownerID: string): PlayerModifier => {
		return Factory.createPlayerModifier({ id: HomebrewEditorLogic.newID(ownerID), label: '', type: 'assigned', text: '', max: null });
	};

	static effectTypes: { type: EffectType, label: string }[] = [
		{ type: EffectType.IsPoisoned, label: 'Poisoned' },
		{ type: EffectType.IsDrunk, label: 'Drunk' },
		{ type: EffectType.IsProtected, label: 'Protected' },
		{ type: EffectType.CanRegisterAs, label: 'Can register as' },
		{ type: EffectType.BelievesTheyAre, label: 'Believes they are' },
		{ type: EffectType.HasTheAbilityOf, label: 'Has the ability of' },
		{ type: EffectType.IsMadAs, label: 'Must be “mad” as' },
		{ type: EffectType.IsWoken, label: 'Is woken' },
		{ type: EffectType.KeepsAbility, label: 'Keeps ability while dead' },
		{ type: EffectType.HasVoteModified, label: 'Vote changes' },
		{ type: EffectType.HasWinCondition, label: 'Win condition' },
		{ type: EffectType.HasSecret, label: 'Secret text' }
	];

	static getEffectLabel = (type: EffectType) => {
		return HomebrewEditorLogic.effectTypes.find(t => t.type === type)?.label ?? type;
	};

	static createEffect = (type: EffectType, ownerID: string): Effect => {
		const id = HomebrewEditorLogic.newID(ownerID);
		switch (type) {
			case EffectType.BelievesTheyAre:
				return Factory.createEffectBelievesTheyAre({ id: id, types: [ RoleType.Townsfolk ] });
			case EffectType.CanRegisterAs:
				return Factory.createEffectCanRegisterAs({ id: id, registerAs: [ AlignmentType.Evil ] });
			case EffectType.HasTheAbilityOf:
				return Factory.createEffectHasTheAbilityOf({ id: id, types: [ RoleType.Townsfolk ], inPlay: false });
			case EffectType.IsMadAs:
				return Factory.createEffectIsMadAs({ id: id, types: [ AlignmentType.Good ] });
			case EffectType.KeepsAbility:
				return Factory.createEffectKeepsAbility({ id: id });
			case EffectType.IsDrunk:
				return Factory.createEffectIsDrunk({ id: id });
			case EffectType.IsPoisoned:
				return Factory.createEffectIsPoisoned({ id: id });
			case EffectType.IsProtected:
				return Factory.createEffectIsProtected({ id: id, fromMurder: true });
			case EffectType.HasVoteModified:
				return Factory.createEffectHasVoteModified({ id: id, text: '' });
			case EffectType.HasWinCondition:
				return Factory.createEffectHasWinCondition({ id: id, text: '' });
			case EffectType.HasSecret:
				return Factory.createEffectHasSecret({ id: id, label: 'Secret word' });
			case EffectType.IsWoken:
				return Factory.createEffectIsWoken({ id: id, nights: 'all', show: [ HomebrewEditorLogic.createStep(ShowPlayerType.StorytellerAction, ownerID) ] });
		}
	};

	// #endregion

	// #region Setup

	static getBagModifier = (character: Character): BagModifier | null => {
		return character.modifiers.find(m => m.type === ModifierType.BagModifier) ?? null;
	};

	static getSeatingModifier = (character: Character): SeatingModifier | null => {
		return character.modifiers.find(m => m.type === ModifierType.SeatingModifier) ?? null;
	};

	// Puts a bag or seating modifier in place of the one it has (or takes it away, given null); setup modifiers go first
	// Sets how the ability is used; null leaves it unset
	static setAbilityStyle = (character: Character, style: AbilityStyle | null): Character => {
		const { abilityStyle: _, ...rest } = character;
		return style ? { ...rest, abilityStyle: style } : rest;
	};

	// The types a player can be dealt in the buffet modes
	static dealtTypes = [ RoleType.Townsfolk, RoleType.Outsider, RoleType.Minion, RoleType.Demon ];

	// Changes the character's buffet rules, leaving out any that are off so a character with none has no buffet field at all
	static setBuffetRules = (character: Character, changes: Partial<BuffetRules>): Character => {
		const merged: BuffetRules = { ...character.buffet, ...changes };
		const rules: BuffetRules = {
			...(merged.banned ? { banned: true } : {}),
			...((merged.pickableBy?.length ?? 0) > 0 ? { pickableBy: merged.pickableBy } : {}),
			...(merged.changesAlignment ? { changesAlignment: true } : {}),
			...(merged.torExcluded ? { torExcluded: true } : {})
		};
		const { buffet: _, ...rest } = character;
		return Object.keys(rules).length > 0 ? { ...rest, buffet: rules } : rest;
	};

	static setSetupModifier = (character: Character, type: ModifierType.BagModifier | ModifierType.SeatingModifier, modifier: BagModifier | SeatingModifier | null): Character => {
		const others = character.modifiers.filter(m => m.type !== type);
		return { ...character, modifiers: modifier ? [ modifier, ...others ] : others };
	};

	static createBagModifier = (ownerID: string): BagModifier => {
		return Factory.createBagModifier({ id: HomebrewEditorLogic.newID(ownerID), label: '', text: '', adjustments: [] });
	};

	static createSeatingModifier = (ownerID: string): SeatingModifier => {
		return Factory.createSeatingModifier({ id: HomebrewEditorLogic.newID(ownerID), label: '', text: '', requirements: [] });
	};

	static adjustmentTypes: { type: BagAdjustmentType, label: string }[] = [
		{ type: BagAdjustmentType.ChangeRoleCount, label: 'Change how many of a role' },
		{ type: BagAdjustmentType.SetRoleCount, label: 'Set how many of a role' },
		{ type: BagAdjustmentType.AddCharacter, label: 'Put a character in the bag' },
		{ type: BagAdjustmentType.ReplaceRole, label: 'Replace a role with a character' },
		{ type: BagAdjustmentType.AllowDuplicates, label: 'Allow duplicates' }
	];

	static createAdjustment = (type: BagAdjustmentType, ownerID: string): BagAdjustment => {
		switch (type) {
			case BagAdjustmentType.ChangeRoleCount:
				return Factory.createBagAdjustmentChangeRoleCount({ role: RoleType.Outsider, options: [ 1 ] });
			case BagAdjustmentType.SetRoleCount:
				return Factory.createBagAdjustmentSetRoleCount({ role: RoleType.Outsider, count: 0 });
			case BagAdjustmentType.AddCharacter:
				return Factory.createBagAdjustmentAddCharacter({ characterID: ownerID, copies: [ 1 ] });
			case BagAdjustmentType.ReplaceRole:
				return Factory.createBagAdjustmentReplaceRole({ role: RoleType.Minion, characterID: ownerID });
			case BagAdjustmentType.AllowDuplicates:
				return Factory.createBagAdjustmentAllowDuplicates({ replace: [ RoleType.Townsfolk ], copy: [ RoleType.Townsfolk ] });
		}
	};

	static requirementTypes: { type: SeatingRequirementType, label: string }[] = [
		{ type: SeatingRequirementType.Neighbours, label: 'Sits next to someone' },
		{ type: SeatingRequirementType.InLine, label: 'Players sit in a line' },
		{ type: SeatingRequirementType.NeighboursSameAlignment, label: 'Neighbours share an alignment' }
	];

	static createRequirement = (type: SeatingRequirementType): SeatingRequirement => {
		switch (type) {
			case SeatingRequirementType.Neighbours:
				return Factory.createSeatingRequirementNeighbours({ types: [ RoleType.Demon ] });
			case SeatingRequirementType.InLine:
				return Factory.createSeatingRequirementInLine({ types: [ AlignmentType.Evil ] });
			case SeatingRequirementType.NeighboursSameAlignment:
				return Factory.createSeatingRequirementNeighboursSameAlignment();
		}
	};

	// #endregion

	// Numbers typed as a list, eg '+1, -1' to [ 1, -1 ]; anything that isn't a whole number is left out
	static parseNumbers = (text: string): number[] => {
		return text.split(/[\s,]+/).filter(t => t.trim() !== '').map(t => Number(t)).filter(n => Number.isInteger(n));
	};

	// The other way: [ 1, -1 ] to '+1, -1'
	static formatNumbers = (numbers: number[], signed: boolean) => {
		return numbers.map(n => (signed && (n > 0)) ? `+${n}` : `${n}`).join(', ');
	};

	// A character's name for a picker, eg 'Chef (Townsfolk)'
	static getCharacterOptions = (excludeID?: string) => {
		return CharacterLogic.getCharacters().filter(c => c.id !== excludeID).map(c => ({ id: c.id, label: `${c.name} (${c.role})` }));
	};
}
