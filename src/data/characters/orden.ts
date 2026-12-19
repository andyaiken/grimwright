import { AbilityStyle } from '../../enums/ability-style';
import { AlignmentType } from '../../enums/alignment-type';
import type { Character } from '../../models/character';
import { Factory } from '../../logic/factory';
import { RoleType } from '../../enums/role-type';
import { ScriptTrait } from '../../enums/script-trait';

// The Orden characters (Draw Steel on the Clocktower), only there while the 'orden' feature flag is on (see OrdenLogic).
// Unlike the official characters, their names and abilities are held here, as is their artwork

const assets = 'https://forgesteel.net/assets/clocktower';
export const ordenAlmanac = 'https://forgesteel.net/#/clocktower';

// Adds the almanac link and artwork: good then evil, or neutral, good, then evil for Travellers
const orden = (character: Character): Character => {
	const folder = `${assets}/${character.id}`;
	return {
		...character,
		almanac: ordenAlmanac,
		images: character.role === RoleType.Traveller
			? [ `${folder}/traveller.png`, `${folder}/good.png`, `${folder}/evil.png` ]
			: [ `${folder}/good.png`, `${folder}/evil.png` ]
	};
};

// #region Townsfolk

const townsfolk: Character[] = [
	Factory.createCharacter({
		id: 'beastheart',
		name: 'Beastheart',
		role: RoleType.Townsfolk,
		ability: 'Each night*, choose a dead player. If they were evil when they died, you are poisoned until dusk the next day; then learn their character.',
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Information ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'beastheart_other_1',
				text: 'Choose a dead player',
				note: 'If they were evil when they died, the Beastheart is poisoned until dusk tomorrow (before they learn the character)',
				min: 1,
				max: 1,
				restrictions: [ 'dead' ]
			}),
			Factory.createShowPlayerCharacter({
				id: 'beastheart_other_2',
				text: 'They are the',
				note: 'That player\'s character; if they held several, you choose which',
				answer: { type: 'chosen_character' }
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'beastheart_poisoned',
				label: 'Poisoned',
				type: 'self',
				expires: 'dusk',
				text: 'The Beastheart chose a player who was evil when they died: poisoned until dusk.',
				effects: [
					Factory.createEffectIsPoisoned({ id: 'beastheart_poisoned_poisoned' })
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'censor',
		name: 'Censor',
		role: RoleType.Townsfolk,
		ability: 'Each night*, choose a player (different to last night); if they are not on your team, they are drunk until dusk the next day.',
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Drunkenness ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'censor_other_1',
				text: 'Choose a player',
				outcome: { modifierID: 'censor_judged', action: 'place' },
				note: 'Not the player chosen last night; they are drunk only if they are not on the Censor\'s team',
				min: 1,
				max: 1,
				restrictions: [ 'not_previous' ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'censor_judged',
				label: 'Judged',
				type: 'assigned',
				expires: 'dusk',
				text: 'Judged by the Censor: drunk until dusk, as they are not on the Censor\'s team.',
				effects: [
					Factory.createEffectIsDrunk({ id: 'censor_judged_drunk' })
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'conduit',
		name: 'Conduit',
		role: RoleType.Townsfolk,
		ability: 'Each night, choose a player (different to last night); they are no longer drunk or poisoned, and until dusk the next day they cannot be made drunk or poisoned.',
		abilityStyle: AbilityStyle.EachNight,
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'conduit_first_1',
				text: 'Choose a player',
				outcome: { modifierID: 'conduit_blessed', action: 'place' },
				note: 'They are no longer drunk or poisoned',
				min: 1,
				max: 1
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'conduit_other_1',
				text: 'Choose a player',
				outcome: { modifierID: 'conduit_blessed', action: 'place' },
				note: 'Not the player chosen last night; they are no longer drunk or poisoned',
				min: 1,
				max: 1,
				restrictions: [ 'not_previous' ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'conduit_blessed',
				label: 'Blessed',
				type: 'assigned',
				expires: 'dusk',
				text: 'Blessed by the Conduit: cannot be made drunk or poisoned until dusk.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'director',
		name: 'Director',
		role: RoleType.Townsfolk,
		ability: 'The first time you nominate, if your nominee is a Townsfolk, that player is executed and all players learn your role. Your role and alignment cannot be changed.',
		abilityStyle: AbilityStyle.Triggered,
		jinxes: [
			Factory.createJinx({
				characterID: 'elementalist',
				text: 'If the Director nominates the Elementalist, all players learn the Director’s role, then the Director dies in place of the Elementalist; both abilities are spent.'
			})
		],
		alerts: [
			Factory.createAlert({
				id: 'director_nominates',
				events: [ 'nominates' ],
				subject: { type: 'self' },
				text: 'The first time the Director nominates, if the nominee is a Townsfolk, they are executed, everyone learns the Director\'s character, and the day ends.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'director_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Director has nominated.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'elementalist',
		name: 'Elementalist',
		role: RoleType.Townsfolk,
		ability: 'The first time you would be executed, the nominator dies instead.',
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.ExecutionSurvival ],
		alerts: [
			Factory.createAlert({
				id: 'elementalist_executed',
				events: [ 'execution' ],
				subject: { type: 'self' },
				text: 'The first time the Elementalist would be executed, their nominator dies instead.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'elementalist_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Elementalist has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'fury',
		name: 'Fury',
		role: RoleType.Townsfolk,
		ability: 'Once per game, during the day, choose a pair of neighbouring players (not including yourself): if either is the Demon, you die; otherwise, one of them dies.',
		abilityStyle: AbilityStyle.OncePerGame,
		modifiers: [
			Factory.createPlayerModifier({
				id: 'fury_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Fury has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'null',
		name: 'Null',
		role: RoleType.Townsfolk,
		ability: 'Your neighbours cannot be made drunk or poisoned. The first time one of them would be killed in the night, they live.',
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.NoNightDeath ],
		alerts: [
			Factory.createAlert({
				id: 'null_neighbour_dies',
				events: [ 'night_death' ],
				subject: { type: 'neighbours' },
				text: 'The first time one of the Null\'s neighbours would die at night, they live.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'null_field',
				label: 'Null field',
				type: 'assigned',
				text: 'The Null\'s neighbour: cannot be made drunk or poisoned.',
				max: 2,
				restrictions: [ 'not_self' ]
			}),
			Factory.createPlayerModifier({
				id: 'null_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'One of the Null\'s neighbours has survived a night death.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'orc',
		name: 'Orc',
		role: RoleType.Townsfolk,
		ability: 'Each night*, you learn if the player you nominated today is evil. If you did not nominate, the Storyteller chooses a player to be drunk until dusk the next day.',
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Information, ScriptTrait.Drunkenness ],
		wakesOtherNights: [
			Factory.createShowPlayerAlignment({
				id: 'orc_other_1',
				text: 'The player you nominated today is',
				note: 'Their alignment now; if the Orc did not nominate, choose a player to be drunk instead'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'orc_nominated',
				label: 'Nominated',
				type: 'assigned',
				expires: 'dawn',
				text: 'The player the Orc nominated today.',
				restrictions: [ 'not_self' ]
			}),
			Factory.createPlayerModifier({
				id: 'orc_drunk',
				label: 'Drunk',
				type: 'assigned',
				expires: 'dusk',
				text: 'The Orc did not nominate: drunk until dusk.',
				effects: [
					Factory.createEffectIsDrunk({ id: 'orc_drunk_drunk' })
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'radenwight',
		name: 'Radenwight',
		role: RoleType.Townsfolk,
		ability: 'Each night*, ask the Storyteller a yes/no question; if you were mad about being a new role today (not yours), they answer truthfully.',
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Information, ScriptTrait.Madness ],
		wakesOtherNights: [
			Factory.createShowPlayerPrompt({
				id: 'radenwight_other_1',
				text: 'Ask me a yes / no question',
				note: 'Answer truthfully only if they were “mad” today about being a character they had not claimed before'
			}),
			Factory.createShowPlayerYesNo({
				id: 'radenwight_other_2',
				text: 'The answer is'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'radenwight_true_info',
				label: 'True info',
				type: 'self',
				expires: 'dawn',
				text: 'The Radenwight was “mad” about a new character today: answer truthfully.'
			}),
			Factory.createPlayerModifier({
				id: 'radenwight_false_info',
				label: 'False info',
				type: 'self',
				expires: 'dawn',
				text: 'The Radenwight was not “mad” about a new character today: the answer may be false.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'revenant',
		name: 'Revenant',
		role: RoleType.Townsfolk,
		ability: 'If you die, you lose this role and gain the role of a dead Townsfolk, then come back to life; you retain your alignment.',
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.Resurrection, ScriptTrait.CharacterChange ],
		wakesAfterDeath: true,
		alerts: [
			Factory.createAlert({
				id: 'revenant_dies',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'self' },
				text: 'If the Revenant dies, tonight they become a dead Townsfolk of your choice (or the Revenant again, if no other is dead) and come back to life.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'revenant_other_1',
				action: 'If the Revenant has died, change them into a dead Townsfolk (keeping their alignment) and bring them back to life.'
			}),
			Factory.createShowPlayerYouAre({
				id: 'revenant_other_2',
				text: 'You are now',
				note: 'Only if they came back to life tonight'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'revenant_is_the_revenant',
				label: 'Is the Revenant',
				type: 'self',
				text: 'This player started as the Revenant.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'shadow',
		name: 'Shadow',
		role: RoleType.Townsfolk,
		ability: 'Each night*, learn how many players are drunk or poisoned, how many players changed character tonight, and how many changed alignment tonight.',
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Information ],
		wakesOtherNights: [
			Factory.createShowPlayerNumber({
				id: 'shadow_other_1',
				text: 'This many players are drunk or poisoned'
			}),
			Factory.createShowPlayerNumber({
				id: 'shadow_other_2',
				text: 'This many players changed character tonight'
			}),
			Factory.createShowPlayerNumber({
				id: 'shadow_other_3',
				text: 'This many players changed alignment tonight'
			})
		]
	}),
	Factory.createCharacter({
		id: 'tactician',
		name: 'Tactician',
		role: RoleType.Townsfolk,
		ability: 'Each night*, choose two living players: if one dies tonight, the survivor may visit the Storyteller tomorrow to learn the dead player’s role and alignment.',
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Information ],
		alerts: [
			Factory.createAlert({
				id: 'tactician_marked_dies',
				events: [ 'night_death' ],
				subject: { type: 'reminder', modifierID: 'tactician_marked' },
				text: 'If exactly one of the Tactician\'s marked players dies tonight, the other may visit you tomorrow to learn the dead player\'s character and alignment.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'tactician_other_1',
				text: 'Choose two living players',
				outcome: { modifierID: 'tactician_marked', action: 'place' },
				min: 2,
				max: 2,
				restrictions: [ 'alive' ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'tactician_marked',
				label: 'Marked',
				type: 'assigned',
				expires: 'dusk',
				text: 'Marked by the Tactician: if the other marked player dies tonight, this one may learn their character and alignment tomorrow.',
				max: 2
			})
		]
	}),
	Factory.createCharacter({
		id: 'talent',
		name: 'Talent',
		role: RoleType.Townsfolk,
		ability: 'You learn two non-Demon roles; once per game, when you publicly claim one of them, you become that role; you retain your alignment.',
		abilityStyle: AbilityStyle.PublicStatement,
		traits: [ ScriptTrait.Information, ScriptTrait.CharacterChange ],
		wakesFirstNight: [
			Factory.createShowPlayerCharacter({
				id: 'talent_first_1',
				text: 'You can become one of these characters',
				note: 'Two characters that are not Demons, in play or not'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'talent_is_the_talent',
				label: 'Is the Talent',
				type: 'self',
				text: 'This player started as the Talent.'
			}),
			Factory.createPlayerModifier({
				id: 'talent_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Talent has publicly claimed one of their characters.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'troubadour',
		name: 'Troubadour',
		role: RoleType.Townsfolk,
		ability: 'Each night, you learn two roles and are told how many of them are in play. [+1 Outsider]',
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Information, ScriptTrait.OutsiderCount ],
		wakesFirstNight: [
			Factory.createShowPlayerCharacter({
				id: 'troubadour_first_1',
				text: 'These are two characters',
				note: 'Any two characters'
			}),
			Factory.createShowPlayerNumber({
				id: 'troubadour_first_2',
				text: 'This many of them are in play'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerCharacter({
				id: 'troubadour_other_1',
				text: 'These are two characters',
				note: 'Any two characters'
			}),
			Factory.createShowPlayerNumber({
				id: 'troubadour_other_2',
				text: 'This many of them are in play'
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'troubadour_mod',
				label: '',
				text: '+1 Outsider',
				adjustments: [
					Factory.createBagAdjustmentChangeRoleCount({ role: RoleType.Outsider, options: [ 1 ] })
				]
			})
		]
	})
];

// #endregion

// #region Outsiders

const outsiders: Character[] = [
	Factory.createCharacter({
		id: 'devil',
		name: 'Devil',
		role: RoleType.Outsider,
		ability: 'You think you are a Minion, but you are not. The Demon knows who you are. [+1 Outsider, -1 Minion]',
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.OutsiderCount ],
		// No wakes of their own: they wake as the Minion they believe they are, and get Minion info as if they were it
		modifiers: [
			Factory.createBagModifier({
				id: 'devil_mod',
				label: '',
				text: '+1 Outsider, -1 Minion',
				adjustments: [
					Factory.createBagAdjustmentChangeRoleCount({ role: RoleType.Outsider, options: [ 1 ] }),
					Factory.createBagAdjustmentChangeRoleCount({ role: RoleType.Minion, options: [ -1 ] })
				]
			}),
			Factory.createPlayerModifier({
				id: 'devil_setup',
				label: 'Is the Devil',
				type: 'self',
				setup: 'yes',
				chooseInBag: true,
				text: 'Choose a Minion that is not in play: the Devil believes they are this character.',
				effects: [
					Factory.createEffectBelievesTheyAre({
						id: 'devil_believes',
						types: [ RoleType.Minion ],
						inPlay: false
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'devil_demon',
				label: 'Knows',
				type: 'assigned',
				setup: 'yes',
				text: 'The Demon: knows who the Devil is.',
				restrictions: [ RoleType.Demon ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'devil_demon_woken',
						nights: 'first',
						show: [
							Factory.createShowPlayerPlayer({
								id: 'devil_demon_woken_player',
								fromOwner: true,
								text: 'This player is the Devil',
								note: 'The Devil'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'memonek',
		name: 'Memonek',
		role: RoleType.Outsider,
		ability: 'If you are executed, the Demon sees the Grimoire that night.',
		abilityStyle: AbilityStyle.Triggered,
		alerts: [
			Factory.createAlert({
				id: 'memonek_executed',
				events: [ 'execution' ],
				subject: { type: 'self' },
				text: 'If the Memonek is executed, the Demon sees the Grimoire tonight.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'memonek_sees_grimoire',
				label: 'Sees Grimoire tonight',
				type: 'assigned',
				expires: 'dawn',
				text: 'The Memonek was executed: the Demon sees the Grimoire tonight.',
				restrictions: [ RoleType.Demon ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'memonek_sees_grimoire_woken',
						nights: 'other',
						show: [
							Factory.createShowPlayerGrimoire({
								id: 'memonek_sees_grimoire_woken_grimoire',
								text: 'The Memonek was executed. This is the Grimoire'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'npc',
		name: 'NPC',
		role: RoleType.Outsider,
		ability: 'You cannot vote. You might register as evil & as a Minion or Demon, even if dead.',
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.Misregistration ],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'npc_cannot_vote',
				label: 'Cannot vote',
				type: 'self',
				text: 'The NPC cannot vote.',
				effects: [
					Factory.createEffectHasVoteModified({
						id: 'npc_cannot_vote_vote',
						text: 'Cannot vote.'
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'npc_misregisters',
				label: 'Misregisters',
				type: 'self',
				text: 'The NPC can register as evil and as a Minion or Demon, even if dead.',
				effects: [
					Factory.createEffectCanRegisterAs({
						id: 'npc_misregisters_registers',
						registerAs: [ AlignmentType.Evil, RoleType.Minion, RoleType.Demon ],
						onlyToOwner: false
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'retainer',
		name: 'Retainer',
		role: RoleType.Outsider,
		ability: 'You know one player with a Townsfolk ability. If they die, you die at dusk the next day, even if drunk or poisoned.',
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Information ],
		alerts: [
			Factory.createAlert({
				id: 'retainer_mentor_dies',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'reminder', modifierID: 'retainer_mentor' },
				text: 'If the Retainer\'s mentor dies, the Retainer dies at dusk tomorrow, even if drunk or poisoned.'
			})
		],
		wakesFirstNight: [
			Factory.createShowPlayerPlayer({
				id: 'retainer_first_1',
				fromReminders: [ 'retainer_mentor' ],
				text: 'Your mentor is',
				note: 'The mentor'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'retainer_mentor',
				label: 'Mentor',
				type: 'assigned',
				setup: 'yes',
				text: 'The Retainer\'s mentor, a player with a Townsfolk ability: if they die, the Retainer dies at dusk the next day.',
				restrictions: [ 'not_self' ]
			}),
			Factory.createPlayerModifier({
				id: 'retainer_borrowed_time',
				label: 'Borrowed Time',
				type: 'self',
				text: 'The Retainer\'s mentor has died: the Retainer dies at dusk.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'wodeelf',
		name: 'Wode Elf',
		role: RoleType.Outsider,
		ability: 'Each time you are nominated, you change alignment.',
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.ExtraEvil ],
		buffet: { changesAlignment: true },
		alerts: [
			Factory.createAlert({
				id: 'wode_elf_nominated',
				events: [ 'nominated' ],
				subject: { type: 'self' },
				text: 'Each time the Wode Elf is nominated, they change alignment.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerYouAre({
				id: 'wode_elf_other_1',
				text: 'You are',
				note: 'Only if their alignment changed today',
				includeAlignment: true
			})
		]
	})
];

// #endregion

// #region Minions

const minions: Character[] = [
	Factory.createCharacter({
		id: 'angulotl',
		name: 'Angulotl',
		role: RoleType.Minion,
		ability: 'Each night*, choose a player to be poisoned tonight and tomorrow day. Before the Demon acts, they learn which players are currently poisoned.',
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Poisoning ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'angulotl_other_1',
				text: 'Choose a player',
				outcome: { modifierID: 'angulotl_poisoned', action: 'place' },
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'angulotl_poisoned',
				label: 'Poisoned',
				type: 'assigned',
				expires: 'dusk',
				text: 'Poisoned tonight and tomorrow day.',
				effects: [
					Factory.createEffectIsPoisoned({ id: 'angulotl_poisoned_poisoned' })
				]
			}),
			Factory.createPlayerModifier({
				id: 'angulotl_demon',
				label: 'Knows',
				type: 'assigned',
				setup: 'yes',
				text: 'The Demon: learns each night who is poisoned.',
				restrictions: [ RoleType.Demon ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'angulotl_demon_woken',
						nights: 'other',
						repeats: true,
						show: [
							Factory.createShowPlayerPlayer({
								id: 'angulotl_demon_woken_player',
								fromReminders: [ 'angulotl_poisoned' ],
								text: 'These players are poisoned',
								note: 'Every player who is poisoned, from any source'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'duskelf',
		name: 'Dusk Elf',
		role: RoleType.Minion,
		ability: 'If there are five or more players alive when the Demon is executed for the first time, they survive but register as dead. [You are the only Minion]',
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.ExecutionSurvival ],
		alerts: [
			Factory.createAlert({
				id: 'dusk_elf_demon_executed',
				events: [ 'execution' ],
				subject: { type: 'is', role: RoleType.Demon },
				condition: 'five_alive',
				text: 'The first time the Demon is executed, with five or more players alive, they survive but register as dead.'
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'dusk_elf_mod',
				label: '',
				text: 'The Dusk Elf is the only Minion',
				adjustments: [
					Factory.createBagAdjustmentSetRoleCount({ role: RoleType.Minion, count: 1 })
				]
			}),
			Factory.createPlayerModifier({
				id: 'dusk_elf_is_alive',
				label: 'Is alive',
				type: 'assigned',
				text: 'The Demon survived their execution and registers as dead.',
				restrictions: [ RoleType.Demon ]
			})
		]
	}),
	Factory.createCharacter({
		id: 'lightbender',
		name: 'Lightbender',
		role: RoleType.Minion,
		ability: 'The first time you would be executed, your nearest living good neighbour becomes the target of the execution instead.',
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.ExecutionSurvival ],
		alerts: [
			Factory.createAlert({
				id: 'lightbender_executed',
				events: [ 'execution' ],
				subject: { type: 'self' },
				text: 'The first time the Lightbender would be executed, their nearest living good neighbour is executed instead (you choose, if two are as near).'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'lightbender_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Lightbender has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'rival',
		name: 'Rival',
		role: RoleType.Minion,
		ability: 'You have the ability of an in-play Townsfolk. The Townsfolk whose ability you have is poisoned.',
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.Poisoning ],
		alerts: [
			Factory.createAlert({
				id: 'rival_dies',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'self' },
				text: 'If the Rival dies, the Townsfolk whose ability they have is no longer poisoned.'
			})
		],
		wakesFirstNight: [
			Factory.createShowPlayerCharacter({
				id: 'rival_first_1',
				text: 'You have the ability of the',
				note: 'The in-play Townsfolk whose ability the Rival has'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'rival_setup',
				label: 'Is the Rival',
				type: 'self',
				setup: 'yes',
				text: 'Choose an in-play Townsfolk: the Rival has its ability.',
				effects: [
					Factory.createEffectHasTheAbilityOf({
						id: 'rival_ability',
						types: [ RoleType.Townsfolk ],
						inPlay: true
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'rival_poisoned',
				label: 'Poisoned',
				type: 'assigned',
				setup: 'yes',
				text: 'The Townsfolk whose ability the Rival has: poisoned while the Rival lives.',
				restrictions: [ 'not_self', RoleType.Townsfolk ],
				effects: [
					Factory.createEffectIsPoisoned({ id: 'rival_poisoned_poisoned' })
				]
			})
		]
	})
];

// #endregion

// #region Demons

const demons: Character[] = [
	Factory.createCharacter({
		id: 'aurumvas',
		name: 'Aurumvas',
		role: RoleType.Demon,
		ability: 'Each night, choose a player: they die, are poisoned, or become evil (your choice). You cannot kill on night 1, or recruit on consecutive nights. [No minions]',
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Poisoning, ScriptTrait.NoNightDeath, ScriptTrait.ExtraEvil ],
		buffet: { changesAlignment: true },
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'aurumvas_first_1',
				text: 'You may choose a player to poison',
				outcome: { modifierID: 'aurumvas_poisoned', action: 'place' },
				note: 'Either poison a player or make one evil (no kill tonight)',
				min: 0,
				max: 1
			}),
			Factory.createShowPlayerChoosePlayers({
				id: 'aurumvas_first_2',
				text: 'Or choose a player to make evil',
				outcome: { modifierID: 'aurumvas_recruited', action: 'place' },
				min: 0,
				max: 1
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'aurumvas_other_1',
				text: 'You may choose a player to kill',
				outcome: { modifierID: 'aurumvas_dead', action: 'kill' },
				note: 'One player in all: kill, poison, or make evil',
				min: 0,
				max: 1
			}),
			Factory.createShowPlayerChoosePlayers({
				id: 'aurumvas_other_2',
				text: 'Or choose a player to poison',
				outcome: { modifierID: 'aurumvas_poisoned', action: 'place' },
				min: 0,
				max: 1
			}),
			Factory.createShowPlayerChoosePlayers({
				id: 'aurumvas_other_3',
				text: 'Or choose a player to make evil',
				outcome: { modifierID: 'aurumvas_recruited', action: 'place' },
				note: 'Not if they made a player evil last night',
				min: 0,
				max: 1
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'aurumvas_mod',
				label: '',
				text: 'No Minions',
				adjustments: [
					Factory.createBagAdjustmentSetRoleCount({ role: RoleType.Minion, count: 0 })
				]
			}),
			Factory.createPlayerModifier({
				id: 'aurumvas_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Aurumvas.'
			}),
			Factory.createPlayerModifier({
				id: 'aurumvas_poisoned',
				label: 'Poisoned',
				type: 'assigned',
				text: 'Poisoned by the Aurumvas.',
				max: null,
				effects: [
					Factory.createEffectIsPoisoned({ id: 'aurumvas_poisoned_poisoned' })
				]
			}),
			Factory.createPlayerModifier({
				id: 'aurumvas_recruited',
				label: 'Recruited',
				type: 'assigned',
				text: 'Made evil by the Aurumvas: keeps their character, but is now evil.',
				max: null,
				restrictions: [ AlignmentType.Good ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'aurumvas_recruited_woken',
						nights: 'all',
						show: [
							Factory.createShowPlayerYouAre({
								id: 'aurumvas_recruited_woken_youare',
								text: 'You are now',
								note: 'Their own character, now evil; they do not learn who else is evil',
								includeAlignment: true
							})
						]
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'aurumvas_cannot_recruit',
				label: 'Cannot recruit',
				type: 'self',
				expires: 'dawn',
				text: 'The Aurumvas made a player evil last night, so cannot tonight.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'blightphage',
		name: 'Blight Phage',
		role: RoleType.Demon,
		ability: 'Each night*, choose a player: they die. Once per game, you may bring a dead Minion back as a Minion of your choice.',
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Resurrection ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'blight_phage_other_1',
				text: 'Choose a player',
				outcome: { modifierID: 'blight_phage_dead', action: 'kill' },
				note: 'Or nobody, to bring back a dead Minion instead (once per game)',
				min: 0,
				max: 1
			}),
			Factory.createShowPlayerChoosePlayers({
				id: 'blight_phage_other_2',
				text: 'Or choose a dead Minion to bring back',
				outcome: { modifierID: 'blight_phage_returned', action: 'revive' },
				note: 'Once per game, instead of killing',
				min: 0,
				max: 1,
				restrictions: [ 'dead' ]
			}),
			Factory.createShowPlayerChooseCharacters({
				id: 'blight_phage_other_3',
				text: 'Choose which Minion they become',
				min: 0,
				max: 1,
				types: [ RoleType.Minion ],
				change: { type: 'become', alignment: AlignmentType.Evil }
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'blight_phage_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Blight Phage.'
			}),
			Factory.createPlayerModifier({
				id: 'blight_phage_returned',
				label: 'Returned',
				type: 'assigned',
				text: 'A dead Minion the Blight Phage brought back.',
				restrictions: [ RoleType.Minion ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'blight_phage_returned_woken',
						nights: 'other',
						show: [
							Factory.createShowPlayerYouAre({
								id: 'blight_phage_returned_woken_youare',
								text: 'You are alive again, and are now',
								includeAlignment: true
							})
						]
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'blight_phage_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Blight Phage has brought back a Minion.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'hivequeen',
		name: 'Hive Queen',
		role: RoleType.Demon,
		ability: 'Each night*, choose a player: they die. You can then choose to swap roles with an evil player (not a Traveller).',
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.CharacterChange ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'hive_queen_other_1',
				text: 'Choose a player',
				outcome: { modifierID: 'hive_queen_dead', action: 'kill' },
				min: 1,
				max: 1
			}),
			Factory.createShowPlayerChoosePlayers({
				id: 'hive_queen_other_2',
				text: 'You may choose an evil player to swap characters with',
				note: 'Not a Traveller; swap their characters, keeping alignments and reminders, and wake the other player to tell them',
				min: 0,
				max: 1,
				restrictions: [ 'not_self' ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'hive_queen_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Hive Queen.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'tyburaki',
		name: 'Tyburaki',
		role: RoleType.Demon,
		ability: 'Each night*, choose two neighbouring players: the Storyteller chooses one of them to die, then the other is poisoned until dusk the next day.',
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Poisoning ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'tyburaki_other_1',
				text: 'Choose two neighbouring players',
				outcome: { modifierID: 'tyburaki_dead', action: 'kill' },
				note: 'You choose which of them dies; the other is poisoned until dusk tomorrow',
				min: 2,
				max: 2
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'tyburaki_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Tyburaki.'
			}),
			Factory.createPlayerModifier({
				id: 'tyburaki_poisoned',
				label: 'Poisoned',
				type: 'assigned',
				expires: 'dusk',
				text: 'Chosen by the Tyburaki but not killed: poisoned until dusk.',
				effects: [
					Factory.createEffectIsPoisoned({ id: 'tyburaki_poisoned_poisoned' })
				]
			})
		]
	})
];

// #endregion

// #region Travellers

const travellers: Character[] = [
	Factory.createCharacter({
		id: 'celestial',
		name: 'Celestial',
		role: RoleType.Traveller,
		ability: 'Once per game, at night*, choose a dead player; they are resurrected, but if you are evil they become poisoned.',
		abilityStyle: AbilityStyle.OncePerGame,
		wakesOtherNights: [
			Factory.createShowPlayerUseAbility({ id: 'celestial_other_use' }),
			Factory.createShowPlayerChoosePlayers({
				id: 'celestial_other_1',
				text: 'Choose a dead player',
				outcome: { modifierID: 'celestial_resurrected', action: 'revive' },
				note: 'Once per game; if the Celestial is evil, they are also poisoned',
				min: 1,
				max: 1,
				restrictions: [ 'dead' ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'celestial_resurrected',
				label: 'Resurrected',
				type: 'assigned',
				text: 'Brought back to life by the Celestial.'
			}),
			Factory.createPlayerModifier({
				id: 'celestial_poisoned',
				label: 'Poisoned',
				type: 'assigned',
				text: 'Brought back to life by an evil Celestial: poisoned.',
				effects: [
					Factory.createEffectIsPoisoned({ id: 'celestial_poisoned_poisoned' })
				]
			}),
			Factory.createPlayerModifier({
				id: 'celestial_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Celestial has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'dwarf',
		name: 'Dwarf',
		role: RoleType.Traveller,
		ability: 'When you nominate, if the nominee does not share your alignment, they are drunk until dusk the next day.',
		abilityStyle: AbilityStyle.Triggered,
		jinxes: [
			Factory.createJinx({
				characterID: 'wodeelf',
				text: 'If the Dwarf nominates the Wode Elf, the Wode Elf is drunk immediately and so does not switch alignment.'
			})
		],
		alerts: [
			Factory.createAlert({
				id: 'dwarf_nominates',
				events: [ 'nominates' ],
				subject: { type: 'self' },
				text: 'If the Dwarf\'s nominee is not of the Dwarf\'s alignment, they are drunk until dusk tomorrow (before any ability of theirs triggers).'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'dwarf_drunk',
				label: 'Drunk',
				type: 'assigned',
				text: 'Nominated by the Dwarf: drunk until dusk tomorrow.',
				max: null,
				restrictions: [ 'not_self' ],
				effects: [
					Factory.createEffectIsDrunk({ id: 'dwarf_drunk_drunk' })
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'hakaan',
		name: 'Hakaan',
		role: RoleType.Traveller,
		ability: 'If a player of your alignment is executed, you can choose to die instead and learn the role of their nominator.',
		abilityStyle: AbilityStyle.Triggered,
		wakesAfterDeath: true,
		alerts: [
			Factory.createAlert({
				id: 'hakaan_ally_executed',
				events: [ 'execution' ],
				subject: { type: 'ally' },
				text: 'The Hakaan may choose to die instead of this player; tonight they learn the nominator\'s character.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerCharacter({
				id: 'hakaan_other_1',
				text: 'The player who nominated them was the',
				note: 'Only if the Hakaan died in a player\'s place today'
			})
		]
	}),
	Factory.createCharacter({
		id: 'polder',
		name: 'Polder',
		role: RoleType.Traveller,
		ability: 'If you are nominated for execution and survive, at night one player of your alignment learns your nominator’s role. You learn who learned this.',
		abilityStyle: AbilityStyle.Triggered,
		alerts: [
			Factory.createAlert({
				id: 'polder_nominated',
				events: [ 'nominated' ],
				subject: { type: 'self' },
				text: 'If the Polder survives this nomination, tonight a player of their alignment learns the nominator\'s character.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerPlayer({
				id: 'polder_other_1',
				fromReminders: [ 'polder_learns' ],
				text: 'This player learned who nominated you',
				note: 'Only if the Polder was nominated and survived today'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'polder_nominated_survived',
				label: 'Nominated & survived',
				type: 'assigned',
				expires: 'dawn',
				text: 'Nominated the Polder today, and the Polder survived.',
				max: null,
				restrictions: [ 'not_self' ]
			}),
			Factory.createPlayerModifier({
				id: 'polder_learns',
				label: 'Learns',
				type: 'assigned',
				expires: 'dawn',
				text: 'A player of the Polder\'s alignment: learns the character of who nominated the Polder.',
				restrictions: [ 'not_self' ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'polder_learns_woken',
						nights: 'other',
						repeats: true,
						show: [
							Factory.createShowPlayerCharacter({
								id: 'polder_learns_woken_character',
								fromReminder: 'polder_nominated_survived',
								text: 'The player who nominated the Polder is the',
								note: 'The nominator\'s character'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'timeraider',
		name: 'Time Raider',
		role: RoleType.Traveller,
		ability: 'Each night, choose a player; until dusk the next day, if they use an ability that targets another player, it targets a different player instead.',
		abilityStyle: AbilityStyle.EachNight,
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'time_raider_first_1',
				text: 'Choose a player',
				outcome: { modifierID: 'time_raider_redirected', action: 'place' },
				min: 1,
				max: 1
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'time_raider_other_1',
				text: 'Choose a player',
				outcome: { modifierID: 'time_raider_redirected', action: 'place' },
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'time_raider_redirected',
				label: 'Redirected',
				type: 'assigned',
				expires: 'dusk',
				text: 'Until dusk, an ability of theirs that targets another player targets one you choose instead.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'voicelesstalker',
		name: 'Voiceless Talker',
		role: RoleType.Traveller,
		ability: 'Each night*, choose two players (not yourself or a Traveller); their roles (not alignments) are swapped. You cannot nominate.',
		abilityStyle: AbilityStyle.EachNightStar,
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'voiceless_talker_other_1',
				text: 'Choose two players other than yourself',
				note: 'Not Travellers; swap their characters but not their alignments (not if it would make a good Demon); they are not told',
				min: 2,
				max: 2,
				restrictions: [ 'not_self' ]
			})
		]
	})
];

// #endregion

export const Orden: Character[] = [ ...townsfolk, ...outsiders, ...minions, ...demons, ...travellers ].map(orden);
