import * as stylex from '@stylexjs/stylex';
import { type Appearance, SettingsContext } from '../context/settings-context';
import { type NewGameData, SetupLogic, type SetupStart } from '../logic/setup-logic';
import { type ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { type Settings, defaultSettings } from '../models/settings';
import { darkTheme, lightTheme } from '../themes';
import { palette, space } from '../tokens.stylex';
import { BrowsePage } from './pages/browse-page';
import type { Character } from '../models/character';
import { CharacterLogic } from '../logic/character-logic';
import { DraftLogic } from '../logic/draft-logic';
import type { Game } from '../models/game';
import { GameMode } from '../enums/game-mode';
import { GamePage } from './pages/game-page';
import { HelpPage } from './pages/help-page';
import { LandingPage } from './pages/landing-page';
import { OrdenLogic } from '../logic/orden-logic';
import type { Script } from '../models/script';
import { ScriptLogic } from '../logic/script-logic';
import { SetupPage } from './pages/setup-page';
import { ThirdPartyDataLogic } from '../logic/third-party-data-logic';
import { Toast } from './controls/toast';
import { ToastSlotContext } from '../context/toast-slot-context';
import { usePersistentState } from '../hooks/use-persistent-state';
import { useUndoable } from '../hooks/use-undoable';

export type { Appearance } from '../context/settings-context';

const styles = stylex.create({
	root: {
		position: 'fixed',
		inset: 0,
		// Keep clear of any screen edges the page runs under (the status bar itself is opaque, so the top inset is normally zero)
		paddingTop: 'env(safe-area-inset-top)',
		paddingRight: 'env(safe-area-inset-right)',
		// Every page already keeps xl clear at the bottom, which is room enough for the home indicator
		paddingBottom: `max(0px, calc(env(safe-area-inset-bottom) - ${space.xl}))`,
		paddingLeft: 'env(safe-area-inset-left)',
		backgroundColor: palette.background
	}
});

export const App = () => {
	useSyncExternalStore(ThirdPartyDataLogic.subscribe, ThirdPartyDataLogic.getRevision);
	const [ page, setPageState ] = useState<string>('landing');
	// Where Help goes back to
	const [ helpReturn, setHelpReturn ] = useState<string>('landing');
	// The top bar's space for the toast, while there's one on screen
	const [ toastSlot, setToastSlot ] = useState<HTMLElement | null>(null);
	const [ setupInfo, setSetupInfo ] = useState<SetupStart | null>(null);
	const [ game, setGame ] = usePersistentState<Game | null>('grimwright-game', null);
	// The players from the last game that ended, so they can play again without typing their names in
	const [ lastPlayers, setLastPlayers ] = usePersistentState<SetupStart | null>('grimwright-last-players', null);
	const [ homebrew, setHomebrew ] = usePersistentState<Script[]>('grimwright-scripts', []);
	const [ homebrewCharacters, setHomebrewCharacters ] = usePersistentState<Character[]>('grimwright-characters', []);
	// Set before anything renders, so every lookup by ID finds the homebrew characters
	CharacterLogic.setHomebrew(homebrewCharacters);
	// 'auto' follows the iPad's appearance
	const [ appearance, setAppearance ] = usePersistentState<Appearance>('grimwright-appearance', 'auto');
	const [ storedSettings, setSettings ] = usePersistentState<Settings>('grimwright-settings', defaultSettings);
	// Hidden features turned on from Settings with a code word
	const [ featureFlags, setFeatureFlags ] = usePersistentState<string[]>('grimwright-feature-flags', []);
	// Set before anything renders, so the Orden characters and scripts are there exactly while their flag is on
	OrdenLogic.setEnabled(featureFlags.includes(OrdenLogic.flagID));
	// Settings saved before a setting existed get its default
	const settings = { ...defaultSettings, ...storedSettings };
	// Every change to the game goes through here, so it can be undone
	const history = useUndoable(game, setGame);

	// Going to another page puts away the toast, which is about the page being left
	const setPage = (id: string) => {
		history.dismissToast();
		setPageState(id);
	};
	// For changes that announce themselves and then go to another page, so their toast comes along
	const setPageKeepingToast = setPageState;

	const openHelp = () => {
		setHelpReturn(page);
		setPage('help');
	};

	// Undo brings back a game that was ended or re-racked, so go back to it
	const undo = () => {
		const restored = history.undo();
		if (restored && (page !== 'game')) {
			setSetupInfo(null);
			setPage('game');
		}
	};

	// Command-Z and Shift-Command-Z, except while typing, where they undo the text instead
	useEffect(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			const target = e.target as HTMLElement | null;
			const typing = !!target && ((target.tagName === 'INPUT') || (target.tagName === 'TEXTAREA') || target.isContentEditable);
			if (typing || !(e.metaKey || e.ctrlKey) || (e.key.toLowerCase() !== 'z') || (page !== 'game')) {
				return;
			}
			e.preventDefault();
			if (e.shiftKey) {
				history.redo();
			} else {
				history.undo();
			}
		};
		document.addEventListener('keydown', onKeyDown);
		return () => document.removeEventListener('keydown', onKeyDown);
	}, [ history, page ]);

	// Tells the browser which appearance to use for scrollbars and form controls
	useEffect(() => {
		document.documentElement.style.colorScheme = appearance === 'auto' ? 'light dark' : appearance;
	}, [ appearance ]);

	const onStart = (data: NewGameData) => {
		const playerNames = setupInfo?.playerNames ?? null;
		// Sushi Buffet starts with the draft set up, as well as the seats dealt their types
		history.change(data.mode === GameMode.SushiBuffet ? DraftLogic.createGame({ ...data, playerNames }) : SetupLogic.createGame({ ...data, playerNames }));
		setSetupInfo(null);
		setPage('game');
	};

	const onCancel = () => {
		setSetupInfo(null);
		setPage('landing');
	};

	// Only worth offering again if the players were named
	const rememberPlayers = (ended: Game) => {
		if (ended.players.some(p => !SetupLogic.isDefaultName(p.name))) {
			setLastPlayers(SetupLogic.getRematchInfo(ended));
		}
	};

	const onEndGame = () => {
		if (game !== null) {
			rememberPlayers(game);
		}
		history.change(null, 'The game has ended');
		setSetupInfo(null);
		setPageKeepingToast('landing');
	};

	const onReRack = () => {
		if (game === null) {
			return;
		}

		setSetupInfo(SetupLogic.getReRackInfo(game));
		history.change(null, 'The game was re-racked');
		setPageKeepingToast('setup');
	};

	// The same players start a new game, choosing a new script
	const onPlayAgain = () => {
		if (game === null) {
			return;
		}

		rememberPlayers(game);
		setSetupInfo(SetupLogic.getRematchInfo(game));
		history.change(null, 'The game has ended');
		setPageKeepingToast('setup');
	};

	// The players from the last game that ended start a new one
	const onPlayLastPlayersAgain = () => {
		setSetupInfo(lastPlayers);
		setPage('setup');
	};

	// A new game of a script picked while browsing
	const onPlayScript = (scriptID: string) => {
		setSetupInfo(SetupLogic.getScriptStart(scriptID));
		setPage('setup');
	};

	const pages: { key: string, content: ReactNode }[] = [
		{ key: 'browse', content: <BrowsePage key='scripts' homebrew={homebrew} characters={homebrewCharacters} game={game} onScriptsChange={setHomebrew} onCharactersChange={setHomebrewCharacters} onCancel={onCancel} onPlayScript={onPlayScript} /> },
		{ key: 'game', content: <GamePage game={game} onChange={history.change} onCancel={onCancel} onEndGame={onEndGame} onReRack={onReRack} onPlayAgain={onPlayAgain} onHelp={openHelp} /> },
		{ key: 'landing', content: <LandingPage game={game} lastPlayerNames={lastPlayers?.playerNames ?? null} onSetPage={id => id === 'help' ? openHelp() : setPage(id)} onPlayAgain={onPlayLastPlayersAgain} /> },
		{ key: 'help', content: <HelpPage onBack={() => setPage(helpReturn)} /> },
		{ key: 'setup', content: <SetupPage setupInfo={setupInfo} scripts={ScriptLogic.getScripts(homebrew)} onStart={onStart} onCancel={onCancel} replacesGame={game !== null} /> }
	];

	const currentPage = pages.find(p => p.key === page);
	return (
		<SettingsContext.Provider value={{ settings, appearance, onSettingsChange: setSettings, onAppearanceChange: setAppearance, featureFlags, onFeatureFlagsChange: setFeatureFlags }}>
			<div {...stylex.props(styles.root, (appearance === 'light') && lightTheme, (appearance === 'dark') && darkTheme)}>
				<ToastSlotContext.Provider value={setToastSlot}>
					{currentPage ? currentPage.content : null}
				</ToastSlotContext.Provider>
				{history.toast ? <Toast key={history.toast.id} text={history.toast.text} slot={toastSlot} onUndo={undo} onDismiss={history.dismissToast} /> : null}
			</div>
		</SettingsContext.Provider>
	);
};
