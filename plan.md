# Objectives

* This is an SPA which has two functions:
  * It allows the user to run an in-person game of Blood on the Clocktower using a tablet
  * It allows the user to build homebrew scripts and characters with guidance

* Guiding principles:
  * Automate everything that can be automated, but always allow the user to break the rules
  * All character-specific logic will be codified in the character models; the logic will never know about specific characters
  * We are not beholden to the look and feel of the printed game - we should play to the strengths of the tablet
  * UI priciples: clean, modern, elegant, consistent, efficient

# To Do

## Polish

### Labels, casing and back buttons
* Sentence case everywhere: Start A New Game → New game; Begin Game, Finish Game, End Game, Re-Rack, Add Traveller, Remove Traveller; setup steps Player Names, Assign Characters, Add Reminders, Record Picks
  * The same strings appear in src/data/help.ts and as click labels in scripts/help-screenshots.mjs (exact match), so change all three together
* One name per action: "Finish Game" in the ⋯ menu and "Finish the game" in the footer
* Back buttons: Cancel on setup (keep: it discards), ‹ Back on Browse and Help, a bare ‹ in the game (top-bar.tsx). Make the game's one a labelled Home button, and Browse's ‹ Home
  * The screenshot script clicks 'Home (the game is saved)'; update it

### Engine terms and repeated headings
* ModifierPanel (panels/modifier/modifier-panel.tsx) tags each modifier with its type: "Bag Modifier", "Player Modifier". Drop the tag in the summary display; in the full display use plain words (Changes the bag / Seating rule / Marks a player)
* The bag (setup-page.tsx, ~line 757) shows "Baron: +2 Outsiders [Bag Modifier] • +2 Outsiders": use display='summary' there
* The character browser's "Modifiers" section heading (character-panel.tsx): rename to something like "Setup"
* WakePanel (night-sidebar/wake-panel.tsx) shows "Empath: ability", a divider, then "Empath: Cora". Make it one heading (the wake title, with Done/Shown tag), the players as a dimmed line, then the ability
* In-game setup repeats the step name: the rail shows it and the content has the same h3 (setup-section.tsx); drop the h3

### One primary button per view
* Night: Show, Next and End Night are all primary at once
  * Show is primary until it's been shown; Show again is default
  * Next is primary only once the current wake is complete (NightLogic.isWakeComplete)
* Day: Execute X and End Day N are both primary; End Day is default while someone is on the block
* In-game setup: "Next: Add reminders" is primary even when the step says "None needed", alongside Begin game. Once the last step is done its button should be Begin game

### Characters look the same everywhere
* Today: monogram rows in the bag, tinted cards without monograms in Assign characters, small circles for bluffs, large cards in reveals, small grey text in the seat wedge
* Add a shared CharacterToken control (monogram on a disc tinted and ringed in the role colour; optional icon instead; size; children for overlays like the rail's tick)
* Use it in CharacterRow, the night rail chips, CompactCharacterPanel (pass the game's monograms from GrimoireViewLogic.getMonograms), the bluffs corner and the seat wedge

### Flatten the side panel
* Containers go four deep: grey panel → white card → bordered card → chips
* WakePanel's own bordered card (wake-panel.styles.ts, wakePanel): remove the border, background and padding; the step Groups inside become the only cards
* SetupSection's outer Group: remove; let the content sit on the panel
* Check the draft panel, player panel and postgame panel for the same

### Home and Settings
* Home: the legal disclaimer is a callout as heavy as New game. Make it a small dimmed footer along the bottom with a small CCC badge
* The resume card and the top bar say "8 of 8 alive" during setup: say "8 players" until the game begins

### Small things
* "› Next: script" puts the chevron in front; use Button's trailingIcon (setup-page.tsx, setup-section.tsx, night sidebar Next)
* Dead seats are a pale grey that's hard to see across the table (seat-ring.tsx faceDead / bandDead / seatNameDead): make them clearer
* The setup step rail is 560px wide and the content under it 760px (setup-page.tsx): line them up
* How-to text shows every time ("Tap the seat of everyone with a hand up…", "Select a character, then select a player seat.", "Select a reminder, then…", "Name the players in seating order…")
  * Add a quiet Tip control with a close button; closed tip IDs saved in Settings (dismissedTips), and a "Show tips again" button in Settings
* Toasts: dark-mode toast is a white slab (toast.tsx:28); toasts follow you to other pages ("Gwen died" on Game over, "The game has ended" in Browse)
* "Nobody is on the block" is an orange warning at the start of every day; it's normal then, so make it neutral

## Flow: fewer taps
* Night auto-advance switches itself off: tapping Next/Back/a rail wake, or answering a choice that places a reminder (night-sidebar.tsx:216), pins the wake, and NightLogic.getSelectedWake (night-logic.ts:919) keeps it selected after it's done. Unpin a wake once it's complete
* The circle ignores seat taps until Show or Ignore (NightLogic.isStarted, night-logic.ts:521); let it take them straight away
* Once the maximum number of picks is made, offer the answer as ready with one tap to accept (don't mark it done for them)
* Keep Place reminder as an explicit tap, but suggest the target and put the button where the eye already is
* End Night ends silently with wakes left: show "2 wakes not done" in the panel, still allow ending
* Votes
  * Hide New nomination while a vote is open (it pushes the count and Close below the fold)
  * The big count and the stepper show the same number: keep one
  * Keep Start the vote as an explicit tap
* Player panel: the big red Execute sits right under the character card; move it lower or into the seat menu. It shows the wake's reveal template instead of what that player has been told
* Debrief has two ways to move between phases (‹ 1 of 3 › and the phase chips): keep one
* Confirmations on undoable actions: End game (its message says it can be undone), Re-rack, Finish game, Start when it replaces a saved game. Consider dropping them; keep the one on deleting homebrew
* Browse: a "Play this script" button (today: Back → New game → Next → find it → tap)
* Rematch: "Play again with these players" on the debrief and after ending (today the names are lost after End game)
* Help is out of date: "New Game", "Browse Scripts", "Browse Characters", an "Almanac" menu item (help.ts:36, help.ts:459)

## Big swings, to consider
* A real visual identity: commit to the brass. Brass or oxblood accent instead of indigo (#4b55d6), warmer greys (parchment by day, ink by night), a display face for big moments
* A useful curtain: when the grimoire is hidden, show public information in large type (timer, alive count, votes needed, nominations, who's on the block)
* Debrief as a show: a full-screen "Good wins", then the game replayed on the circle
* Remember the group: regular players for name autocomplete; Home becomes resume, quick start and recent scripts
