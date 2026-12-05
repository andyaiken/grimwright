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

### Characters look the same everywhere
* Today: monogram rows in the bag, tinted cards without monograms in Assign characters, small circles for bluffs, large cards in reveals, small grey text in the seat wedge
* Add a shared CharacterToken control (monogram on a disc tinted and ringed in the role colour; optional icon instead; size; children for overlays like the rail's tick)
* Use it in CharacterRow, the night rail chips, CompactCharacterPanel (pass the game's monograms from GrimoireViewLogic.getMonograms), the bluffs corner and the seat wedge

### Small things
* How-to text shows every time ("Tap the seat of everyone with a hand up…", "Select a character, then select a player seat.", "Select a reminder, then…", "Name the players in seating order…")
  * Add a quiet Tip control with a close button; closed tip IDs saved in Settings (dismissedTips), and a "Show tips again" button in Settings
* Toasts: dark-mode toast is a white slab (toast.tsx:28); toasts follow you to other pages ("Gwen died" on Game over, "The game has ended" in Browse)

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
* Debrief as a show: a full-screen "Good wins", then the game replayed on the circle
* Remember the group: regular players for name autocomplete; Home becomes resume, quick start and recent scripts
