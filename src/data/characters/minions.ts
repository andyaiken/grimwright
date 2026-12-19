import { AbilityStyle } from '../../enums/ability-style';
import { AlignmentType } from '../../enums/alignment-type';
import type { Character } from '../../models/character';
import { Factory } from '../../logic/factory';
import { RoleType } from '../../enums/role-type';
import { ScriptTrait } from '../../enums/script-trait';

export const Minions: Character[] = [
	Factory.createCharacter({
		id: 'assassin',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.OncePerGame,
		traits: [ ScriptTrait.ExtraNightDeath ],
		wakesOtherNights: [
			Factory.createShowPlayerUseAbility({ id: 'assassin_other_use' }),
			Factory.createShowPlayerChoosePlayers({
				id: 'assassin_other_1',
				outcome: { modifierID: 'assassin_dead', action: 'kill' },
				text: 'Choose a player',
				note: 'Once per game',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'assassin_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Assassin.'
			}),
			Factory.createPlayerModifier({
				id: 'assassin_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Assassin has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'baron',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.OutsiderCount ],
		modifiers: [
			Factory.createBagModifier({
				id: 'baron-mod',
				label: '',
				text: '+2 Outsiders',
				adjustments: [
					Factory.createBagAdjustmentChangeRoleCount({
						role: RoleType.Outsider,
						options: [ 2 ]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'boffin',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.Passive,
		wakesFirstNight: [
			Factory.createShowPlayerCharacter({
				id: 'boffin_first_1',
				text: 'The Demon has the ability of the',
				note: 'The good character whose ability the Demon has'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'boffin_setup',
				label: 'Demon ability',
				type: 'assigned',
				setup: 'yes',
				chooseInBag: true,
				text: 'Choose a good character that is not in play: the Demon has its ability.',
				restrictions: [ RoleType.Demon ],
				effects: [
					Factory.createEffectHasTheAbilityOf({
						id: 'boffin_ability',
						types: [ AlignmentType.Good ],
						inPlay: false
					}),
					Factory.createEffectIsWoken({
						id: 'boffin_setup_woken',
						nights: 'first',
						show: [
							Factory.createShowPlayerCharacter({
								id: 'boffin_setup_woken_character',
								text: 'You have the ability of the',
								note: 'The good character whose ability the Demon has'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'boomdandy',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.Triggered,
		alerts: [
			Factory.createAlert({
				id: 'boomdandy_executed',
				events: [ 'execution' ],
				subject: { type: 'self' },
				text: 'If the Boomdandy is executed, all but three players die. After a countdown from ten, the player most pointed at dies.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'cerenovus',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Madness ],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'cerenovus_first_1',
				text: 'Choose a player',
				outcome: { modifierID: 'cerenovus_mad', action: 'place' },
				min: 1,
				max: 1
			}),
			Factory.createShowPlayerChooseCharacters({
				id: 'cerenovus_first_2',
				text: 'Choose a good character',
				note: 'The character they must be “mad” about',
				min: 1,
				max: 1,
				types: [ AlignmentType.Good ]
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'cerenovus_other_1',
				text: 'Choose a player',
				outcome: { modifierID: 'cerenovus_mad', action: 'place' },
				min: 1,
				max: 1
			}),
			Factory.createShowPlayerChooseCharacters({
				id: 'cerenovus_other_2',
				text: 'Choose a good character',
				note: 'The character they must be “mad” about',
				min: 1,
				max: 1,
				types: [ AlignmentType.Good ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'cerenovus_mad',
				label: 'Mad',
				type: 'assigned',
				expires: 'dusk',
				text: 'Must be “mad” about being a character tomorrow, or might be executed.',
				effects: [
					Factory.createEffectIsMadAs({
						id: 'cerenovus_mad_as',
						types: [ AlignmentType.Good ]
					}),
					Factory.createEffectIsWoken({
						id: 'cerenovus_mad_woken',
						nights: 'all',
						repeats: true,
						show: [
							Factory.createShowPlayerCharacter({
								id: 'cerenovus_mad_woken_character',
								text: 'You must be “mad” that you are the',
								note: 'The character they must be “mad” about'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'devilsadvocate',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.ExecutionSurvival ],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'devils_advocate_first_1',
				text: 'Choose a living player',
				outcome: { modifierID: 'devils_advocate_survives_execution', action: 'place' },
				note: 'Not the player chosen last night',
				min: 1,
				max: 1,
				restrictions: [ 'alive', 'not_previous' ]
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'devils_advocate_other_1',
				text: 'Choose a living player',
				outcome: { modifierID: 'devils_advocate_survives_execution', action: 'place' },
				note: 'Not the player chosen last night',
				min: 1,
				max: 1,
				restrictions: [ 'alive', 'not_previous' ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'devils_advocate_survives_execution',
				label: 'Survives execution',
				type: 'assigned',
				expires: 'dusk',
				text: 'If executed tomorrow, they do not die.',
				effects: [
					Factory.createEffectIsProtected({
						id: 'devils_advocate_survives_execution_protected',
						fromExecution: true,
						fromMurder: false
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'eviltwin',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.WinCondition ],
		alerts: [
			Factory.createAlert({
				id: 'eviltwin_twin',
				events: [ 'execution' ],
				subject: { type: 'reminder', modifierID: 'evil_twin_twin' },
				text: 'If the good twin is executed, evil wins.'
			})
		],
		wakesFirstNight: [
			Factory.createShowPlayerPlayer({
				id: 'evil_twin_first_1',
				fromReminders: [ 'evil_twin_twin' ],
				text: 'Your twin is',
				note: 'The good twin'
			}),
			Factory.createShowPlayerCharacter({
				id: 'evil_twin_first_2',
				fromReminder: 'evil_twin_twin',
				text: 'They are the',
				note: 'The good twin\'s character'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'evil_twin_twin',
				label: 'Twin',
				type: 'assigned',
				setup: 'yes',
				text: 'The Evil Twin\'s good twin.',
				restrictions: [ 'not_self' ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'evil_twin_twin_woken',
						nights: 'first',
						show: [
							Factory.createShowPlayerPlayer({
								id: 'evil_twin_twin_woken_player',
								text: 'Your twin is',
								note: 'The Evil Twin'
							}),
							Factory.createShowPlayerCharacter({
								id: 'evil_twin_twin_woken_character',
								text: 'They are the',
								note: 'The Evil Twin character'
							})
						]
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'evil_twin_win_condition',
				label: 'Win condition',
				type: 'self',
				text: 'If the good twin is executed, evil wins. Good cannot win while both twins live.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'evil_twin_win_condition_win',
						text: 'If the good twin is executed, evil wins. Good cannot win while both twins live.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'fearmonger',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.WinCondition ],
		alerts: [
			Factory.createAlert({
				id: 'fearmonger_feared',
				events: [ 'execution' ],
				subject: { type: 'reminder', modifierID: 'fearmonger_fear' },
				text: 'If the Fearmonger nominated this player and they are executed, their team loses.'
			})
		],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'fearmonger_first_1',
				text: 'Choose a player',
				outcome: { modifierID: 'fearmonger_fear', action: 'place' },
				min: 1,
				max: 1
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'fearmonger_other_1',
				text: 'Choose a player',
				outcome: { modifierID: 'fearmonger_fear', action: 'place' },
				note: 'If it is a new player, announce at dawn that the Fearmonger chose someone',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'fearmonger_fear',
				label: 'Fear',
				type: 'assigned',
				text: 'If the Fearmonger nominates and executes this player, their team loses.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'fearmonger_fear_win',
						text: 'If the Fearmonger nominates and executes this player, their team loses.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'goblin',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.PublicStatement,
		traits: [ ScriptTrait.WinCondition ],
		alerts: [
			Factory.createAlert({
				id: 'goblin_claim',
				events: [ 'nominated', 'execution' ],
				subject: { type: 'self' },
				text: 'If the Goblin publicly claimed to be the Goblin when nominated and is executed that day, evil wins.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'goblin_claimed',
				label: 'Claimed',
				type: 'self',
				text: 'The Goblin claimed to be the Goblin when nominated today.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'goblin_claimed_win',
						text: 'If executed today after claiming to be the Goblin, the Goblin\'s team wins.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'godfather',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.OutsiderCount, ScriptTrait.ExtraNightDeath ],
		alerts: [
			Factory.createAlert({
				id: 'godfather_outsider',
				events: [ 'execution' ],
				subject: { type: 'is', role: RoleType.Outsider },
				text: 'If an Outsider dies today, the Godfather wakes tonight to choose a player: they die.'
			})
		],
		wakesFirstNight: [
			Factory.createShowPlayerCharacter({
				id: 'godfather_first_1',
				text: 'These Outsiders are in play',
				note: 'The Outsiders in play',
				answer: { type: 'in_play', role: RoleType.Outsider }
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'godfather_other_1',
				outcome: { modifierID: 'godfather_dead', action: 'kill' },
				text: 'Choose a player',
				note: 'Only if an Outsider died today',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'godfather_mod',
				label: '',
				text: '-1 or +1 Outsider',
				adjustments: [
					Factory.createBagAdjustmentChangeRoleCount({
						role: RoleType.Outsider,
						options: [ -1, 1 ]
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'godfather_died_today',
				label: 'Died today',
				type: 'assigned',
				text: 'An Outsider who died today.',
				restrictions: [ RoleType.Outsider ]
			}),
			Factory.createPlayerModifier({
				id: 'godfather_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Godfather.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'harpy',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Madness ],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'harpy_first_1',
				text: 'Choose two players',
				min: 2,
				max: 2,
				outcome: { modifierID: 'harpy_mad', action: 'place', inOrder: [ 'harpy_2nd' ] }
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'harpy_other_1',
				text: 'Choose two players',
				min: 2,
				max: 2,
				outcome: { modifierID: 'harpy_mad', action: 'place', inOrder: [ 'harpy_2nd' ] }
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'harpy_mad',
				label: 'Mad',
				type: 'assigned',
				expires: 'dusk',
				text: 'Must be “mad” that the second player is evil; if not, either or both of them may die.',
				effects: [
					Factory.createEffectIsWoken({
						id: 'harpy_mad_woken',
						nights: 'all',
						repeats: true,
						show: [
							Factory.createShowPlayerPlayer({
								id: 'harpy_mad_woken_player',
								text: 'You must be “mad” that this player is evil',
								note: 'The second player, who they must be “mad” is evil',
								fromReminders: [ 'harpy_2nd' ]
							})
						]
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'harpy_2nd',
				label: '2nd',
				type: 'assigned',
				expires: 'dusk',
				text: 'The second player the Harpy chose.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'marionette',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.Passive,
		modifiers: [
			Factory.createSeatingModifier({
				id: 'marionette_seating',
				label: '',
				text: 'You neighbour the Demon',
				requirements: [
					Factory.createSeatingRequirementNeighbours({
						types: [ RoleType.Demon ]
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'marionette_setup',
				label: 'Is the Marionette',
				type: 'self',
				setup: 'yes',
				chooseInBag: true,
				text: 'Choose a good character that is not in play: the Marionette believes they are this character.',
				effects: [
					Factory.createEffectBelievesTheyAre({
						id: 'marionette_believes',
						types: [ AlignmentType.Good ],
						inPlay: false
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'marionette_demon',
				label: 'Knows',
				type: 'assigned',
				setup: 'yes',
				text: 'The Demon: knows who the Marionette is.',
				restrictions: [ RoleType.Demon ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'marionette_demon_woken',
						nights: 'first',
						show: [
							Factory.createShowPlayerPlayer({
								id: 'marionette_demon_woken_player',
								fromOwner: true,
								text: 'Your Marionette is',
								note: 'The Marionette'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'mastermind',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.WinCondition ],
		alerts: [
			Factory.createAlert({
				id: 'mastermind_demon',
				events: [ 'execution' ],
				subject: { type: 'is', role: RoleType.Demon },
				text: 'If the Demon is executed, the game goes on for another day; whichever team has a player executed that day loses.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'mastermind_win_condition',
				label: 'Win condition',
				type: 'self',
				text: 'If the Demon is executed, the game goes on for another day; whichever team has a player executed that day loses.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'mastermind_win_condition_win',
						text: 'If the Demon is executed, the game goes on for another day; whichever team has a player executed that day loses.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'mezepheles',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.ExtraEvil ],
		buffet: { changesAlignment: true },
		wakesFirstNight: [
			Factory.createShowPlayerPrompt({
				id: 'mezepheles_first_1',
				text: 'Your secret word is…',
				fromReminder: 'mezepheles_word'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'mezepheles_other_1',
				action: 'If a good player said the word today, they become evil tonight.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'mezepheles_word',
				label: 'Secret word',
				type: 'self',
				setup: 'yes',
				chooseInBag: true,
				text: 'Choose the Mezepheles\' secret word.',
				effects: [
					Factory.createEffectHasSecret({
						id: 'mezepheles_word_secret',
						label: 'Secret word'
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'mezepheles_turns_evil',
				label: 'Turns evil',
				type: 'assigned',
				text: 'Said the secret word: becomes evil tonight.',
				restrictions: [ AlignmentType.Good ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'mezepheles_turns_evil_woken',
						nights: 'other',
						show: [
							Factory.createShowPlayerYouAre({
								id: 'mezepheles_turns_evil_woken_youare',
								text: 'You are now',
								note: 'They are now evil',
								includeAlignment: true
							})
						]
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'mezepheles_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Mezepheles has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'organgrinder',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.Passive,
		wakesFirstNight: [
			Factory.createShowPlayerChooseYesNo({
				id: 'organ_grinder_first_1',
				text: 'Do you choose to be drunk until dusk?'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChooseYesNo({
				id: 'organ_grinder_other_1',
				text: 'Do you choose to be drunk until dusk?'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'organ_grinder_about_to_die',
				label: 'About to die',
				type: 'assigned',
				text: 'Being voted on in secret.'
			}),
			Factory.createPlayerModifier({
				id: 'organ_grinder_drunk',
				label: 'Drunk',
				type: 'self',
				text: 'The Organ Grinder chose to be drunk until dusk.',
				effects: [
					Factory.createEffectIsDrunk({
						id: 'organ_grinder_drunk_drunk'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'pithag',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.ExtraNightDeath, ScriptTrait.CharacterChange ],
		buffet: { banned: true },
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'pit_hag_other_1',
				text: 'Choose a player',
				min: 1,
				max: 1
			}),
			Factory.createShowPlayerChooseCharacters({
				id: 'pit_hag_other_2',
				text: 'Choose a character that is not in play',
				min: 1,
				max: 1,
				inPlay: false,
				change: { type: 'become', alignment: 'keep', ifDemonMade: 'A new Demon was made: deaths tonight are arbitrary, so you choose who dies.' }
			})
		]
	}),
	Factory.createCharacter({
		id: 'poisoner',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Poisoning ],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'poisoner_first_1',
				text: 'Choose a player',
				outcome: { modifierID: 'poisoner_poisoned', action: 'place' },
				min: 1,
				max: 1
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'poisoner_other_1',
				text: 'Choose a player',
				outcome: { modifierID: 'poisoner_poisoned', action: 'place' },
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'poisoner_poisoned',
				label: 'Poisoned',
				type: 'assigned',
				expires: 'dusk',
				text: 'Poisoned tonight and tomorrow day.',
				effects: [
					Factory.createEffectIsPoisoned({
						id: 'poisoner_poisoned_poisoned'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'psychopath',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.Day,
		alerts: [
			Factory.createAlert({
				id: 'psychopath_executed',
				events: [ 'execution' ],
				subject: { type: 'self' },
				text: 'If the Psychopath is executed, they only die if they lose roshambo.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'scarletwoman',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.CharacterChange ],
		alerts: [
			Factory.createAlert({
				id: 'scarletwoman_demon',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'is', role: RoleType.Demon },
				condition: 'five_alive',
				text: 'Five or more players are alive: if the Demon dies, the Scarlet Woman becomes the Demon.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerYouAre({
				id: 'scarlet_woman_other_1',
				text: 'You are now',
				note: 'Only if the Scarlet Woman became the Demon today',
				includeAlignment: false
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'scarlet_woman_demon',
				label: 'Demon',
				type: 'self',
				text: 'The Scarlet Woman has become the Demon.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'spy',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Misregistration ],
		wakesFirstNight: [
			Factory.createShowPlayerGrimoire({
				id: 'spy_first_1',
				text: 'This is the Grimoire'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerGrimoire({
				id: 'spy_other_1',
				text: 'This is the Grimoire'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'spy_misregisters',
				label: 'Misregisters',
				type: 'self',
				text: 'The Spy can register as good and as a Townsfolk or Outsider, alive or dead.',
				effects: [
					Factory.createEffectCanRegisterAs({
						id: 'spy_misregisters_registers',
						registerAs: [ AlignmentType.Good, RoleType.Townsfolk, RoleType.Outsider ],
						onlyToOwner: false
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'summoner',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.OncePerGame,
		traits: [ ScriptTrait.NoNightDeath, ScriptTrait.CharacterChange ],
		buffet: { pickableBy: [ RoleType.Demon ] },
		wakesFirstNight: [
			Factory.createShowPlayerBluffsAre({
				id: 'summoner_first_1',
				text: 'These characters are not in play',
				note: 'Three bluffs'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'summoner_other_1',
				text: 'Choose a player to become a Demon',
				note: 'Only on the third night',
				min: 1,
				max: 1
			}),
			Factory.createShowPlayerChooseCharacters({
				id: 'summoner_other_2',
				text: 'Choose which Demon they become',
				min: 1,
				max: 1,
				types: [ RoleType.Demon ],
				change: { type: 'become', alignment: AlignmentType.Evil }
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'summoner_mod',
				label: '',
				text: 'No Demon',
				adjustments: [
					Factory.createBagAdjustmentSetRoleCount({
						role: RoleType.Demon,
						count: 0
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'summoner_night_1',
				label: 'Night 1',
				type: 'self',
				text: 'The Summoner\'s first night.'
			}),
			Factory.createPlayerModifier({
				id: 'summoner_night_2',
				label: 'Night 2',
				type: 'self',
				text: 'The Summoner\'s second night.'
			}),
			Factory.createPlayerModifier({
				id: 'summoner_night_3',
				label: 'Night 3',
				type: 'self',
				text: 'The Summoner\'s third night: they make a Demon.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'vizier',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.ExecutionSurvival ],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'vizier_cannot_die',
				label: 'Cannot die',
				type: 'self',
				text: 'The Vizier cannot die during the day.',
				effects: [
					Factory.createEffectIsProtected({
						id: 'vizier_cannot_die_protected',
						fromExecution: true,
						fromMurder: false
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'widow',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Poisoning ],
		wakesFirstNight: [
			Factory.createShowPlayerGrimoire({
				id: 'widow_first_1',
				text: 'This is the Grimoire'
			}),
			Factory.createShowPlayerChoosePlayers({
				id: 'widow_first_2',
				text: 'Choose a player',
				outcome: { modifierID: 'widow_poisoned', action: 'place' },
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'widow_poisoned',
				label: 'Poisoned',
				type: 'assigned',
				text: 'Poisoned by the Widow.',
				effects: [
					Factory.createEffectIsPoisoned({
						id: 'widow_poisoned_poisoned'
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'widow_knows',
				label: 'Knows',
				type: 'assigned',
				setup: 'yes',
				text: 'The good player who knows a Widow is in play.',
				restrictions: [ AlignmentType.Good ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'widow_knows_woken',
						nights: 'first',
						show: [
							Factory.createShowPlayerCharacter({
								id: 'widow_knows_woken_character',
								fromOwner: true,
								text: 'This character is in play',
								note: 'The Widow'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'witch',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.EachNight,
		alerts: [
			Factory.createAlert({
				id: 'witch_cursed',
				events: [ 'nominates' ],
				subject: { type: 'reminder', modifierID: 'witch_cursed' },
				condition: 'more_than_three_alive',
				text: 'The Witch cursed this player: if they nominate, they die.'
			})
		],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'witch_first_1',
				text: 'Choose a player',
				outcome: { modifierID: 'witch_cursed', action: 'place' },
				min: 1,
				max: 1
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'witch_other_1',
				text: 'Choose a player',
				outcome: { modifierID: 'witch_cursed', action: 'place' },
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'witch_cursed',
				label: 'Cursed',
				type: 'assigned',
				expires: 'dusk',
				text: 'If they nominate tomorrow, they die.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'wizard',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.OncePerGame,
		traits: [ ScriptTrait.Expert ],
		wakesFirstNight: [
			Factory.createShowPlayerChooseYesNo({
				id: 'wizard_first_1',
				note: 'Once per game',
				text: 'Do you make a wish?'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChooseYesNo({
				id: 'wizard_other_1',
				note: 'Once per game',
				text: 'Do you make a wish?'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'wizard_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Wizard has used their ability.'
			}),
			Factory.createPlayerModifier({
				id: 'wizard_clue',
				label: 'Clue',
				type: 'assigned',
				text: 'A clue to the Wizard\'s wish.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'wraith',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.Passive
	}),
	Factory.createCharacter({
		id: 'xaan',
		role: RoleType.Minion,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.Poisoning, ScriptTrait.OutsiderCount ],
		wakesFirstNight: [
			Factory.createShowPlayerStorytellerAction({
				id: 'xaan_first_1',
				action: 'On night X, every Townsfolk is poisoned until the next dusk.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'xaan_other_1',
				action: 'On night X, every Townsfolk is poisoned until the next dusk.'
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'xaan_mod',
				label: '',
				text: 'X Outsiders',
				adjustments: [
					Factory.createBagAdjustmentSetRoleCount({
						role: RoleType.Outsider,
						count: null
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'xaan_night_1',
				label: 'Night 1',
				type: 'self',
				text: 'Night 1.'
			}),
			Factory.createPlayerModifier({
				id: 'xaan_night_2',
				label: 'Night 2',
				type: 'self',
				text: 'Night 2.'
			}),
			Factory.createPlayerModifier({
				id: 'xaan_night_3',
				label: 'Night 3',
				type: 'self',
				text: 'Night 3.'
			}),
			Factory.createPlayerModifier({
				id: 'xaan_x',
				label: 'X',
				type: 'self',
				text: 'On night X, every Townsfolk is poisoned until dusk.'
			})
		]
	})
];
