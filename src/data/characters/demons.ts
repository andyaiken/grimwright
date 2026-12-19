import { AbilityStyle } from '../../enums/ability-style';
import { AlignmentType } from '../../enums/alignment-type';
import type { Character } from '../../models/character';
import { Factory } from '../../logic/factory';
import { RoleType } from '../../enums/role-type';
import { ScriptTrait } from '../../enums/script-trait';

export const Demons: Character[] = [
	Factory.createCharacter({
		id: 'alhadikhia',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.ExtraNightDeath, ScriptTrait.Resurrection ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'al_hadikhia_other_1',
				text: 'You may choose three players',
				note: 'Wake each in turn to choose whether to live or die',
				min: 0,
				max: 3,
				outcome: { modifierID: 'al_hadikhia_1', action: 'place', inOrder: [ 'al_hadikhia_2', 'al_hadikhia_3' ] }
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'al_hadikhia_1',
				label: '1',
				type: 'assigned',
				expires: 'dawn',
				text: 'The first player the Al-Hadikhia chose.'
			}),
			Factory.createPlayerModifier({
				id: 'al_hadikhia_2',
				label: '2',
				type: 'assigned',
				expires: 'dawn',
				text: 'The second player the Al-Hadikhia chose.'
			}),
			Factory.createPlayerModifier({
				id: 'al_hadikhia_3',
				label: '3',
				type: 'assigned',
				expires: 'dawn',
				text: 'The third player the Al-Hadikhia chose.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'fanggu',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.OutsiderCount, ScriptTrait.ExtraEvil, ScriptTrait.CharacterChange ],
		buffet: { changesAlignment: true },
		alerts: [
			Factory.createAlert({
				id: 'fanggu_outsider',
				events: [ 'demon_kill' ],
				subject: { type: 'is', role: RoleType.Outsider },
				text: 'The first Outsider the Fang Gu kills becomes an evil Fang Gu instead, and the old Fang Gu dies.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'fang_gu_other_1',
				outcome: { modifierID: 'fang_gu_dead', action: 'kill' },
				text: 'Choose a player',
				note: 'If it is the first Outsider chosen, they become an evil Fang Gu instead, and the Fang Gu dies',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'fang_gu_mod',
				label: '',
				text: '+1 Outsider',
				adjustments: [
					Factory.createBagAdjustmentChangeRoleCount({
						role: RoleType.Outsider,
						options: [ 1 ]
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'fang_gu_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Fang Gu.'
			}),
			Factory.createPlayerModifier({
				id: 'fang_gu_once',
				label: 'Once',
				type: 'self',
				text: 'The Fang Gu has already jumped to an Outsider.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'imp',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.CharacterChange ],
		alerts: [
			Factory.createAlert({
				id: 'imp_starpass',
				events: [ 'demon_kill' ],
				subject: { type: 'self' },
				text: 'If the Imp chose themself, they die and a Minion becomes the Imp.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'imp_other_1',
				outcome: { modifierID: 'imp_dead', action: 'kill' },
				text: 'Choose a player',
				note: 'If the Imp chose themself, wake a Minion: they become the Imp',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'imp_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Imp.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'kazali',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.OutsiderCount ],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'kazali_first_1',
				text: 'Choose your Minions',
				min: 0,
				max: 3
			}),
			Factory.createShowPlayerChooseCharacters({
				id: 'kazali_first_2',
				text: 'Choose which Minion each becomes',
				note: 'Which Minion each chosen player becomes',
				min: 0,
				max: 3,
				types: [ RoleType.Minion ],
				change: { type: 'become', alignment: AlignmentType.Evil }
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'kazali_other_1',
				outcome: { modifierID: 'kazali_dead', action: 'kill' },
				text: 'Choose a player',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'kazali_mod',
				label: '',
				text: 'No Minions. -? to +? Outsiders',
				adjustments: [
					Factory.createBagAdjustmentSetRoleCount({
						role: RoleType.Minion,
						count: 0
					}),
					Factory.createBagAdjustmentChangeRoleCount({
						role: RoleType.Outsider,
						options: null
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'kazali_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Kazali.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'legion',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Misregistration, ScriptTrait.NoNightDeath, ScriptTrait.ExtraEvil, ScriptTrait.Expert ],
		buffet: { changesAlignment: true },
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'legion_other_1',
				action: 'Choose a player, who might die.'
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'legion_mod',
				label: '',
				text: 'Most players are Legion',
				adjustments: [
					Factory.createBagAdjustmentSetRoleCount({
						role: RoleType.Minion,
						count: 0
					}),
					Factory.createBagAdjustmentAddCharacter({
						characterID: 'legion',
						copies: 'majority'
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'legion_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Legion.'
			}),
			Factory.createPlayerModifier({
				id: 'legion_about_to_die',
				label: 'About to die',
				type: 'assigned',
				text: 'Being voted on: the execution fails if only evil players voted.'
			}),
			Factory.createPlayerModifier({
				id: 'legion_registers_as_minion',
				label: 'Registers as Minion',
				type: 'self',
				text: 'Legion also registers as a Minion.',
				effects: [
					Factory.createEffectCanRegisterAs({
						id: 'legion_registers_as_minion_registers',
						registerAs: [ RoleType.Minion ],
						onlyToOwner: false
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'leviathan',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.WinCondition, ScriptTrait.Expert ],
		alerts: [
			Factory.createAlert({
				id: 'leviathan_good',
				events: [ 'execution' ],
				subject: { type: 'is', role: AlignmentType.Good },
				text: 'If more than one good player is executed, evil wins.'
			})
		],
		wakesFirstNight: [
			Factory.createShowPlayerStorytellerAction({
				id: 'leviathan_first_1',
				action: 'Announce at dawn that the Leviathan is in play.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'leviathan_other_1',
				action: 'Advance the day marker.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'leviathan_day_1',
				label: 'Day 1',
				type: 'self',
				text: 'Day 1.'
			}),
			Factory.createPlayerModifier({
				id: 'leviathan_day_2',
				label: 'Day 2',
				type: 'self',
				text: 'Day 2.'
			}),
			Factory.createPlayerModifier({
				id: 'leviathan_day_3',
				label: 'Day 3',
				type: 'self',
				text: 'Day 3.'
			}),
			Factory.createPlayerModifier({
				id: 'leviathan_day_4',
				label: 'Day 4',
				type: 'self',
				text: 'Day 4.'
			}),
			Factory.createPlayerModifier({
				id: 'leviathan_day_5',
				label: 'Day 5',
				type: 'self',
				text: 'Day 5: after today, evil wins.'
			}),
			Factory.createPlayerModifier({
				id: 'leviathan_good_player_executed',
				label: 'Good player executed',
				type: 'self',
				text: 'A good player has been executed.'
			}),
			Factory.createPlayerModifier({
				id: 'leviathan_win_condition',
				label: 'Win condition',
				type: 'self',
				text: 'If more than one good player is executed, evil wins. After day 5, evil wins.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'leviathan_win_condition_win',
						text: 'If more than one good player is executed, evil wins. After day 5, evil wins.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'lilmonsta',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.NoNightDeath, ScriptTrait.Expert ],
		wakesFirstNight: [
			Factory.createShowPlayerStorytellerAction({
				id: 'lil_monsta_first_1',
				action: 'Wake the Minions: they choose who babysits Lil\' Monsta.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'lil_monsta_other_1',
				action: 'Wake the Minions to choose a babysitter, then choose a player who might die.'
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'lil_monsta_mod',
				label: '',
				text: '+1 Minion',
				adjustments: [
					Factory.createBagAdjustmentChangeRoleCount({
						role: RoleType.Minion,
						options: [ 1 ]
					}),
					Factory.createBagAdjustmentSetRoleCount({
						role: RoleType.Demon,
						count: 0
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'lil_monsta_is_the_demon',
				label: 'Is the Demon',
				type: 'assigned',
				text: 'The Minion babysitting Lil\' Monsta.',
				restrictions: [ RoleType.Minion ],
				effects: [
					Factory.createEffectCanRegisterAs({
						id: 'lil_monsta_is_the_demon_registers',
						registerAs: [ RoleType.Demon ],
						onlyToOwner: false
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'lil_monsta_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Lil\' Monsta.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'lleech',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Poisoning, ScriptTrait.ExecutionSurvival ],
		alerts: [
			Factory.createAlert({
				id: 'lleech_host',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'reminder', modifierID: 'lleech_poisoned' },
				text: 'If the Lleech\'s host dies, the Lleech dies too.'
			}),
			Factory.createAlert({
				id: 'lleech_self',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'self' },
				text: 'The Lleech only dies if their host is dead.'
			})
		],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'lleech_first_1',
				text: 'Choose a living player to be your host',
				outcome: { modifierID: 'lleech_poisoned', action: 'place' },
				note: 'Their host',
				min: 1,
				max: 1,
				restrictions: [ 'alive' ]
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'lleech_other_1',
				outcome: { modifierID: 'lleech_dead', action: 'kill' },
				text: 'Choose a player',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'lleech_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Lleech.'
			}),
			Factory.createPlayerModifier({
				id: 'lleech_poisoned',
				label: 'Poisoned',
				type: 'assigned',
				text: 'The Lleech\'s host: poisoned, and the Lleech dies if and only if they die.',
				restrictions: [ 'not_self' ],
				effects: [
					Factory.createEffectIsPoisoned({
						id: 'lleech_poisoned_poisoned'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'lordoftyphon',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.OutsiderCount, ScriptTrait.ExtraEvil ],
		buffet: { changesAlignment: true },
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'lord_of_typhon_other_1',
				outcome: { modifierID: 'lord_of_typhon_dead', action: 'kill' },
				text: 'Choose a player',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'lord_of_typhon_mod',
				label: '',
				text: '+1 Minion. -? to +? Outsiders',
				adjustments: [
					Factory.createBagAdjustmentChangeRoleCount({
						role: RoleType.Minion,
						options: [ 1 ]
					}),
					Factory.createBagAdjustmentChangeRoleCount({
						role: RoleType.Outsider,
						options: null
					})
				]
			}),
			Factory.createSeatingModifier({
				id: 'lord_of_typhon_seating',
				label: '',
				text: 'The evil players sit in an unbroken line, with the Lord of Typhon at its centre.',
				requirements: [
					Factory.createSeatingRequirementInLine({
						types: [ AlignmentType.Evil ],
						ownerInMiddle: true
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'lord_of_typhon_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Lord of Typhon.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'nodashii',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Poisoning ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'no_dashii_other_1',
				outcome: { modifierID: 'no_dashii_dead', action: 'kill' },
				text: 'Choose a player',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'no_dashii_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the No Dashii.'
			}),
			Factory.createPlayerModifier({
				id: 'no_dashii_poisoned',
				label: 'Poisoned',
				type: 'assigned',
				text: 'One of the No Dashii\'s two nearest Townsfolk neighbours.',
				max: 2,
				restrictions: [ 'not_self', RoleType.Townsfolk ],
				effects: [
					Factory.createEffectIsPoisoned({
						id: 'no_dashii_poisoned_poisoned'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'ojo',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		wakesOtherNights: [
			Factory.createShowPlayerChooseCharacters({
				id: 'ojo_other_1',
				text: 'Choose a character',
				note: 'If that character is not in play, the Storyteller chooses who dies',
				min: 1,
				max: 1,
				outcome: { modifierID: 'ojo_dead', action: 'kill' }
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'ojo_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Ojo.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'po',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.ExtraNightDeath, ScriptTrait.NoNightDeath ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'po_other_1',
				outcome: { modifierID: 'po_dead', action: 'kill' },
				text: 'You may choose a player, or three if you chose nobody last time',
				note: 'Up to one player, or three if they chose nobody last time',
				min: 0,
				max: 3
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'po_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Po.',
				max: 3
			}),
			Factory.createPlayerModifier({
				id: 'po_3_attacks',
				label: '3 attacks',
				type: 'self',
				text: 'The Po chose nobody last night, so chooses three players tonight.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'pukka',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Poisoning ],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'pukka_first_1',
				text: 'Choose a player',
				outcome: { modifierID: 'pukka_poisoned', action: 'place' },
				min: 1,
				max: 1
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'pukka_other_1',
				text: 'Choose a player',
				outcome: { modifierID: 'pukka_poisoned', action: 'place' },
				note: 'The player poisoned last night dies',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'pukka_poisoned',
				label: 'Poisoned',
				type: 'assigned',
				text: 'Poisoned by the Pukka: dies when the Pukka chooses another player.',
				effects: [
					Factory.createEffectIsPoisoned({
						id: 'pukka_poisoned_poisoned'
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'pukka_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Pukka.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'riot',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.Expert ],
		modifiers: [
			Factory.createBagModifier({
				id: 'riot_mod',
				label: '',
				text: 'All Minions are Riot',
				adjustments: [
					Factory.createBagAdjustmentReplaceRole({
						role: RoleType.Minion,
						characterID: 'riot'
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'riot_day_3',
				label: 'Day 3',
				type: 'self',
				text: 'Day 3: the Minions become Riot.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'shabaloth',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.ExtraNightDeath, ScriptTrait.Resurrection ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'shabaloth_other_1',
				outcome: { modifierID: 'shabaloth_dead', action: 'kill' },
				text: 'Choose two players',
				note: 'One of last night\'s victims might return to life',
				min: 2,
				max: 2
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'shabaloth_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Shabaloth.',
				max: 2
			}),
			Factory.createPlayerModifier({
				id: 'shabaloth_alive',
				label: 'Alive',
				type: 'assigned',
				text: 'Brought back to life by the Shabaloth.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'vigormortis',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Poisoning, ScriptTrait.OutsiderCount ],
		alerts: [
			Factory.createAlert({
				id: 'vigormortis_minion',
				events: [ 'demon_kill' ],
				subject: { type: 'is', role: RoleType.Minion },
				text: 'A Minion the Vigormortis kills keeps their ability, and poisons one of their Townsfolk neighbours.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'vigormortis_other_1',
				outcome: { modifierID: 'vigormortis_dead', action: 'kill' },
				text: 'Choose a player',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'vigormortis_mod',
				label: '',
				text: '-1 Outsider',
				adjustments: [
					Factory.createBagAdjustmentChangeRoleCount({
						role: RoleType.Outsider,
						options: [ -1 ]
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'vigormortis_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Vigormortis.'
			}),
			Factory.createPlayerModifier({
				id: 'vigormortis_has_ability',
				label: 'Has ability',
				type: 'assigned',
				text: 'A Minion killed by the Vigormortis keeps their ability.',
				max: null,
				restrictions: [ RoleType.Minion ],
				effects: [
					Factory.createEffectKeepsAbility({ id: 'vigormortis_has_ability_keeps' })
				]
			}),
			Factory.createPlayerModifier({
				id: 'vigormortis_poisoned',
				label: 'Poisoned',
				type: 'assigned',
				text: 'A Townsfolk neighbour poisoned by a Minion the Vigormortis killed.',
				max: null,
				restrictions: [ RoleType.Townsfolk ],
				effects: [
					Factory.createEffectIsPoisoned({
						id: 'vigormortis_poisoned_poisoned'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'vortox',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.FalseInformation, ScriptTrait.WinCondition ],
		advice: [
			Factory.createScriptAdvice({
				id: 'vortox_advice_1',
				condition: { type: 'fewer_than', traits: [ ScriptTrait.Information ], count: 6 },
				severity: 'note',
				text: 'The Vortox makes what Townsfolk learn false, so it does little unless plenty of them learn things.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'vortox_other_1',
				outcome: { modifierID: 'vortox_dead', action: 'kill' },
				text: 'Choose a player',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'vortox_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Vortox.'
			}),
			Factory.createPlayerModifier({
				id: 'vortox_win_condition',
				label: 'Win condition',
				type: 'self',
				text: 'Each day, if nobody is executed, evil wins.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'vortox_win_condition_win',
						text: 'Each day, if nobody is executed, evil wins.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'yaggababble',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.PublicStatement,
		traits: [ ScriptTrait.ExtraNightDeath, ScriptTrait.NoNightDeath ],
		wakesFirstNight: [
			Factory.createShowPlayerPrompt({
				id: 'yaggababble_first_1',
				text: 'Your secret phrase is…',
				fromReminder: 'yaggababble_phrase'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'yaggababble_other_1',
				action: 'For each time the phrase was said today, choose a player who might die.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'yaggababble_phrase',
				label: 'Secret phrase',
				type: 'self',
				setup: 'yes',
				chooseInBag: true,
				text: 'Choose the Yaggababble\'s secret phrase.',
				effects: [
					Factory.createEffectHasSecret({
						id: 'yaggababble_phrase_secret',
						label: 'Secret phrase'
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'yaggababble_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Yaggababble.',
				max: null
			})
		]
	}),
	Factory.createCharacter({
		id: 'zombuul',
		role: RoleType.Demon,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.NoNightDeath, ScriptTrait.ExecutionSurvival ],
		advice: [
			Factory.createScriptAdvice({
				id: 'zombuul_advice_1',
				condition: { type: 'fewer_than', traits: [ ScriptTrait.NoNightDeath ], count: 2 },
				severity: 'note',
				text: 'The Zombuul kills nobody after a day with no death, so it needs other reasons for a quiet night to hide behind.'
			})
		],
		alerts: [
			Factory.createAlert({
				id: 'zombuul_dies',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'self' },
				text: 'The first time the Zombuul dies, they live on but register as dead.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'zombuul_other_1',
				outcome: { modifierID: 'zombuul_dead', action: 'kill' },
				text: 'Choose a player',
				note: 'Only if nobody died today',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'zombuul_died_today',
				label: 'Died today',
				type: 'assigned',
				text: 'A player died today, so the Zombuul does not kill tonight.'
			}),
			Factory.createPlayerModifier({
				id: 'zombuul_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Zombuul.'
			})
		]
	})
];
