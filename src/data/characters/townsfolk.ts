import { AbilityStyle } from '../../enums/ability-style';
import { AlignmentType } from '../../enums/alignment-type';
import type { Character } from '../../models/character';
import { Factory } from '../../logic/factory';
import { RoleType } from '../../enums/role-type';
import { ScriptTrait } from '../../enums/script-trait';

export const Townsfolk: Character[] = [
	Factory.createCharacter({
		id: 'acrobat',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.ExtraNightDeath ],
		advice: [
			Factory.createScriptAdvice({
				id: 'acrobat_advice_1',
				condition: { type: 'fewer_than', traits: [ ScriptTrait.Drunkenness, ScriptTrait.Poisoning ], count: 2 },
				severity: 'warning',
				text: 'The Acrobat only does anything when players are drunk or poisoned, and there are few ways for that to happen.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'acrobat_other_1',
				text: 'Choose a player',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'acrobat_dead',
				label: 'Dead',
				type: 'self',
				text: 'The Acrobat\'s chosen player was drunk or poisoned, so the Acrobat died.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'alchemist',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Passive,
		wakesFirstNight: [
			Factory.createShowPlayerCharacter({
				id: 'alchemist_first_1',
				text: 'You have the ability of the',
				note: 'The Minion whose ability the Alchemist has'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'alchemist_setup',
				label: 'Is the Alchemist',
				type: 'self',
				setup: 'yes',
				chooseInBag: true,
				text: 'Choose a Minion that is not in play: the Alchemist has its ability.',
				effects: [
					Factory.createEffectHasTheAbilityOf({
						id: 'alchemist_ability',
						types: [ RoleType.Minion ],
						inPlay: false
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'alsaahir',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.PublicStatement,
		traits: [ ScriptTrait.WinCondition ],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'alsaahir_win_condition',
				label: 'Win condition',
				type: 'self',
				text: 'If the Alsaahir publicly guesses which players are Minions and which are Demons, good wins.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'alsaahir_win_condition_win',
						text: 'If the Alsaahir publicly guesses which players are Minions and which are Demons, good wins.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'amnesiac',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Day,
		traits: [ ScriptTrait.Information ],
		advice: [
			Factory.createScriptAdvice({
				id: 'amnesiac_advice_1',
				condition: { type: 'with', characterIDs: [ 'vortox' ] },
				severity: 'note',
				text: 'With the Vortox in play, whatever the Amnesiac learns from their ability must be false, so choose an ability that still works that way.'
			})
		],
		wakesFirstNight: [
			Factory.createShowPlayerStorytellerAction({
				id: 'amnesiac_first_1',
				action: 'If the Amnesiac\'s ability acts at night, wake them and resolve it.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'amnesiac_other_1',
				action: 'If the Amnesiac\'s ability acts at night, wake them and resolve it.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'amnesiac_unknown',
				label: '?',
				type: 'self',
				setup: 'yes',
				chooseInBag: true,
				text: 'Choose the Amnesiac\'s hidden ability.',
				effects: [
					Factory.createEffectHasSecret({
						id: 'amnesiac_unknown_secret',
						label: 'Secret ability'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'artist',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.OncePerGame,
		traits: [ ScriptTrait.Information ],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'artist_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Artist has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'atheist',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.WinCondition, ScriptTrait.Expert ],
		buffet: { banned: true },
		modifiers: [
			Factory.createBagModifier({
				id: 'atheist_mod',
				label: '',
				text: 'No evil characters',
				adjustments: [
					Factory.createBagAdjustmentSetRoleCount({
						role: RoleType.Minion,
						count: 0
					}),
					Factory.createBagAdjustmentSetRoleCount({
						role: RoleType.Demon,
						count: 0
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'atheist_win_condition',
				label: 'Win condition',
				type: 'self',
				text: 'If the Storyteller is executed, good wins, even if the Atheist is dead.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'atheist_win_condition_win',
						text: 'If the Storyteller is executed, good wins, even if the Atheist is dead.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'balloonist',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Information, ScriptTrait.OutsiderCount ],
		wakesFirstNight: [
			Factory.createShowPlayerPlayer({
				id: 'balloonist_first_1',
				text: 'This player'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerPlayer({
				id: 'balloonist_other_1',
				text: 'This player',
				note: 'A different character type from last night'
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'balloonist_mod',
				label: '',
				text: '+0 or +1 Outsider',
				adjustments: [
					Factory.createBagAdjustmentChangeRoleCount({
						role: RoleType.Outsider,
						options: [ 0, 1 ]
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'balloonist_seen_townsfolk',
				label: 'Seen Townsfolk',
				type: 'assigned',
				text: 'Shown to the Balloonist as a Townsfolk.'
			}),
			Factory.createPlayerModifier({
				id: 'balloonist_seen_outsider',
				label: 'Seen Outsider',
				type: 'assigned',
				text: 'Shown to the Balloonist as an Outsider.'
			}),
			Factory.createPlayerModifier({
				id: 'balloonist_seen_minion',
				label: 'Seen Minion',
				type: 'assigned',
				text: 'Shown to the Balloonist as a Minion.'
			}),
			Factory.createPlayerModifier({
				id: 'balloonist_seen_demon',
				label: 'Seen Demon',
				type: 'assigned',
				text: 'Shown to the Balloonist as a Demon.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'banshee',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Triggered,
		wakesAfterDeath: true,
		alerts: [
			Factory.createAlert({
				id: 'banshee_killed',
				events: [ 'demon_kill' ],
				subject: { type: 'self' },
				text: 'If the Demon kills the Banshee, everyone learns this. From then on, the Banshee may nominate twice a day and vote twice per nomination.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'banshee_other_1',
				action: 'If the Demon killed the Banshee tonight, announce it at dawn.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'banshee_has_ability',
				label: 'Has ability',
				type: 'self',
				text: 'If the Demon kills the Banshee, they may nominate twice a day and vote twice per nomination.',
				effects: [
					Factory.createEffectHasVoteModified({
						id: 'banshee_has_ability_vote',
						text: 'If killed by the Demon, may vote twice per nomination.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'bountyhunter',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Information, ScriptTrait.ExtraEvil ],
		buffet: { changesAlignment: true },
		wakesFirstNight: [
			Factory.createShowPlayerPlayer({
				id: 'bounty_hunter_first_1',
				fromReminders: [ 'bounty_hunter_known' ],
				text: 'This player is evil',
				note: 'An evil player'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerPlayer({
				id: 'bounty_hunter_other_1',
				text: 'This player is also evil',
				note: 'Another evil player; only if the known player died'
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'bounty_hunter_mod',
				label: '',
				text: '1 Townsfolk is evil'
			}),
			Factory.createPlayerModifier({
				id: 'bounty_hunter_known',
				label: 'Known',
				type: 'assigned',
				setup: 'yes',
				text: 'The evil player the Bounty Hunter knows.',
				restrictions: [ 'not_self', AlignmentType.Evil ]
			}),
			Factory.createPlayerModifier({
				id: 'bounty_hunter_evil_townsfolk',
				label: 'Evil Townsfolk',
				type: 'assigned',
				setup: 'yes',
				text: 'The Townsfolk who is evil: learns they are evil.',
				restrictions: [ RoleType.Townsfolk ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'bounty_hunter_evil_townsfolk_woken',
						nights: 'first',
						show: [
							Factory.createShowPlayerYouAre({
								id: 'bounty_hunter_evil_townsfolk_woken_youare',
								text: 'You are',
								includeAlignment: true
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'cannibal',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Passive,
		modifiers: [
			Factory.createPlayerModifier({
				id: 'cannibal_has_ability',
				label: 'Has ability',
				type: 'self',
				text: 'The Cannibal has the ability of the most recently executed player.',
				effects: [
					Factory.createEffectHasTheAbilityOf({
						id: 'cannibal_has_ability_ability',
						types: [ ],
						inPlay: true
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'cannibal_poisoned',
				label: 'Poisoned',
				type: 'self',
				text: 'The Cannibal ate an evil player: poisoned until a good player is executed.',
				effects: [
					Factory.createEffectIsPoisoned({
						id: 'cannibal_poisoned_poisoned'
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'cannibal_died_today',
				label: 'Died today',
				type: 'assigned',
				text: 'The most recently executed player.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'chambermaid',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'chambermaid_first_1',
				text: 'Choose two living players other than yourself',
				min: 2,
				max: 2,
				restrictions: [ 'not_self', 'alive' ]
			}),
			Factory.createShowPlayerNumber({
				id: 'chambermaid_first_2',
				text: 'How many of them woke tonight',
				note: 'How many of them woke tonight because of their ability',
				answer: { type: 'chosen_woke_tonight' }
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'chambermaid_other_1',
				text: 'Choose two living players other than yourself',
				min: 2,
				max: 2,
				restrictions: [ 'not_self', 'alive' ]
			}),
			Factory.createShowPlayerNumber({
				id: 'chambermaid_other_2',
				text: 'How many of them woke tonight',
				note: 'How many of them woke tonight because of their ability',
				answer: { type: 'chosen_woke_tonight' }
			})
		]
	}),
	Factory.createCharacter({
		id: 'chef',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerNumber({
				id: 'chef_first_1',
				text: 'Pairs of evil players sitting next to each other',
				note: 'Pairs of evil players sitting next to each other',
				answer: { type: 'evil_pairs' }
			})
		]
	}),
	Factory.createCharacter({
		id: 'choirboy',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.Information ],
		alerts: [
			Factory.createAlert({
				id: 'choirboy_king',
				events: [ 'demon_kill' ],
				subject: { type: 'character', characterID: 'king' },
				text: 'If the Demon kills the King, the Choirboy wakes tonight to learn which player is the Demon.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerPlayer({
				id: 'choirboy_other_1',
				text: 'The Demon is',
				note: 'The Demon; only if the Demon killed the King tonight'
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'choirboy_mod',
				label: '',
				text: '+the King',
				adjustments: [
					Factory.createBagAdjustmentAddCharacter({
						characterID: 'king',
						copies: [ 1 ]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'clockmaker',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerNumber({
				id: 'clockmaker_first_1',
				text: 'Steps from the Demon to its nearest Minion',
				note: 'Steps from the Demon to its nearest Minion',
				answer: { type: 'demon_to_minion' }
			})
		]
	}),
	Factory.createCharacter({
		id: 'courtier',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.OncePerGame,
		traits: [ ScriptTrait.Drunkenness, ScriptTrait.NoNightDeath ],
		wakesFirstNight: [
			Factory.createShowPlayerUseAbility({ id: 'courtier_first_use' }),
			Factory.createShowPlayerChooseCharacters({
				id: 'courtier_first_1',
				text: 'Choose a character',
				note: 'Once per game',
				min: 1,
				max: 1,
				outcome: { modifierID: 'courtier_drunk', action: 'place' }
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerUseAbility({ id: 'courtier_other_use' }),
			Factory.createShowPlayerChooseCharacters({
				id: 'courtier_other_1',
				text: 'Choose a character',
				note: 'Once per game',
				min: 1,
				max: 1,
				outcome: { modifierID: 'courtier_drunk', action: 'place' }
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'courtier_drunk',
				label: 'Drunk',
				type: 'assigned',
				text: 'Drunk for three nights and three days.',
				effects: [
					Factory.createEffectIsDrunk({
						id: 'courtier_drunk_drunk'
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'courtier_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Courtier has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'cultleader',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.ExtraEvil, ScriptTrait.WinCondition ],
		buffet: { changesAlignment: true },
		wakesFirstNight: [
			Factory.createShowPlayerAlignment({
				id: 'cult_leader_first_1',
				text: 'You are now',
				note: 'Their new alignment, matching a living neighbour'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerAlignment({
				id: 'cult_leader_other_1',
				text: 'You are now',
				note: 'Their new alignment, matching a living neighbour'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'cult_leader_win_condition',
				label: 'Win condition',
				type: 'self',
				text: 'If every good player joins the cult, the Cult Leader\'s team wins.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'cult_leader_win_condition_win',
						text: 'If every good player joins the cult, the Cult Leader\'s team wins.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'dreamer',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'dreamer_first_1',
				text: 'Choose a player other than yourself',
				note: 'Not a Traveller',
				min: 1,
				max: 1,
				restrictions: [ 'not_self' ]
			}),
			Factory.createShowPlayerCharacter({
				id: 'dreamer_first_2',
				text: 'They are one of these characters',
				note: 'One good and one evil character, one of which is theirs',
				answer: { type: 'chosen_character_with_other' }
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'dreamer_other_1',
				text: 'Choose a player other than yourself',
				note: 'Not a Traveller',
				min: 1,
				max: 1,
				restrictions: [ 'not_self' ]
			}),
			Factory.createShowPlayerCharacter({
				id: 'dreamer_other_2',
				text: 'They are one of these characters',
				note: 'One good and one evil character, one of which is theirs',
				answer: { type: 'chosen_character_with_other' }
			})
		]
	}),
	Factory.createCharacter({
		id: 'empath',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerNumber({
				id: 'empath_first_1',
				text: 'Your living neighbours who are evil',
				note: 'Evil living neighbours',
				answer: { type: 'evil_living_neighbours' }
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerNumber({
				id: 'empath_other_1',
				text: 'Your living neighbours who are evil',
				note: 'Evil living neighbours',
				answer: { type: 'evil_living_neighbours' }
			})
		]
	}),
	Factory.createCharacter({
		id: 'engineer',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.OncePerGame,
		traits: [ ScriptTrait.CharacterChange ],
		buffet: { banned: true },
		wakesFirstNight: [
			Factory.createShowPlayerUseAbility({ id: 'engineer_first_use' }),
			Factory.createShowPlayerChooseCharacters({
				id: 'engineer_first_1',
				text: 'Choose new Minion characters, or a new Demon character',
				note: 'Once per game: either the Minions or the Demon',
				min: 1,
				max: 3,
				types: [ RoleType.Minion, RoleType.Demon ]
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerUseAbility({ id: 'engineer_other_use' }),
			Factory.createShowPlayerChooseCharacters({
				id: 'engineer_other_1',
				text: 'Choose new Minion characters, or a new Demon character',
				note: 'Once per game: either the Minions or the Demon',
				min: 1,
				max: 3,
				types: [ RoleType.Minion, RoleType.Demon ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'engineer_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Engineer has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'exorcist',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.NoNightDeath ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'exorcist_other_1',
				text: 'Choose a player',
				outcome: { modifierID: 'exorcist_chosen', action: 'place' },
				note: 'Not the player chosen last night',
				min: 1,
				max: 1,
				restrictions: [ 'not_previous' ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'exorcist_chosen',
				label: 'Chosen',
				type: 'assigned',
				text: 'Chosen by the Exorcist tonight.',
				restrictions: [ 'not_self' ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'exorcist_chosen_woken',
						nights: 'other',
						repeats: true,
						show: [
							Factory.createShowPlayerPlayer({
								id: 'exorcist_chosen_woken_player',
								text: 'The Exorcist chose you. They are',
								note: 'The Exorcist; only if they are the Demon, and they do not wake to act tonight'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'farmer',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.CharacterChange ],
		wakesAfterDeath: true,
		alerts: [
			Factory.createAlert({
				id: 'farmer_dies',
				events: [ 'night_death' ],
				subject: { type: 'self' },
				text: 'If the Farmer dies at night, a living good player becomes a Farmer.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'farmer_other_1',
				action: 'If the Farmer died tonight, a living good player becomes the new Farmer: wake them and show them the Farmer token.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'fisherman',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.OncePerGame,
		traits: [ ScriptTrait.Information ],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'fisherman_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Fisherman has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'flowergirl',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Information ],
		wakesOtherNights: [
			Factory.createShowPlayerYesNo({
				id: 'flowergirl_other_1',
				text: 'Did a Demon vote today?',
				answer: { type: 'voted_today', role: RoleType.Demon },
				note: 'Yes if a Demon voted today'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'flowergirl_demon_voted',
				label: 'Demon voted',
				type: 'self',
				text: 'A Demon voted today.'
			}),
			Factory.createPlayerModifier({
				id: 'flowergirl_demon_not_voted',
				label: 'Demon not voted',
				type: 'self',
				text: 'No Demon voted today.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'fool',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.NoNightDeath, ScriptTrait.ExecutionSurvival ],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'fool_cannot_die',
				label: 'Cannot die',
				type: 'self',
				text: 'The first time the Fool dies, they don\'t.',
				effects: [
					Factory.createEffectIsProtected({
						id: 'fool_cannot_die_protected',
						fromExecution: true,
						fromMurder: true
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'fool_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Fool has survived their first death.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'fortuneteller',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'fortune_teller_first_1',
				text: 'Choose two players',
				min: 2,
				max: 2
			}),
			Factory.createShowPlayerYesNo({
				id: 'fortune_teller_first_2',
				text: 'Is one of them the Demon?',
				note: 'Yes if either is the Demon or the red herring',
				answer: { type: 'chosen_include', role: RoleType.Demon }
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'fortune_teller_other_1',
				text: 'Choose two players',
				min: 2,
				max: 2
			}),
			Factory.createShowPlayerYesNo({
				id: 'fortune_teller_other_2',
				text: 'Is one of them the Demon?',
				note: 'Yes if either is the Demon or the red herring',
				answer: { type: 'chosen_include', role: RoleType.Demon }
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'fortune_teller_setup',
				label: 'Red herring',
				type: 'assigned',
				setup: 'yes',
				text: 'Choose a good player: they register as a Demon to the Fortune Teller.',
				restrictions: [ AlignmentType.Good ],
				effects: [
					Factory.createEffectCanRegisterAs({
						id: 'fortune_teller_red_herring',
						registerAs: [ RoleType.Demon ],
						onlyToOwner: true
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'gambler',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.ExtraNightDeath ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'gambler_other_1',
				text: 'Choose a player',
				min: 1,
				max: 1
			}),
			Factory.createShowPlayerChooseCharacters({
				id: 'gambler_other_2',
				text: 'Guess their character',
				note: 'Their guess at that player\'s character',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'gambler_dead',
				label: 'Dead',
				type: 'self',
				text: 'The Gambler guessed wrong and died.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'general',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerAlignment({
				id: 'general_first_1',
				text: 'Winning, according to the Storyteller',
				note: 'Which alignment is winning, or neither'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerAlignment({
				id: 'general_other_1',
				text: 'Winning, according to the Storyteller',
				note: 'Which alignment is winning, or neither'
			})
		]
	}),
	Factory.createCharacter({
		id: 'gossip',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.PublicStatement,
		traits: [ ScriptTrait.ExtraNightDeath ],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'gossip_other_1',
				action: 'If the Gossip\'s public statement today was true, choose a player: they die.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'gossip_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Gossip.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'grandmother',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Information, ScriptTrait.ExtraNightDeath ],
		alerts: [
			Factory.createAlert({
				id: 'grandmother_grandchild',
				events: [ 'demon_kill' ],
				subject: { type: 'reminder', modifierID: 'grandmother_grandchild' },
				text: 'If the Demon kills the Grandmother\'s grandchild, the Grandmother dies too.'
			})
		],
		wakesFirstNight: [
			Factory.createShowPlayerPlayer({
				id: 'grandmother_first_1',
				fromReminders: [ 'grandmother_grandchild' ],
				text: 'Your grandchild is',
				note: 'The grandchild'
			}),
			Factory.createShowPlayerCharacter({
				id: 'grandmother_first_2',
				fromReminder: 'grandmother_grandchild',
				text: 'They are the',
				note: 'The grandchild\'s character'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerStorytellerAction({
				id: 'grandmother_other_1',
				action: 'If the Demon killed the grandchild tonight, the Grandmother dies too.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'grandmother_grandchild',
				label: 'Grandchild',
				type: 'assigned',
				setup: 'yes',
				text: 'The Grandmother\'s grandchild: if the Demon kills them, the Grandmother dies too.',
				restrictions: [ 'not_self', AlignmentType.Good ]
			})
		]
	}),
	Factory.createCharacter({
		id: 'highpriestess',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerPlayer({
				id: 'high_priestess_first_1',
				text: 'Talk to this player'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerPlayer({
				id: 'high_priestess_other_1',
				text: 'Talk to this player'
			})
		]
	}),
	Factory.createCharacter({
		id: 'huntsman',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.OncePerGame,
		traits: [ ScriptTrait.OutsiderCount, ScriptTrait.CharacterChange ],
		wakesFirstNight: [
			Factory.createShowPlayerUseAbility({ id: 'huntsman_first_use' }),
			Factory.createShowPlayerChoosePlayers({
				id: 'huntsman_first_1',
				text: 'Choose a living player',
				note: 'Once per game',
				min: 1,
				max: 1,
				restrictions: [ 'alive' ]
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerUseAbility({ id: 'huntsman_other_use' }),
			Factory.createShowPlayerChoosePlayers({
				id: 'huntsman_other_1',
				text: 'Choose a living player',
				note: 'Once per game',
				min: 1,
				max: 1,
				restrictions: [ 'alive' ]
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'huntsman_mod',
				label: '',
				text: '+the Damsel',
				adjustments: [
					Factory.createBagAdjustmentAddCharacter({
						characterID: 'damsel',
						copies: [ 1 ]
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'huntsman_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Huntsman has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'innkeeper',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Drunkenness, ScriptTrait.NoNightDeath ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'innkeeper_other_1',
				text: 'Choose two players',
				outcome: { modifierID: 'innkeeper_protected', action: 'place' },
				min: 2,
				max: 2
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'innkeeper_protected',
				label: 'Protected',
				type: 'assigned',
				expires: 'dawn',
				text: 'Cannot die tonight.',
				max: 2,
				effects: [
					Factory.createEffectIsProtected({
						id: 'innkeeper_protected_protected',
						fromExecution: false,
						fromMurder: true
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'innkeeper_drunk',
				label: 'Drunk',
				type: 'assigned',
				text: 'Drunk until dusk.',
				effects: [
					Factory.createEffectIsDrunk({
						id: 'innkeeper_drunk_drunk'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'investigator',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerCharacter({
				id: 'investigator_first_1',
				fromReminder: 'investigator_minion',
				text: 'One of these players is the',
				note: 'The Minion'
			}),
			Factory.createShowPlayerPlayer({
				id: 'investigator_first_2',
				fromReminders: [ 'investigator_minion', 'investigator_wrong' ],
				count: 2,
				text: 'These players',
				note: 'The two players'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'investigator_minion',
				label: 'Minion',
				type: 'assigned',
				setup: 'yes',
				text: 'The Minion shown to the Investigator.',
				restrictions: [ 'not_self', RoleType.Minion ]
			}),
			Factory.createPlayerModifier({
				id: 'investigator_wrong',
				label: 'Wrong',
				type: 'assigned',
				setup: 'yes',
				text: 'The other player shown to the Investigator.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'juggler',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.PublicStatement,
		traits: [ ScriptTrait.Information ],
		wakesOtherNights: [
			Factory.createShowPlayerNumber({
				id: 'juggler_other_1',
				text: 'Your correct guesses',
				note: 'Correct guesses; only after the Juggler\'s first day',
				answer: { type: 'reminder_count', modifierID: 'juggler_correct' }
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'juggler_correct',
				label: 'Correct',
				type: 'assigned',
				text: 'A correct Juggler guess.',
				max: 5,
				restrictions: [ 'not_self' ]
			})
		]
	}),
	Factory.createCharacter({
		id: 'king',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Information ],
		wakesOtherNights: [
			Factory.createShowPlayerCharacter({
				id: 'king_other_1',
				text: 'This character is alive',
				note: 'A living character; only if the dead equal or outnumber the living'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'king_demon',
				label: 'Knows',
				type: 'assigned',
				setup: 'yes',
				text: 'The Demon: knows who the King is.',
				restrictions: [ RoleType.Demon ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'king_demon_woken',
						nights: 'first',
						show: [
							Factory.createShowPlayerPlayer({
								id: 'king_demon_woken_player',
								fromOwner: true,
								text: 'The King is',
								note: 'The King'
							}),
							Factory.createShowPlayerCharacter({
								id: 'king_demon_woken_character',
								fromOwner: true,
								text: 'They are the',
								note: 'The King character'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'knight',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerPlayer({
				id: 'knight_first_1',
				fromReminders: [ 'knight_know' ],
				count: 2,
				text: 'These players are not the Demon',
				note: 'Not the Demon'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'knight_know',
				label: 'Know',
				type: 'assigned',
				setup: 'yes',
				text: 'A player the Knight knows is not the Demon.',
				max: 2,
				restrictions: [ 'not_self' ]
			})
		]
	}),
	Factory.createCharacter({
		id: 'librarian',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerCharacter({
				id: 'librarian_first_1',
				fromReminder: 'librarian_outsider',
				text: 'One of these players is the',
				note: 'The Outsider, or zero if there are no Outsiders'
			}),
			Factory.createShowPlayerPlayer({
				id: 'librarian_first_2',
				fromReminders: [ 'librarian_outsider', 'librarian_wrong' ],
				count: 2,
				text: 'These players',
				note: 'The two players'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'librarian_outsider',
				label: 'Outsider',
				type: 'assigned',
				setup: 'optional',
				text: 'The Outsider shown to the Librarian.',
				restrictions: [ 'not_self', RoleType.Outsider ]
			}),
			Factory.createPlayerModifier({
				id: 'librarian_wrong',
				label: 'Wrong',
				type: 'assigned',
				setup: 'optional',
				text: 'The other player shown to the Librarian.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'lycanthrope',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Misregistration, ScriptTrait.NoNightDeath ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'lycanthrope_other_1',
				outcome: { modifierID: 'lycanthrope_dead', action: 'kill' },
				text: 'Choose a living player',
				min: 1,
				max: 1,
				restrictions: [ 'alive' ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'lycanthrope_setup',
				label: 'Faux paw',
				type: 'assigned',
				setup: 'yes',
				text: 'Choose a good player: they register as evil.',
				restrictions: [ AlignmentType.Good ],
				effects: [
					Factory.createEffectCanRegisterAs({
						id: 'lycanthrope_faux_paw',
						registerAs: [ AlignmentType.Evil ],
						onlyToOwner: false
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'lycanthrope_dead',
				label: 'Dead',
				type: 'assigned',
				text: 'Killed by the Lycanthrope.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'magician',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Passive,
		buffet: { torExcluded: true },
		wakesFirstNight: [
			Factory.createShowPlayerStorytellerAction({
				id: 'magician_first_1',
				action: 'During Minion and Demon info, show the Magician as a Minion to the Demon and as a Demon to the Minions.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'mathematician',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Information ],
		advice: [
			Factory.createScriptAdvice({
				id: 'mathematician_advice_1',
				condition: { type: 'fewer_than', traits: [ ScriptTrait.Drunkenness, ScriptTrait.Poisoning, ScriptTrait.Misregistration, ScriptTrait.FalseInformation ], count: 3 },
				severity: 'note',
				text: 'With so little to make abilities go wrong, the Mathematician will nearly always learn a 0.'
			})
		],
		wakesFirstNight: [
			Factory.createShowPlayerNumber({
				id: 'mathematician_first_1',
				text: 'Abilities that worked abnormally since dawn',
				note: 'Abilities that worked abnormally since dawn',
				answer: { type: 'reminder_count', modifierID: 'mathematician_abnormal' }
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerNumber({
				id: 'mathematician_other_1',
				text: 'Abilities that worked abnormally since dawn',
				note: 'Abilities that worked abnormally since dawn',
				answer: { type: 'reminder_count', modifierID: 'mathematician_abnormal' }
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'mathematician_abnormal',
				label: 'Abnormal',
				type: 'assigned',
				text: 'This player\'s ability worked abnormally because of another character.',
				max: null,
				expires: 'dawn'
			})
		]
	}),
	Factory.createCharacter({
		id: 'mayor',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.NoNightDeath, ScriptTrait.WinCondition ],
		alerts: [
			Factory.createAlert({
				id: 'mayor_bounce',
				events: [ 'night_death' ],
				subject: { type: 'self' },
				text: 'If the Mayor dies at night, another player might die instead. You choose who, or let the Mayor die.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'mayor_win_condition',
				label: 'Win condition',
				type: 'self',
				text: 'If only three players are alive and there is no execution, the Mayor\'s team wins.',
				effects: [
					Factory.createEffectHasWinCondition({
						id: 'mayor_win_condition_win',
						text: 'If only three players are alive and there is no execution, the Mayor\'s team wins.'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'minstrel',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.Drunkenness ],
		alerts: [
			Factory.createAlert({
				id: 'minstrel_minion',
				events: [ 'execution' ],
				subject: { type: 'is', role: RoleType.Minion },
				text: 'A Minion is being executed: if they die, everyone else apart from Travellers is drunk until tomorrow\'s dusk.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'minstrel_everyone_drunk',
				label: 'Everyone drunk',
				type: 'self',
				text: 'A Minion died by execution: everyone else apart from Travellers is drunk until tomorrow\'s dusk.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'monk',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.NoNightDeath ],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'monk_other_1',
				text: 'Choose a player other than yourself',
				outcome: { modifierID: 'monk_protected', action: 'place' },
				min: 1,
				max: 1,
				restrictions: [ 'not_self' ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'monk_protected',
				label: 'Protected',
				type: 'assigned',
				expires: 'dawn',
				text: 'The Demon cannot kill this player tonight.',
				restrictions: [ 'not_self' ],
				effects: [
					Factory.createEffectIsProtected({
						id: 'monk_protected_protected',
						fromExecution: false,
						fromMurder: true
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'nightwatchman',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.OncePerGame,
		wakesFirstNight: [
			Factory.createShowPlayerUseAbility({ id: 'nightwatchman_first_use' }),
			Factory.createShowPlayerChoosePlayers({
				id: 'nightwatchman_first_1',
				text: 'Choose a player',
				outcome: { modifierID: 'nightwatchman_chosen', action: 'place' },
				note: 'Once per game',
				min: 1,
				max: 1
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerUseAbility({ id: 'nightwatchman_other_use' }),
			Factory.createShowPlayerChoosePlayers({
				id: 'nightwatchman_other_1',
				text: 'Choose a player',
				outcome: { modifierID: 'nightwatchman_chosen', action: 'place' },
				note: 'Once per game',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'nightwatchman_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Nightwatchman has used their ability.'
			}),
			Factory.createPlayerModifier({
				id: 'nightwatchman_chosen',
				label: 'Chosen',
				type: 'assigned',
				text: 'Chosen by the Nightwatchman: learns who the Nightwatchman is.',
				restrictions: [ 'not_self' ],
				effects: [
					Factory.createEffectIsWoken({
						id: 'nightwatchman_chosen_woken',
						nights: 'all',
						show: [
							Factory.createShowPlayerPlayer({
								id: 'nightwatchman_chosen_woken_player',
								text: 'This player chose you',
								note: 'The Nightwatchman'
							}),
							Factory.createShowPlayerCharacter({
								id: 'nightwatchman_chosen_woken_character',
								text: 'They are the',
								note: 'The Nightwatchman character'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'noble',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerPlayer({
				id: 'noble_first_1',
				fromReminders: [ 'noble_seen' ],
				count: 3,
				text: 'One of these players is evil'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'noble_seen',
				label: 'Seen',
				type: 'assigned',
				setup: 'yes',
				text: 'One of the three players shown to the Noble.',
				max: 3,
				restrictions: [ 'not_self' ]
			})
		]
	}),
	Factory.createCharacter({
		id: 'oracle',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Information ],
		wakesOtherNights: [
			Factory.createShowPlayerNumber({
				id: 'oracle_other_1',
				text: 'Dead players who are evil',
				note: 'Dead players who are evil',
				answer: { type: 'dead_evil' }
			})
		]
	}),
	Factory.createCharacter({
		id: 'pacifist',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.ExecutionSurvival ],
		alerts: [
			Factory.createAlert({
				id: 'pacifist_good',
				events: [ 'execution' ],
				subject: { type: 'is', role: AlignmentType.Good },
				text: 'A good player is being executed, so they might survive. You decide.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'philosopher',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.OncePerGame,
		traits: [ ScriptTrait.Drunkenness ],
		wakesFirstNight: [
			Factory.createShowPlayerUseAbility({ id: 'philosopher_first_use' }),
			Factory.createShowPlayerChooseCharacters({
				id: 'philosopher_first_1',
				text: 'Choose a good character',
				note: 'Once per game',
				min: 1,
				max: 1,
				types: [ AlignmentType.Good ],
				outcome: { modifierID: 'philosopher_drunk', action: 'place' }
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerUseAbility({ id: 'philosopher_other_use' }),
			Factory.createShowPlayerChooseCharacters({
				id: 'philosopher_other_1',
				text: 'Choose a good character',
				note: 'Once per game',
				min: 1,
				max: 1,
				types: [ AlignmentType.Good ],
				outcome: { modifierID: 'philosopher_drunk', action: 'place' }
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'philosopher_is_the_philosopher',
				label: 'Is the Philosopher',
				type: 'self',
				text: 'The Philosopher has the ability of the good character they chose.',
				effects: [
					Factory.createEffectHasTheAbilityOf({
						id: 'philosopher_is_the_philosopher_ability',
						types: [ AlignmentType.Good ],
						inPlay: null
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'philosopher_drunk',
				label: 'Drunk',
				type: 'assigned',
				text: 'The in-play character the Philosopher chose: drunk.',
				restrictions: [ 'not_self' ],
				effects: [
					Factory.createEffectIsDrunk({
						id: 'philosopher_drunk_drunk'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'pixie',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Information, ScriptTrait.Madness ],
		wakesFirstNight: [
			Factory.createShowPlayerCharacter({
				id: 'pixie_first_1',
				text: 'This Townsfolk is in play',
				note: 'An in-play Townsfolk'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'pixie_mad',
				label: 'Mad',
				type: 'assigned',
				text: 'The in-play Townsfolk shown to the Pixie.',
				restrictions: [ 'not_self', RoleType.Townsfolk ]
			}),
			Factory.createPlayerModifier({
				id: 'pixie_has_ability',
				label: 'Has ability',
				type: 'self',
				text: 'The Pixie has gained the ability of the Townsfolk they were “mad” as.',
				effects: [
					Factory.createEffectHasTheAbilityOf({
						id: 'pixie_has_ability_ability',
						types: [ RoleType.Townsfolk ],
						inPlay: true
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'poppygrower',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Passive,
		buffet: { torExcluded: true },
		wakesFirstNight: [
			Factory.createShowPlayerStorytellerAction({
				id: 'poppy_grower_first_1',
				action: 'While the Poppy Grower has their ability, there is no Minion or Demon info. When they die, evil learns each other the next night.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'preacher',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'preacher_first_1',
				outcome: { modifierID: 'preacher_at_a_sermon', action: 'place' },
				text: 'Choose a player',
				min: 1,
				max: 1
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'preacher_other_1',
				outcome: { modifierID: 'preacher_at_a_sermon', action: 'place' },
				text: 'Choose a player',
				min: 1,
				max: 1
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'preacher_at_a_sermon',
				label: 'At a sermon',
				type: 'assigned',
				text: 'Chosen by the Preacher: if a Minion, they have no ability.',
				max: null,
				effects: [
					Factory.createEffectIsWoken({
						id: 'preacher_at_a_sermon_woken',
						nights: 'all',
						show: [
							Factory.createShowPlayerPrompt({
								id: 'preacher_at_a_sermon_woken_prompt',
								note: 'Only if they are a Minion',
								text: 'You are at a sermon: you have no ability.'
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'princess',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Day,
		traits: [ ScriptTrait.NoNightDeath ],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'princess_safe',
				label: 'Safe',
				type: 'self',
				text: 'The Princess nominated and executed a player on their first day: the Demon does not kill tonight.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'professor',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.OncePerGame,
		traits: [ ScriptTrait.Resurrection ],
		wakesOtherNights: [
			Factory.createShowPlayerUseAbility({ id: 'professor_other_use' }),
			Factory.createShowPlayerChoosePlayers({
				id: 'professor_other_1',
				outcome: { modifierID: 'professor_alive', action: 'revive' },
				text: 'Choose a dead player',
				note: 'Once per game',
				min: 1,
				max: 1,
				restrictions: [ 'dead' ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'professor_alive',
				label: 'Alive',
				type: 'assigned',
				text: 'Brought back to life by the Professor.'
			}),
			Factory.createPlayerModifier({
				id: 'professor_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Professor has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'ravenkeeper',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.Information ],
		wakesAfterDeath: true,
		alerts: [
			Factory.createAlert({
				id: 'ravenkeeper_dies',
				events: [ 'night_death' ],
				subject: { type: 'self' },
				text: 'If the Ravenkeeper dies at night, wake them tonight to choose a player: they learn its character.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'ravenkeeper_other_1',
				text: 'You died tonight. Choose a player',
				note: 'Only if the Ravenkeeper died tonight',
				min: 1,
				max: 1
			}),
			Factory.createShowPlayerCharacter({
				id: 'ravenkeeper_other_2',
				text: 'They are the',
				note: 'That player\'s character',
				answer: { type: 'chosen_character' }
			})
		]
	}),
	Factory.createCharacter({
		id: 'sage',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Triggered,
		traits: [ ScriptTrait.Information ],
		wakesAfterDeath: true,
		alerts: [
			Factory.createAlert({
				id: 'sage_killed',
				events: [ 'demon_kill' ],
				subject: { type: 'self' },
				text: 'If the Demon kills the Sage, wake them tonight: they learn that the Demon is one of two players.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerPlayer({
				id: 'sage_other_1',
				text: 'The Demon is one of these players',
				note: 'Two players, one of whom is the Demon; only if the Demon killed the Sage',
				count: 2
			})
		]
	}),
	Factory.createCharacter({
		id: 'sailor',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Drunkenness, ScriptTrait.NoNightDeath, ScriptTrait.ExecutionSurvival ],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'sailor_first_1',
				outcome: { modifierID: 'sailor_drunk', action: 'place', orSelf: true },
				text: 'Choose a living player',
				min: 1,
				max: 1,
				restrictions: [ 'alive' ]
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'sailor_other_1',
				outcome: { modifierID: 'sailor_drunk', action: 'place', orSelf: true },
				text: 'Choose a living player',
				min: 1,
				max: 1,
				restrictions: [ 'alive' ]
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'sailor_drunk',
				label: 'Drunk',
				type: 'assigned',
				expires: 'dusk',
				text: 'Drunk until dusk: either the Sailor or the player they chose.',
				max: 1,
				effects: [
					Factory.createEffectIsDrunk({
						id: 'sailor_drunk_drunk'
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'sailor_cannot_die',
				label: 'Cannot die',
				type: 'self',
				text: 'The Sailor cannot die.',
				effects: [
					Factory.createEffectIsProtected({
						id: 'sailor_cannot_die_protected',
						fromExecution: true,
						fromMurder: true
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'savant',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Day,
		traits: [ ScriptTrait.Information ]
	}),
	Factory.createCharacter({
		id: 'seamstress',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.OncePerGame,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerUseAbility({ id: 'seamstress_first_use' }),
			Factory.createShowPlayerChoosePlayers({
				id: 'seamstress_first_1',
				text: 'Choose two players other than yourself',
				note: 'Once per game',
				min: 2,
				max: 2,
				restrictions: [ 'not_self' ]
			}),
			Factory.createShowPlayerYesNo({
				id: 'seamstress_first_2',
				text: 'Are they the same alignment?',
				note: 'Yes if they are the same alignment',
				answer: { type: 'chosen_same_alignment' }
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerUseAbility({ id: 'seamstress_other_use' }),
			Factory.createShowPlayerChoosePlayers({
				id: 'seamstress_other_1',
				text: 'Choose two players other than yourself',
				note: 'Once per game',
				min: 2,
				max: 2,
				restrictions: [ 'not_self' ]
			}),
			Factory.createShowPlayerYesNo({
				id: 'seamstress_other_2',
				text: 'Are they the same alignment?',
				note: 'Yes if they are the same alignment',
				answer: { type: 'chosen_same_alignment' }
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'seamstress_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Seamstress has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'shugenja',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerPrompt({
				id: 'shugenja_first_1',
				note: 'The direction of the nearest evil player',
				text: 'Your nearest evil player is this way',
				answer: { type: 'nearest_evil_direction' }
			})
		]
	}),
	Factory.createCharacter({
		id: 'slayer',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.OncePerGame,
		modifiers: [
			Factory.createPlayerModifier({
				id: 'slayer_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Slayer has used their ability.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'snakecharmer',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.CharacterChange ],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'snake_charmer_first_1',
				text: 'Choose a living player',
				min: 1,
				max: 1,
				restrictions: [ 'alive' ],
				change: { type: 'swap_with_demon', modifierID: 'snake_charmer_poisoned' }
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'snake_charmer_other_1',
				text: 'Choose a living player',
				min: 1,
				max: 1,
				restrictions: [ 'alive' ],
				change: { type: 'swap_with_demon', modifierID: 'snake_charmer_poisoned' }
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'snake_charmer_poisoned',
				label: 'Poisoned',
				type: 'assigned',
				text: 'The old Demon, now the Snake Charmer, is poisoned.',
				effects: [
					Factory.createEffectIsPoisoned({
						id: 'snake_charmer_poisoned_poisoned'
					}),
					Factory.createEffectIsWoken({
						id: 'snake_charmer_poisoned_woken',
						nights: 'all',
						show: [
							Factory.createShowPlayerYouAre({
								id: 'snake_charmer_poisoned_woken_youare',
								text: 'You are now',
								note: 'The old Demon is now the Snake Charmer, and good',
								includeAlignment: true
							})
						]
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'soldier',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.NoNightDeath ],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'soldier_protected',
				label: 'Protected',
				type: 'self',
				text: 'The Demon cannot kill the Soldier.',
				effects: [
					Factory.createEffectIsProtected({
						id: 'soldier_protected_protected',
						fromExecution: false,
						fromMurder: true
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'steward',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerPlayer({
				id: 'steward_first_1',
				fromReminders: [ 'steward_know' ],
				text: 'This player is good',
				note: 'A good player'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'steward_know',
				label: 'Know',
				type: 'assigned',
				setup: 'yes',
				text: 'The good player the Steward knows.',
				restrictions: [ 'not_self', AlignmentType.Good ]
			})
		]
	}),
	Factory.createCharacter({
		id: 'tealady',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Passive,
		traits: [ ScriptTrait.NoNightDeath, ScriptTrait.ExecutionSurvival ],
		alerts: [
			Factory.createAlert({
				id: 'tealady_neighbours',
				events: [ 'night_death', 'day_death', 'execution' ],
				subject: { type: 'neighbours' },
				condition: 'good_neighbours',
				text: 'Both of the Tea Lady\'s living neighbours are good, so they cannot die.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'tea_lady_cannot_die',
				label: 'Cannot die',
				type: 'assigned',
				text: 'While both of the Tea Lady\'s living neighbours are good, they cannot die.',
				max: 2,
				restrictions: [ 'not_self', AlignmentType.Good ],
				effects: [
					Factory.createEffectIsProtected({
						id: 'tea_lady_cannot_die_protected',
						fromExecution: true,
						fromMurder: true
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'towncrier',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Information ],
		wakesOtherNights: [
			Factory.createShowPlayerYesNo({
				id: 'town_crier_other_1',
				text: 'Did a Minion nominate today?',
				answer: { type: 'nominated_today', role: RoleType.Minion },
				note: 'Yes if a Minion nominated today'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'town_crier_minion_nominated',
				label: 'Minion nominated',
				type: 'self',
				text: 'A Minion nominated today.'
			}),
			Factory.createPlayerModifier({
				id: 'town_crier_minion_not_nominated',
				label: 'Minion not nominated',
				type: 'self',
				text: 'No Minion nominated today.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'undertaker',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNightStar,
		traits: [ ScriptTrait.Information ],
		advice: [
			Factory.createScriptAdvice({
				id: 'undertaker_advice_1',
				condition: { type: 'at_least', traits: [ ScriptTrait.ExecutionSurvival ], count: 3 },
				severity: 'note',
				text: 'With so many ways to survive an execution, the Undertaker will often have nobody to learn about.'
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerCharacter({
				id: 'undertaker_other_1',
				text: 'The player executed today was the',
				note: 'The character executed today; skip if nobody was executed',
				answer: { type: 'executed_character' }
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'undertaker_executed',
				label: 'Executed',
				type: 'assigned',
				text: 'The player executed today.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'villageidiot',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.EachNight,
		traits: [ ScriptTrait.Information, ScriptTrait.Drunkenness ],
		wakesFirstNight: [
			Factory.createShowPlayerChoosePlayers({
				id: 'village_idiot_first_1',
				text: 'Choose a player',
				min: 1,
				max: 1
			}),
			Factory.createShowPlayerAlignment({
				id: 'village_idiot_first_2',
				text: 'They are',
				note: 'That player\'s alignment',
				answer: { type: 'chosen_alignment' }
			})
		],
		wakesOtherNights: [
			Factory.createShowPlayerChoosePlayers({
				id: 'village_idiot_other_1',
				text: 'Choose a player',
				min: 1,
				max: 1
			}),
			Factory.createShowPlayerAlignment({
				id: 'village_idiot_other_2',
				text: 'They are',
				note: 'That player\'s alignment',
				answer: { type: 'chosen_alignment' }
			})
		],
		modifiers: [
			Factory.createBagModifier({
				id: 'village_idiot_mod',
				label: '',
				text: 'Up to 2 extra Village Idiots, one of them drunk',
				adjustments: [
					Factory.createBagAdjustmentAddCharacter({
						characterID: 'villageidiot',
						copies: [ 1, 2, 3 ]
					})
				]
			}),
			Factory.createPlayerModifier({
				id: 'village_idiot_drunk',
				label: 'Drunk',
				type: 'assigned',
				setup: 'optional',
				text: 'If there are extra Village Idiots, one of them is drunk.',
				restrictions: [ RoleType.Townsfolk ],
				effects: [
					Factory.createEffectIsDrunk({
						id: 'village_idiot_drunk_drunk'
					})
				]
			})
		]
	}),
	Factory.createCharacter({
		id: 'virgin',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.Triggered,
		alerts: [
			Factory.createAlert({
				id: 'virgin_nominated',
				events: [ 'nominated' ],
				subject: { type: 'self' },
				text: 'The first time the Virgin is nominated, if the nominator is a Townsfolk, the nominator is executed immediately.'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'virgin_no_ability',
				label: 'No ability',
				type: 'self',
				text: 'The Virgin has been nominated.'
			})
		]
	}),
	Factory.createCharacter({
		id: 'washerwoman',
		role: RoleType.Townsfolk,
		abilityStyle: AbilityStyle.FirstNight,
		traits: [ ScriptTrait.Information ],
		wakesFirstNight: [
			Factory.createShowPlayerCharacter({
				id: 'washerwoman_first_1',
				fromReminder: 'washerwoman_townsfolk',
				text: 'One of these players is the',
				note: 'The Townsfolk'
			}),
			Factory.createShowPlayerPlayer({
				id: 'washerwoman_first_2',
				fromReminders: [ 'washerwoman_townsfolk', 'washerwoman_wrong' ],
				count: 2,
				text: 'These players',
				note: 'The two players'
			})
		],
		modifiers: [
			Factory.createPlayerModifier({
				id: 'washerwoman_townsfolk',
				label: 'Townsfolk',
				type: 'assigned',
				setup: 'yes',
				text: 'The Townsfolk shown to the Washerwoman.',
				restrictions: [ 'not_self', RoleType.Townsfolk ]
			}),
			Factory.createPlayerModifier({
				id: 'washerwoman_wrong',
				label: 'Wrong',
				type: 'assigned',
				setup: 'yes',
				text: 'The other player shown to the Washerwoman.'
			})
		]
	})
];
