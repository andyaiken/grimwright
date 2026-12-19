import { AbilityStyle } from '../../enums/ability-style';
import { AlignmentType } from '../../enums/alignment-type';
import type { Character } from '../../models/character';
import { Factory } from '../../logic/factory';
import { RoleType } from '../../enums/role-type';
import { ScriptTrait } from '../../enums/script-trait';

export const Outsiders: Character[] = [
	Factory.createCharacter({
		id: 'barber',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.CharacterChange ],
		wakesAfterDeath: true,
		alerts: [
			Factory.createAlert({
				id: 'barber_dies',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'self' },
				text: 'If the Barber dies, tonight the Demon may choose two players (not another Demon) to swap characters.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'barber_other_1',
				action: 'If the Barber died today or tonight, wake the Demon: they may choose two players (not another Demon) to swap characters.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'barber_haircuts_tonight',
				label: 'Haircuts tonight',
				type: 'self',
				text: 'The Barber died: the Demon may swap two players\' characters tonight.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'butler',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.EachNight,
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'butler_first_1',
				text: 'Choose a player other than yourself',
				outcome: { modifierID: 'butler_master', action: 'place' },
				min: 1,
				max: 1,
				restrictions: [ 'not_self' ]
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'butler_other_1',
				text: 'Choose a player other than yourself',
				outcome: { modifierID: 'butler_master', action: 'place' },
				min: 1,
				max: 1,
				restrictions: [ 'not_self' ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'butler_master',
				label: 'Master',
				type: 'assigned',
				text: 'The Butler\'s master.',
				restrictions: [ 'not_self' ]
			}),
			Factory.createPlayerModifier({
				id: 'butler_vote_restricted',
				label: 'Vote restricted',
				type: 'self',
				text: 'The Butler may only vote if their master is voting too.',
				effects: [
					Factory.createEffectHasVoteModified({
						id: 'butler_vote_restricted_vote',
						text: 'May only vote if their master is voting too.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'damsel',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.WinCondition ],
		advice: [
			Factory.createScriptAdvice({
				id: 'damsel_advice_1',
				condition: { type: 'without', characterIDs: [ 'huntsman' ] },
				severity: 'note',
				text: 'Without the Huntsman, the Damsel can only lose the game for good.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'damsel_guess_used',
				label: 'Guess used',
				type: 'self',
				text: 'A Minion has guessed the Damsel.'
			}),
			Factory.createPlayerModifier({
				id: 'damsel_win_condition',
				label: 'Win condition',
				type: 'self',
				text: 'If a Minion publicly guesses the Damsel, their team loses.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'damsel_win_condition_win',
						text: 'If a Minion publicly guesses the Damsel, their team loses.'
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'damsel_minion',
				label: 'Knows',
				type: 'assigned',
				setup: 'yes',
				text: 'A Minion: knows that a Damsel is in play.',
				max: null,
				restrictions: [ RoleType.Minion ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'damsel_minion_woken',
						nights: 'first',
						show: [
							Factory.createShowPlayerCharacter({
								id: 'damsel_minion_woken_character',
								fromOwner: true,
								text: 'This character is in play',
								note: 'The Damsel'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'drunk',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.Drunkenness ],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'drunk_setup',
				label: 'Is the Drunk',
				type: 'self',
				setup: 'yes',
				chooseInBag: true,
				text: 'Choose a Townsfolk that is not in play: the Drunk believes they are this character.',
				effects: [
					Factory.createEffectBelievesTheyAre({
						id: 'drunk_believes',
						types: [ RoleType.Townsfolk ],
						inPlay: false
					}),
					Factory.createEffectIsDrunk({
						id: 'drunk_is_drunk'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'golem',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.OncePerGame,
		alerts: [
			Factory.createAlert({
				id: 'golem_nominates',
				events: [ 'nominates' ],
				subject: { type: 'self' },
				text: 'The Golem may only nominate once per game. If the nominee is not the Demon, the nominee dies.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'golem_may_not_nominate',
				label: 'May not nominate',
				type: 'self',
				text: 'The Golem has nominated.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'goon',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Drunkenness, ScriptTrait.NoNightDeath, ScriptTrait.ExtraEvil ],
		buffet: { changesAlignment: true },
		modifiers: [
			Factory.createPlayerModifier({
				id: 'goon_drunk',
				label: 'Drunk',
				type: 'assigned',
				text: 'The first player to choose the Goon tonight: drunk until dusk.',
				restrictions: [ 'not_self' ],
				effects: [
					Factory.createEffectIsDrunk({
						id: 'goon_drunk_drunk'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'hatter',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.CharacterChange ],
		wakesAfterDeath: true,
		alerts: [
			Factory.createAlert({
				id: 'hatter_dies',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'self' },
				text: 'If the Hatter dies, tonight the Minion and Demon players may choose new Minion and Demon characters to be.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'hatter_other_1',
				action: 'If the Hatter died today or tonight, wake the Minions and Demon: each may choose a new Minion or Demon character.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'hatter_tea_party_tonight',
				label: 'Tea party tonight',
				type: 'self',
				text: 'The Hatter died: the Minions and Demon may choose new characters tonight.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'heretic',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.WinCondition, ScriptTrait.Expert ],
		buffet: { torExcluded: true },
		modifiers: [
			Factory.createPlayerModifier({
				id: 'heretic_win_condition',
				label: 'Win condition',
				type: 'self',
				text: 'Whoever wins, loses, and whoever loses, wins, even if the Heretic is dead.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'heretic_win_condition_win',
						text: 'Whoever wins, loses, and whoever loses, wins, even if the Heretic is dead.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'hermit',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.OutsiderCount ],
		modifiers: [
			Factory.createBagModifier({
				id: 'hermit_mod',
				label: '',
				text: '-0 or -1 Outsider',
				adjustments: [
					Factory.createBagAdjustmentChangeRoleCount({
						role: RoleType.Outsider,
						options: [ -1, 0 ]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'klutz',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.WinCondition ],
		alerts: [
			Factory.createAlert({
				id: 'klutz_dies',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'self' },
				text: 'When the Klutz learns they died, they publicly choose a living player: if that player is evil, good loses.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'klutz_win_condition',
				label: 'Win condition',
				type: 'self',
				text: 'When the Klutz learns they died, they choose a living player: if evil, their team loses.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'klutz_win_condition_win',
						text: 'When the Klutz learns they died, they choose a living player: if evil, their team loses.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'lunatic',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Passive,
		// No wakes of their own: they wake as the Demon they believe they are, and get Demon info as if they were it
		modifiers: [
			Factory.createPlayerModifier({
				id: 'lunatic_setup',
				label: 'Is the Lunatic',
				type: 'self',
				setup: 'yes',
				chooseInBag: true,
				text: 'Choose a Demon: the Lunatic believes they are this character.',
				effects: [
					Factory.createEffectBelievesTheyAre({
						id: 'lunatic_believes',
						types: [ RoleType.Demon ],
						inPlay: null
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'lunatic_chosen',
				label: 'Chosen',
				type: 'assigned',
				expires: 'dawn',
				text: 'Chosen by the Lunatic tonight.',
				max: 3
			}),
			Factory.createPlayerModifier({
				id: 'lunatic_demon',
				label: 'Demon',
				type: 'assigned',
				setup: 'yes',
				text: 'The real Demon: learns who the Lunatic is, and whom they choose at night.',
				restrictions: [ RoleType.Demon ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'lunatic_demon_woken',
						nights: 'first',
						show: [
							Factory.createShowPlayerPlayer({
								id: 'lunatic_demon_woken_player_1',
								fromReminders: [ 'lunatic_setup' ],
								text: 'This player is the Lunatic',
								note: 'The Lunatic'
							})
						]
					}),
					Factory.createEffectIsWoken({
						id: 'lunatic_demon_woken_chosen',
						nights: 'other',
						repeats: true,
						show: [
							Factory.createShowPlayerPlayer({
								id: 'lunatic_demon_woken_player_2',
								fromReminders: [ 'lunatic_chosen' ],
								count: 3,
								text: 'The Lunatic chose',
								note: 'The players the Lunatic chose tonight'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'moonchild',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.ExtraNightDeath ],
		alerts: [
			Factory.createAlert({
				id: 'moonchild_dies',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'self' },
				text: 'When the Moonchild learns they died, they publicly choose a living player: if that player is good, they die tonight.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'moonchild_other_1',
				action: 'If the Moonchild chose a good player today, that player dies.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'moonchild_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Moonchild.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'mutant',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.Madness ]
	}),
	Factory.createCharacter({
		id: 'ogre',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.ExtraEvil ],
		buffet: { changesAlignment: true },
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'ogre_first_1',
				text: 'Choose a player other than yourself',
				outcome: { modifierID: 'ogre_friend', action: 'place' },
				min: 1,
				max: 1,
				restrictions: [ 'not_self' ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'ogre_friend',
				label: 'Friend',
				type: 'assigned',
				text: 'The player the Ogre chose: the Ogre has their alignment.',
				restrictions: [ 'not_self' ]
			})
		]
	}),
	Factory.createCharacter({
		id: 'plaguedoctor',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Triggered,
		alerts: [
			Factory.createAlert({
				id: 'plaguedoctor_dies',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'self' },
				text: 'If the Plague Doctor dies, you gain a Minion ability.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'plague_doctor_storyteller_ability',
				label: 'Storyteller ability',
				type: 'self',
				text: 'The Plague Doctor died: the Storyteller has a Minion ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'politician',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.WinCondition ],
		buffet: { changesAlignment: true },
		modifiers: [
			Factory.createPlayerModifier({
				id: 'politician_win_condition',
				label: 'Win condition',
				type: 'self',
				text: 'If the Politician was most responsible for their team losing, they change alignment and win, even if dead.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'politician_win_condition_win',
						text: 'If the Politician was most responsible for their team losing, they change alignment and win, even if dead.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'puzzlemaster',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.OncePerGame,
		traits: [ ScriptTrait.Drunkenness ],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'puzzlemaster_setup',
				label: 'Drunk',
				type: 'assigned',
				setup: 'yes',
				text: 'Choose a player: they are drunk, even if the Puzzlemaster dies.',
				restrictions: [ 'not_self' ],
				effects: [
					Factory.createEffectIsDrunk({
						id: 'puzzlemaster_drunk'
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'puzzlemaster_guess_used',
				label: 'Guess used',
				type: 'self',
				text: 'The Puzzlemaster has guessed.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'recluse',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.Misregistration ],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'recluse_misregisters',
				label: 'Misregisters',
				type: 'self',
				text: 'The Recluse can register as evil and as a Minion or Demon, alive or dead.',
				effects: [
					Factory.createEffectCanRegisterAs({
						id: 'recluse_misregisters_registers',
						registerAs: [ AlignmentType.Evil, RoleType.Minion, RoleType.Demon ],
						onlyToOwner: false
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'saint',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.WinCondition ],
		alerts: [
			Factory.createAlert({
				id: 'saint_executed',
				events: [ 'execution' ],
				subject: { type: 'self' },
				text: 'If the Saint is executed, good loses.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'saint_win_condition',
				label: 'Win condition',
				type: 'self',
				text: 'If the Saint is executed, their team loses.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'saint_win_condition_win',
						text: 'If the Saint is executed, their team loses.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'snitch',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Passive,
		wakesFirstNight: [
			// Shown to each Minion, not the Snitch
			Factory.createShowPlayerBluffsAre({
				id: 'snitch_first_1',
				text: 'These characters are not in play',
				note: 'Three bluffs for this Minion'
			})
		]
	}),
	Factory.createCharacter({
		id: 'sweetheart',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.Drunkenness ],
		wakesAfterDeath: true,
		alerts: [
			Factory.createAlert({
				id: 'sweetheart_dies',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'self' },
				text: 'When the Sweetheart dies, one player is drunk from then on.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'sweetheart_other_1',
				action: 'If the Sweetheart died today or tonight, choose a player: they are drunk from now on.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'sweetheart_drunk',
				label: 'Drunk',
				type: 'assigned',
				text: 'Drunk because the Sweetheart died.',
				effects: [
					Factory.createEffectIsDrunk({
						id: 'sweetheart_drunk_drunk'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'tinker',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.ExtraNightDeath ],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'tinker_other_1',
				action: 'The Tinker might die.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'tinker_dead',
				label: 'Dead',
				type: 'self',
				text: 'The Tinker died.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'zealot',
		role: RoleType.Outsider,
		abilityStyle: AbilityStyle.Passive,
		buffet: { torExcluded: true },
		modifiers: [
			Factory.createPlayerModifier({
				id: 'zealot_must_vote',
				label: 'Must vote',
				type: 'self',
				text: 'If five or more players are alive, the Zealot must vote on every nomination.',
				effects: [
					Factory.createEffectHasVoteModified({
						id: 'zealot_must_vote_vote',
						text: 'If five or more players are alive, must vote on every nomination.'
					})
				]
			})
		]
	})
];
