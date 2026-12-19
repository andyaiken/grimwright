// The Help page's content: every feature, grouped by what you're doing.
// Screenshots live in public/help/<screenshot>.jpg and are made by `npm run screenshots`;
// a topic whose screenshot is missing still reads fine without it.

export interface HelpTopic {
	id: string;
	title: string;
	// What it is and why it's there
	summary: string;
	// How to use it
	steps?: string[];
	// Things that are easy to miss
	tips?: string[];
	screenshot?: string;
}

export interface HelpSection {
	id: string;
	title: string;
	intro: string;
	topics: HelpTopic[];
}

export const HelpContent: HelpSection[] = [
	{
		id: 'start',
		title: 'Getting started',
		intro: 'Grimwright helps you run an in-person game of Blood on the Clocktower from an iPad, and lets you build homebrew scripts and characters.',
		topics: [
			{
				id: 'home',
				title: 'Home',
				summary: 'Home opens on your saved game, so carrying on is one tap. The thumbnail shows only names, so a glance at the screen gives nothing away.',
				steps: [
					'Tap the game card to resume.',
					'Tap Start A New Game to set one up.',
					'After a game ends, Play Again With These Players sets up a new game with the same names, so you only choose the script.',
					'Scripts & Characters opens the script and character libraries, where you can also build homebrew ones.',
					'Settings changes the appearance, which side the game panel is on, and a few preferences.'
				],
				screenshot: 'home'
			},
			{
				id: 'settings',
				title: 'Settings',
				summary: 'Settings are kept on this iPad. Open them from Home, or from the ⋯ menu during a game.',
				steps: [
					'Appearance: Auto follows the iPad\'s light or dark mode; Light and Dark override it.',
					'Sidebar position: put the game panel on the left or right of the grimoire.',
					'Phase tint (on by default): a cool night sky or a warm day behind the circle, so the phase is obvious from across the table.',
					'Chimes (off by default): a soft bell at dusk and dawn.'
				],
				screenshot: 'settings'
			},
			{
				id: 'ipad',
				title: 'On the iPad',
				summary: 'Add Grimwright to the Home Screen from Safari\'s share menu and it runs full screen, in landscape.',
				tips: [
					'Once it has been opened, it works without Wi-Fi.',
					'While a game is open, the screen stays on.',
					'Your game is saved as you go; closing the app loses nothing.'
				]
			}
		]
	},
	{
		id: 'setup',
		title: 'Setting up a game',
		intro: 'Setup has three steps, with a summary across the top that\'s always in view: the player count, the script, and a row of dots for each role that fills as characters go in.',
		topics: [
			{
				id: 'setup-players',
				title: 'Players and script',
				summary: 'Choose how many are playing (5 to 15) and the game type, then the script. Only scripts that suit that many players are offered; with 5 or 6 players, turn on "Show full scripts" to see the full scripts as well.',
				tips: [
					'You name the players once the game starts, so names can go round the table as people sit down.',
					'Standard is the usual game, with a bag. The other game types let players pick their own characters: see Game types.',
					'Re-racking keeps the players, game type and script, and starts straight on the bag.'
				],
				screenshot: 'setup-players'
			},
			{
				id: 'setup-bag',
				title: 'The bag',
				summary: 'Tap a character on the left to put it in the bag; tap one on the right to take it out. Roles that are full dim their remaining characters.',
				steps: [
					'Choose the Demon\'s three bluffs under Bluffs, at the bottom right: tap a character to add it, and again to remove it. Only good characters that aren\'t in the bag are offered. Teensyville games (5 or 6 players) have no bluffs.',
					'"Fill The Rest Randomly" completes the bag and the bluffs without putting chosen out-of-play characters in the bag.',
					'To use different numbers of each character type (eg for a script whose custom rules call for one Outsider), open "Adjust the counts", below Fabled and Loric. Changes go on top of characters like the Baron, and a re-rack keeps them.',
					'Characters that change the bag, like the Baron, change the rows of dots and say why.',
					'Open Fabled and Loric at the bottom right to add any to the game. Any the script lists are already chosen.',
					'Open Choose character beneath the Drunk, Lunatic, Marionette, Alchemist or Boffin to make their choice. If the bag changes, you may need to choose again.',
					'Open Choose secret word beneath the Mezepheles (or Choose secret phrase beneath the Yaggababble, or Choose secret ability beneath the Amnesiac) to choose it now. It\'s optional: leave it blank to choose it later in Add Reminders, or on the night. When it\'s chosen, it shows on their reminder, and the first night shows the Mezepheles their word and the Yaggababble their phrase. The Amnesiac isn\'t told their ability.',
					'Start is ready once the bag is full and these choices are made.'
				],
				screenshot: 'setup-bag'
			},
			{
				id: 'seating',
				title: 'Names and seats',
				summary: 'Once the game starts, the phase panel walks through seating it in three steps: Player Names, Assign Characters and Add Reminders. Each gets a tick when it\'s done, and you can tap any step to go to it.',
				steps: [
					'Player Names: type each player\'s name in seat order, clockwise from seat 1. Return moves to the next seat.',
					'Assign Characters: tap a character, then a seat, to seat that character; or assign the rest randomly. Outlined seats keep seating rules possible.',
					'Or choose Pass The iPad To Draw, and the bag goes round the table: see Drawing from the bag.',
					'Add Reminders: tap a setup reminder (like the Washerwoman\'s Townsfolk), then the seat it belongs on. Some reminders also ask for a character, or let you type a secret word.',
					'Begin Game, at the bottom of the panel, is ready once every character is seated. If setup reminders are still to place, the panel says so above it, but doesn\'t hold the game up.'
				],
				screenshot: 'seating'
			},
			{
				id: 'pass-draw',
				title: 'Drawing from the bag',
				summary: 'Pass The iPad To Draw, in Assign Characters, sends the bag round the table. Ask everyone to close their eyes. Each player without a character opens theirs in turn, taps a face-down token, then presses and holds to see their character. It shows only while they hold.',
				steps: [
					'The iPad goes clockwise from the seat at the top of the grimoire. Once a player knows their character, the screen names who to pass it to, and they close their eyes again. If someone is away from the table, tap their Isn\'t Here button and they come round again at the end.',
					'A player sees their character\'s card. The Drunk, Lunatic and Marionette see the character they believe they are.',
					'Seating rules are kept: whichever token a player taps, the Marionette still ends up beside the Demon.',
					'To choose who gets a character, seat it by hand before you start: only players without a character draw.',
					'After the last player, the screen says to pass the iPad back. Press and hold its button to close it.'
				],
				tips: [
					'To take the iPad back part-way, press and hold the round button in the corner, beside "Storyteller: hold to close". Everyone who has drawn keeps their character, and the rest can draw later.',
					'If a player forgets their character, show it to them again with a reveal from their seat.'
				],
				screenshot: 'pass-draw'
			}
		]
	},
	{
		id: 'game-types',
		title: 'Game types',
		intro: 'Choose a game type under the player count. In a Standard game, characters come from the bag. In the buffet game types, each seat is dealt a character type at random, and the players choose their own characters. Once every seat has a character, the game runs as usual.',
		topics: [
			{
				id: 'buffet-setup',
				title: 'Setting up a buffet game',
				summary: 'Instead of a script, choose the pool players pick from: All characters (every official and homebrew character, the default), or any script. Instead of the bag, choose how many seats are dealt each type.',
				steps: [
					'The counts start at the usual numbers for the player count. Change the Outsiders, Minions and Demons; Townsfolk make up the rest.',
					'Characters that change the bag, like the Baron, don\'t change the counts: nobody has a character when the types are dealt.',
					'Start deals the types. Each seat shows its type, in its colour, until its player has a character.'
				],
				screenshot: 'setup-types'
			},
			{
				id: 'whale-buffet',
				title: 'Whale Buffet',
				summary: 'Each player chooses any character of the type they were dealt. Record their choices in the phase panel\'s Record Picks step.',
				steps: [
					'Choose the bluffs while setting up, or fill them randomly. A bluff that a player then picks gets a warning, with Redraw to swap it.',
					'In Record Picks, tap Record beside a player to record their choice yourself. A character someone else has picked is still offered, and says who has it.',
					'Or let the player pick for themselves: tap the eye beside them and hand them the iPad (see Letting a player pick).',
					'The Atheist, Engineer and Pit-Hag are never offered, nor are the Drunk, Lunatic and Marionette. Only a player dealt the Demon can pick the Summoner.',
					'If a choice won\'t be fun, tap Redo beside it to ask the player to reconsider. Their choice is cleared, and on Night 1 the Minions and Demon learn which characters were reconsidered, even in a game of 5 or 6. Tap a character under Reconsidered to keep it from them.',
					'When more than one player picks the same character, one or more of them might be drunk: select those players to put your Drunk reminder on them.',
					'Setup reminders, like the Fortune Teller\'s red herring, are placed as usual in Add Reminders once every player has a character.'
				],
				tips: [
					'To change the type a seat was dealt, tap the seat, then Edit in its panel.',
					'Players can\'t pick the Drunk, Lunatic or Marionette, but you can still make a player one by changing their character in their panel.',
					'Players are already sitting down, so a seating rule (eg the Marionette next to the Demon) can\'t be arranged. If one isn\'t met, you\'ll see a warning.'
				],
				screenshot: 'buffet-picks'
			},
			{
				id: 'whale-pick',
				title: 'Letting a player pick',
				summary: 'Tap Show beside a player in Record Picks and hand them the iPad. A cover names who it\'s for; when they tap it, it tells them the type they were dealt, like "You are a Townsfolk", and shows every character of that type to choose from.',
				steps: [
					'The characters are cards in a row, each with its ability. Swipe sideways to see them all, tap one, then confirm it.',
					'Once they confirm, the screen says to pass the iPad back. Press and hold its button to close it, so a player\'s tap can\'t bring up the grimoire.'
				],
				tips: [
					'The cards don\'t say who else has picked a character, so players can\'t learn each other\'s choices.',
					'To close it without a pick, press and hold the round button in the corner (or press Escape). Opening it again for a player who has picked starts with their pick chosen.'
				],
				screenshot: 'whale-pick'
			},
			{
				id: 'sushi-setup',
				title: 'Setting up a Sushi Buffet',
				summary: 'Sushi Buffet is a draft: the iPad goes round the table, and each player chooses their character from a few they are offered. Set the counts as for any buffet game, then choose how the offers are made.',
				steps: [
					'Mulligans: each offer starts with 3 characters. A player can swap theirs for 2 new ones, then 1, or go straight from 3 to 1, or not swap at all.',
					'Recycle puts characters that players turned down back in the pool. It\'s suggested when the pool is small for the player count.',
					'Ivory draft allows at most one character that can change a player\'s alignment, like the Fang Gu or the Goon.',
					'Jinxed characters: a character with a jinx against one already drafted can be offered as usual, half as often, or not at all.',
					'Linked characters, like the Huntsman and the Damsel: with Adds, drafting one gives the other to a seat still to draft; with Needs, one is only offered once the other is in play.',
					'Duplicates: whether a character already drafted can be offered again, and how often.',
					'Hidden characters: the Drunk, Lunatic and Marionette are never offered, but you can make a player one of them during the draft. Turn off any you don\'t want.',
					'Tor: players draft blind. Each draft card shows only the type and how the ability is used, like Each Night* or Once per Game, not the character\'s name or ability. The Magician, Poppy Grower, Heretic and Zealot leave the pool; turn any of them back on to keep it. You might also want to take the Princess and the Golem out.'
				],
				screenshot: 'setup-draft'
			},
			{
				id: 'sushi-offer',
				title: 'Drafting a character',
				summary: 'Show To (their name) puts up a cover naming who the iPad is for; a tap shows their offer. They tap a character, then confirm it, or swap the offer for fewer new choices.',
				steps: [
					'Each card shows the character\'s ability, so the player can choose without the script. With Tor, it shows only how the ability is used.',
					'Once they confirm, the screen says to pass the iPad back. Press and hold its button to close it, so a player\'s tap can\'t bring up the grimoire.'
				],
				tips: [
					'To close the offer without a pick, press and hold the round button in the corner (or press Escape). Show (their name) Again opens the same offer again.'
				],
				screenshot: 'draft-offer'
			},
			{
				id: 'sushi-buffet',
				title: 'Running the draft',
				summary: 'The Draft step in the phase panel goes through the seats in order, clockwise from the top of the grimoire. The seat drafting now is lit up on the circle.',
				steps: [
					'Before showing the offer, you can rig it with the Rig button: characters you choose are always offered to that seat.',
					'Once the player has picked, Accept it. Or use the buttons beside it: Redraft for a new offer, or Skip to set its character yourself by editing the player.',
					'A character that changes the counts, like the Baron, asks what to do: apply the change, and the seats still to draft are re-dealt to match, changing as few as possible; or skip it.',
					'Drunk: once a player has drafted a Townsfolk, you can make them the Drunk. They believe they are what they drafted, and their seat takes an Outsider slot.',
					'Lunatic: mark a seat before it drafts. It\'s offered Demons, and believes it\'s the one it picks.',
					'Marionette: a Minion slot is held back. Once the Demon has drafted, choose one of the Demon\'s neighbours to be the Marionette, or release the slot for a Minion to draft.',
					'When every seat has a character, the bluffs are drawn from good characters nobody drafted. Draw Again for others.'
				],
				tips: [
					'Change the draft order with the arrows beside each seat.',
					'If the pool runs out for a seat, you can allow characters other players turned down, or skip the seat.',
					'The debrief lists what each seat was offered and drafted.'
				],
				screenshot: 'draft-panel'
			}
		]
	},
	{
		id: 'grimoire',
		title: 'The grimoire',
		intro: 'The circle is the grimoire: one slice per player around the brass gears.',
		topics: [
			{
				id: 'seats',
				title: 'Reading a seat',
				summary: 'From the rim inwards: the player\'s name and character, then reminders. The role\'s colour runs along the outer edge.',
				tips: [
					'Each reminder shows the monogram of the character that placed it. With many players, reminders shrink to dots, and any extras are counted.',
					'Bluffs sit in the top left corner; Fabled and Loric sit in the top right. Tap a token to open its sheet.',
					'Dead players go grey, with a skull token showing whether they still have a ghost vote.'
				],
				screenshot: 'grimoire'
			},
			{
				id: 'lenses',
				title: 'Lenses',
				summary: 'The Lens button at the bottom left changes what the seats say. Lenses show only what\'s unusual, so it stands out.',
				steps: [
					'Info: characters and reminders.',
					'Team: evil players, and anyone who might register as the other team.',
					'Type: each player\'s character type.',
					'Health: only the drunk, the poisoned and those without their ability.',
					'Alive: only the dead.',
					'Votes: only ghost votes, spent votes and modified votes.'
				],
				tips: [ 'Tap Lens for the list, then choose one; the button then shows that lens. Tap it again to go back to Info.' ],
				screenshot: 'lens-health'
			},
			{
				id: 'inspector',
				title: 'A player\'s details',
				summary: 'Tap a seat to open everything about that player in the panel: their character, what they\'ve been told, their reminders, and showing them things.',
				steps: [
					'Edit: change their name, character, team or state, or move their seat.',
					'What they\'ve been told: each night, what they were shown and what they chose, including Minion and Demon info. Steps that were ignored are left out.',
					'Reminders: see what\'s on them, remove one, or add one.',
					'By day, Execute is at the bottom of the panel, for anyone beyond whoever is on the block.',
					'Show to player: tap the presentation icon in the header to open the reveal builder for them.',
					'A Traveller\'s details also have Remove Traveller, for when they leave.',
					'Close it with ✕ or Esc.'
				],
				screenshot: 'inspector'
			},
			{
				id: 'long-press',
				title: 'Quick actions',
				summary: 'Hold a seat for a moment for quick actions: mark them dead or alive, put them at the top, show them something, or open their details.',
				screenshot: 'seat-menu'
			},
			{
				id: 'drag-reminder',
				title: 'Moving reminders',
				summary: 'Drag a reminder from one seat to another to move it, for example when the Poisoner\'s choice changes.',
				tips: [ 'A tap on a reminder is a tap on its seat.' ]
			},
			{
				id: 'turning',
				title: 'Turning the circle',
				summary: 'Turn the circle so the player you\'re facing is at the top. Seat numbers and order don\'t change, only where seats are drawn.',
				steps: [
					'Drag round the ring with one finger, or twist with two; it snaps to a seat.',
					'Or use the ↺ and ↻ buttons at the bottom right, or the [ and ] keys.',
					'Or choose "Put At Top" for a player.'
				],
				tips: [ 'The rotation is saved with the game.' ]
			},
			{
				id: 'ink',
				title: 'Ink',
				summary: 'Write on the circle with Apple Pencil: ring two players claiming the same role, or note who\'s gone quiet. Ink never changes the game.',
				steps: [
					'Apple Pencil always draws.',
					'To draw with a finger, turn on the pen button at the bottom right.',
					'The eraser clears this phase\'s ink.'
				],
				tips: [ 'Each phase starts with a clean circle; earlier ink shows when you look back. Ink turns with its seats.' ],
				screenshot: 'ink'
			},
			{
				id: 'privacy',
				title: 'Hiding the grimoire',
				summary: 'Hide lowers an opaque curtain: characters, reminders and the panel are covered, and only names show.',
				steps: [
					'Tap Hide in the top bar, or press P.',
					'To lift the curtain, press and hold the round button on it until its ring fills, so it can\'t be lifted by accident. The top bar is empty while the curtain is down.'
				],
				tips: [ 'The curtain comes down by itself whenever the app goes into the background, so opening the iPad at the table never shows the grimoire.' ],
				screenshot: 'privacy'
			},
			{
				id: 'look-back',
				title: 'Looking back',
				summary: 'Open History in the top bar and tap the button beside a phase heading to see the circle as it stood when that phase ended, with what happened, including what each wake was shown.',
				tips: [
					'Past phases need a saved snapshot; the current phase shows the live game.',
					'Looking back is read-only. Tap Back To Now or the ✕, or press Esc, to come back to now.'
				],
				screenshot: 'look-back'
			}
		]
	},
	{
		id: 'night',
		title: 'Running the night',
		intro: 'At night the panel runs the night order, one wake at a time.',
		topics: [
			{
				id: 'night-rail',
				title: 'The night order',
				summary: 'The rail across the top shows each wake as a monogram, with a tick when it\'s done. The players being woken are outlined on the circle and everyone else dims.',
				steps: [
					'Once a wake is done, the panel moves on to the next one that isn\'t, after it in the night order.',
					'The Back and Next arrows beside the night\'s title step through the wakes; so do the arrow keys, or a sideways swipe across the step.',
					'Tap a wake on the rail to jump to it. Once it\'s done, the night moves on from there.',
					'End Night is always at the bottom of the panel. Above it, the panel says which wakes are still to do, and warns when a choice has been entered but not confirmed with Done.'
				],
				screenshot: 'night'
			},
			{
				id: 'night-steps',
				title: 'Showing, ignoring and answers',
				summary: 'Each step says what to show the player. Show opens it full screen for them; Skip leaves it out. Space shows the current step. Steps shown together, like Demon info\'s Minions and bluffs, share one card.',
				steps: [
					'When a player is asked something (to choose players or characters, or to answer yes or no), Show asks them on the reveal screen: they tap their answer and confirm it, and it\'s recorded. The screen then says to pass the iPad back; press and hold its button to close it.',
					'If they point instead, tap their choice on the circle (or use the list in the step), then tap Done. With no answer, Skip passes over the question.',
					'Choices that place a reminder, like the Poisoner\'s, then offer it in the step, on the player they chose: Place Reminder, or Skip. To place it on someone else, use Change who.',
					'Kills and character changes are applied from the step itself, beside any warnings.'
				],
				tips: [ 'Applying an outcome is a separate game change; undoing its wake does not undo the outcome.' ],
				screenshot: 'night-choice'
			},
			{
				id: 'worked-answers',
				title: 'Worked-out answers',
				summary: 'Information steps arrive with the true answer worked out from the grimoire, and the working shown: the Empath\'s count, the Chef\'s pairs, the Fortune Teller\'s yes or no, and others.',
				tips: [
					'If the player is drunk or poisoned, or someone involved might register as something else, it says so and leaves the answer to you.',
					'You can always give a different answer.'
				],
				screenshot: 'night-answer'
			}
		]
	},
	{
		id: 'day',
		title: 'Running the day',
		intro: 'By day the panel handles the day timer, nominations and votes. It starts by saying who died in the night, to announce at dawn. With four or three players left alive, it warns that it\'s the final four or final three.',
		topics: [
			{
				id: 'nominate',
				title: 'Nominations',
				summary: 'Tap New Nomination (or press N), then tap the nominator\'s seat and the nominee\'s seat. An arrow joins them and the vote opens at once, ready for hands.',
				tips: [
					'Seats that can\'t nominate or be nominated dim. Tap the nominator again to change them. If the nominee is wrong, remove the nomination with its ✕ and start again.',
					'An ability set off by the nomination, like the Virgin\'s, is flagged at the top of the vote.',
					'With a Traveller in play, "Call For Exile" works the same way, but everyone can vote, dead or alive, without using a ghost vote, and it needs half of all the players. While an exile is being voted on, the numbers at the top are the exile\'s. With enough votes, Exile appears beside the vote; the panel then notes who was exiled today.'
				],
				screenshot: 'day-nominate'
			},
			{
				id: 'vote',
				title: 'Votes',
				summary: 'While a vote is open, tap the seat of everyone with a hand up; tap again to lower it. Typing a seat number does the same.',
				steps: [
					'The vote goes clockwise from the nominee, and the panel names who to start with.',
					'A dead player\'s hand uses their ghost vote; lowering it gives the vote back.',
					'The panel counts hands against the number needed, and turns green with a tick once there are enough; it also says if another nomination has as many or more. Adjust the total for vote modifiers like the Bureaucrat.',
					'Close The Vote when it\'s done; Reopen The Vote to correct it.',
					'Whoever has the most votes, over the threshold, is on the block; Execute them from the panel. If the votes left today can only tie with them, or can\'t even do that, the panel says so.',
					'To execute someone else, or more than one player (eg under a script\'s custom rules), tap their seat and choose Execute at the bottom of their panel.'
				],
				screenshot: 'day-vote'
			},
			{
				id: 'timer',
				title: 'Day timer',
				summary: 'At the top of the day panel, set the minutes and tap Start. The time left shows there and as a ring outside the clock cog, and a bell rings at zero. The timer stops when the day ends.'
			}
		]
	},
	{
		id: 'after',
		title: 'After the game',
		intro: 'When the game is won, you can step back through it with the table before you close it.',
		topics: [
			{
				id: 'postgame',
				title: 'Telling the story',
				summary: 'Finishing the game shows who won, and lets you step through it phase by phase: the circle shows each phase as it ended, with every character face up, beside what happened in it.',
				steps: [
					'When a win looks likely, tap Finish Game below the suggestion; or choose Finish Game from the ⋯ menu at any time.',
					'Check the winner at the top of the panel; tap Good or Evil to change it.',
					'Step through Setup, each night and each day with ‹ and › beside the phase name, or the arrow keys.',
					'Setup lists who was what, the reminders placed (eg who the Drunk thought they were) and the bluffs. Nights list each wake and what it was shown; days list the nominations, the votes and the executions. Each phase also lists the deaths, new characters and reminders that changed.',
					'Tap a line to pick out its players on the circle; tap it again to clear them.',
					'Play Again With These Players sets up a new game with the same names; you choose the script.',
					'When you\'re done, tap Close Game to go back to Home.'
				],
				tips: [
					'A wake is marked when the player was drunk or poisoned, so its information may not have been true. This is how things stood at the end of that night.',
					'Finished by mistake? Back To (the phase) picks the game up where you left it.',
					'Close Game can be undone, like everything else.'
				],
				screenshot: 'postgame'
			}
		]
	},
	{
		id: 'reveals',
		title: 'Showing players',
		intro: 'A reveal fills the screen with what a player is shown, in large type, with nothing of yours on screen. It\'s always dark, so it never lights up a dark room.',
		topics: [
			{
				id: 'reveal',
				title: 'Reveals',
				summary: 'Night steps open reveals with Show. To show a player something at any other time, tap their seat and then the presentation icon in the player details header.',
				tips: [
					'The builder opens over the game with the first type selected. Choose another from the horizontal row or ⋯, fill in its details, then tap Show at the bottom. Each custom reveal shows one item. For a Traveller, You Are starts with their alignment chosen, as their character doesn\'t say which side they\'re on. Close the builder with ✕, Escape or a tap outside it.',
					'During the night, use Reveal beside End Night to build a reveal for the group.',
					'When a reveal names players, it shows a map of the table with their seats lit and the viewer\'s own seat at the bottom, marked "You".',
					'Press and hold the round button in the corner to close it; nothing a player taps will.'
				],
				screenshot: 'reveal'
			}
		]
	},
	{
		id: 'tools',
		title: 'Tools and the menu',
		intro: 'The top bar holds the phase and the tools you need now and then.',
		topics: [
			{
				id: 'top-bar',
				title: 'The top bar',
				summary: 'The phase pill shows the phase, the script and how many are alive. Beside it: Script, History, Notes and Hide.',
				steps: [
					'Script: the script, with its custom rules, the Fabled and Loric in play, and the jinxes.',
					'History: everything that has happened, by phase, with buttons to look back.',
					'Notes: your own notes, saved with the game.',
					'‹ goes Home; the game is saved.'
				],
				screenshot: 'script'
			},
			{
				id: 'menu',
				title: 'The ⋯ menu',
				summary: 'Things you need less often.',
				steps: [
					'Add A Traveller: seats a latecomer. Once they\'re added, the panel offers to show them their character.',
					'Characters: Bluffs, and Fabled And Loric.',
					'Share: a game summary (every player, their character and how the game went), a picture of the grimoire, or the script as a PDF, to AirDrop, Messages or Files.',
					'Keyboard Shortcuts, Settings and Help.',
					'Re-Rack (a new game with the same players and script) and Finish Game, which stops the game so you can step back through it with the table, phase by phase, before ending it. Both ask first, and both can be undone.'
				],
				screenshot: 'menu'
			},
			{
				id: 'watch-outs',
				title: 'Watch-outs',
				summary: 'Win conditions and jinxes in play are pinned to the top of the panel. When a win looks likely, the panel suggests it, with a button to finish the game, above the End button.',
				tips: [
					'With four or three players left alive, the day panel says it\'s the final four or final three, and what a wrong execution would cost.',
					'When someone is on the block and there aren\'t enough votes left to beat them, because ghost votes have been spent, the panel says so.'
				]
			},
			{
				id: 'undo',
				title: 'Undo',
				summary: 'Recent game changes can be undone and redone. Changes that matter (ending a phase, a death, an outcome) show a note at the top with Undo for ten seconds.',
				tips: [ 'With a keyboard, ⌘Z undoes and ⇧⌘Z redoes.' ],
				screenshot: 'undo'
			}
		]
	},
	{
		id: 'scripts',
		title: 'Scripts',
		intro: 'Scripts & Characters, from Home, shows the official and third-party scripts, and your homebrew ones.',
		topics: [
			{
				id: 'browse',
				title: 'Browsing',
				summary: 'Pick a script to read it as a script sheet: every character\'s monogram, name, ability style and ability, grouped by role, with its jinxes. The book beside a character opens its almanac page.',
				steps: [
					'Use Scripts and Characters in the header to switch between the two libraries.',
					'The search box filters the list by script name, author or character: type a character to find every script with them in. Choosing a script for a new game has the same search.',
					'Share sends the script as a file to AirDrop, Messages or Files. It works in other Clocktower tools too; its homebrew characters come back in full when it\'s imported into Grimwright.',
					'Copy As Homebrew makes an editable copy. PDF shares the script sheet as a PDF, ready to print.',
					'Script check, below the script sheet, says what games on the script will be like, and anything a Storyteller should know before running it.',
					'Play This Script sets up a new game with it, ready to choose the number of players.',
					'Find Online looks for any script on botcscripts.com: see Homebrew scripts.'
				],
				screenshot: 'browse'
			},
			{
				id: 'homebrew',
				title: 'Homebrew scripts',
				summary: 'New Script starts an empty homebrew script. On the Characters tab, tap a character under Add characters to add it, and a ticked one under On this script to remove it. Search finds a character by name or by a word in its ability. The counts are compared with what the script type suggests.',
				steps: [
					'Check looks the script over as you build it. The number beside it counts its problems and warnings.',
					'Problems stop the script working: no Demon, too few characters to fill a game, or a character that needs another who isn\'t on the script.',
					'Warnings and things worth knowing are about balance: how much good can learn and how much of it can be false, whether only one character can explain an odd Outsider count or a night with no death, and so on. They\'re advice, not rules: plenty of good scripts break them on purpose.',
					'When a character would fix something, it\'s offered beneath; tap it to add it to the script.',
					'What to expect describes the games the script makes, eg that players can change character, and lists any jinxed pairs.'
				],
				tips: [
					'A Teensyville script is only checked for what it needs to work.',
					'Fabled and Loric, on the Characters tab, are added to the game when the script is chosen. Script files list them with the other characters, and they\'re kept when you import or share one.',
					'Custom rules are explained to the players at the start; choosing a script that has them adds the Bootlegger. Likewise, choosing a script with jinxes adds the Djinn.',
					'Find Online searches botcscripts.com by a script\'s name, or takes a link to its page there. Tap a result to add it to your homebrew scripts. Only what you type is sent.',
					'Import reads a script file; you can also drop a file onto the page.',
					'Edit opens one of your homebrew scripts again. Changes are saved as you make them; Done leaves the editor. Delete asks first.'
				],
				screenshot: 'editor'
			}
		]
	},
	{
		id: 'characters',
		title: 'Characters',
		intro: 'Scripts & Characters, from Home, also shows the built-in characters and your homebrew character library.',
		topics: [
			{
				id: 'browse-characters',
				title: 'Browsing characters',
				summary: 'Browse built-in characters and your homebrew ones, then read their abilities and other details.',
				steps: [
					'Use Scripts and Characters in the header to switch between the two libraries.',
					'Search built-in and homebrew characters by name, role or ability.',
					'Share sends the selected character as a JSON file. Copy As Homebrew makes an editable copy in your library.',
					'Built-in characters are read-only; use Copy As Homebrew to edit one. Edit opens one of your homebrew characters.'
				],
				screenshot: 'browse-characters'
			},
			{
				id: 'homebrew-characters',
				title: 'Homebrew characters',
				summary: 'New Character adds a character to your library; it can then be added to any homebrew script, or chosen as a Fabled or Loric during setup. Edit it one part at a time, using the tabs.',
				steps: [
					'Character: its name, role, ability, ability style (how the ability is used, eg Each Night*) and almanac link. Under the ability, Wording lists where it differs from how official abilities are written (eg “pick” for “choose”); Fix puts one right, and Fix All does the lot. It also says when the ability reads as a different ability style from the one set (Set It changes it), or is used at night by a character that doesn\'t wake.',
					'First night and Other nights: whether it wakes, which character it wakes after, and each step when it does: what the player is shown, what they choose, and what happens to who they choose. Some answers can be worked out from the grimoire for you.',
					'Reminders: each token it puts in the grimoire, who it can go on, when it\'s placed and removed, and what it does to that player (poisoned, protected, woken, and so on).',
					'A secret word: give it a reminder that goes on this character, is placed in setup, and has a Secret text effect. You choose the word while building the bag, like the Mezepheles\'. Then set a Text only step\'s "Fill in from a reminder" to show the word to the player.',
					'Alerts: moments the Storyteller should remember this character\'s ability, with an optional condition and message.',
					'Setup: how it changes the bag, and where players must sit.',
					'Jinxes: rules that change when it and another character are on the same script.',
					'Script checks: what the character brings to a script (its traits), which the script checker uses to look for gaps. They\'re worked out from the rest of the character until you change one; Work Them Out Again goes back to that. Add advice for anything a script\'s author should be told when this character is on it: when another character is or isn\'t there too, or when too few or too many characters have a trait.',
					'In each tab, tap an item (a step, a reminder, an alert) to edit it; tap it again to close it.'
				],
				tips: [
					'Homebrew characters in a script file are added to your library when you import it; check where they wake, as other tools number the night differently.',
					'A character can\'t be deleted while a script or the saved game uses it.',
					'Add To A Script, on the Character tab, puts it straight onto one of your homebrew scripts.',
					'Anything added but left blank (a reminder with no name, an alert, jinx or advice with no text) is listed at the top of the editor until it\'s filled in or removed.',
					'A long list, like the characters to jinx with, has a search box at the top.'
				]
			}
		]
	},
	{
		id: 'keyboard',
		title: 'Keyboard shortcuts',
		intro: 'With a Magic Keyboard, the night and the votes run without touching the screen. Shortcuts pause while you\'re typing.',
		topics: [
			{
				id: 'keys',
				title: 'Keys',
				summary: 'Press ? in a game to see these.',
				steps: [
					'→ and ←: next and previous night step; after the game, the next and previous phase.',
					'Space: show the current night step to the player.',
					'A seat number: tap that seat, for a choice, a nomination or a hand.',
					'N: start a nomination.',
					'P: lower the privacy curtain.',
					'[ and ]: turn the circle.',
					'Esc: close the open panel or player details, stop a nomination or vote, or stop looking back.',
					'⌘Z and ⇧⌘Z: undo and redo.'
				]
			}
		]
	}
];
