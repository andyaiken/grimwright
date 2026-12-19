# Grimwright

Storytelling *Blood on the Clocktower* is a juggling act. You hold the whole game in your head and give each player exactly what they should know, and all the while you have to keep the room believing in the town. Grimwright takes the bookkeeping off your hands.

Lay out the town on a seat circle with reminders, lenses and Apple Pencil ink. Step through the night in order: at every wake, Grimwright works out the true answer from the grimoire, shows its reasoning, and puts a clear full-screen reveal in front of the player. In the day it runs nominations, votes and the timer. Undo, redo and a full game history mean a slip is never a disaster.

It never plays the game for you. Grimwright suggests, and you decide, because sometimes the best story means bending the rules.

When the game ends, replay it phase by phase, share the grimoire, or export the script as a PDF. Between games, browse the official editions and community scripts, or build your own homebrew characters and scripts with guidance as you go.

Grimwright is a single-page app, made for an iPad in landscape. Add it to the Home Screen and it runs full screen and works offline. Nothing leaves your device.

**Use it:** <https://andyaiken.github.io/grimwright/>

> Grimwright is a community-made app and is not affiliated with, endorsed by, or sponsored by The Pandemonium Institute or Blood on the Clocktower.

## Features

- **Setup:** choose the player count (5 to 15) and the script, then fill the bag and the Demon's bluffs, by hand or at random. Characters that change the bag, like the Baron, are counted for you.
- **Game types:** Standard games use a bag. In Whale Buffet and Sushi Buffet (a draft), players pick their own characters, on the iPad if you like.
- **The grimoire:** a seat circle with reminders, lenses, quick actions and Apple Pencil ink. Hide it behind a curtain when players are close by.
- **The night:** the night order steps through each wake. Information steps show the true answer, worked out from the grimoire with the working shown, and full-screen reveals show players what they learn.
- **The day:** nominations, votes and a day timer.
- **After the game:** who won, and a phase-by-phase replay of the game. You can share a summary, a picture of the grimoire, or the script as a PDF.
- **Safety nets:** undo and redo, warnings about win conditions and jinxes, and a full history of the game.
- **Scripts and characters:** the official editions, a set of community scripts from [botcscripts.com](https://www.botcscripts.com), and your own homebrew scripts and characters. A script checker looks over a script as you build it: what's missing, what's unbalanced, and which characters would help. Any script on botcscripts.com can be found by name and brought in.

The in-app Help page covers everything in detail, with screenshots.

## Guiding principles

- Automate everything that can be automated, but always let the user break the rules.
- All character-specific logic lives in the character models; the rest of the logic never knows about specific characters.
- We are not bound by the look and feel of the printed game: we play to the strengths of the tablet.
- The UI should be clean, modern, elegant, consistent and efficient.

## Getting started

You need [Node.js](https://nodejs.org) 24 or later.

```bash
npm install
npm start
```

Vite serves the app locally. It is served under the `/grimwright/` path, so open the URL Vite prints.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Runs the dev server |
| `npm run build` | Type-checks and builds the app into `dist/` |
| `npm run typecheck` | Type-checks only |
| `npm run lint` | Runs ESLint |
| `npm run screenshots` | Retakes the Help page's screenshots in `public/help/` (needs Chrome installed; set `CHROME_PATH` to use another browser) |
| `npm run release [patch\|minor\|major]` | Bumps the version, builds, and retakes the Help screenshots. Nothing is committed or tagged |
| `npm run update` | Checks dependencies for updates, interactively |

## Tech stack

- [React](https://react.dev) 19 and [TypeScript](https://www.typescriptlang.org)
- [Vite](https://vite.dev), with [vite-plugin-pwa](https://vite-pwa-org.netlify.app) for offline use
- [StyleX](https://stylexjs.com) and Sass for styling
- [Lucide](https://lucide.dev) icons and the [Figtree](https://fonts.google.com/specimen/Figtree) font
- [Playwright](https://playwright.dev) (core only) to take the Help screenshots

## Project layout

```
src/
  components/   pages, panels and controls
  data/         the characters, night order, help text and community scripts
  enums/        shared enumerations
  hooks/        React hooks (saved state, day timer, shortcuts, screen fit)
  logic/        game rules and other logic, kept apart from the UI
  models/       data types for games, players, scripts, characters and more
  utils/        general helpers, including the PDF writer
public/         icons, the web manifest and the Help screenshots
scripts/        the release and Help screenshot scripts
```

## Data and storage

- Games, settings and homebrew are saved in the browser's local storage, on the device. Nothing is sent to a server.
- Official character data is loaded from The Pandemonium Institute's [botc-release](https://github.com/ThePandemoniumInstitute/botc-release) repository, and community scripts from the botcscripts.com API. Both are cached locally.

## Releasing and deployment

1. Run `npm run release` (or `release minor` / `release major`).
2. Review the changes and commit them.
3. Push to `main`. The GitHub Actions workflow in `.github/workflows/deploy.yml` builds the app and deploys it to GitHub Pages.

The version is shown at the bottom of Settings, so you can tell which build a device is running.
