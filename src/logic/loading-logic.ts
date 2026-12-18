import { OfficialDataLogic, type OfficialFile } from './official-data-logic';
import { RoleType } from '../enums/role-type';
import { ThirdPartyDataLogic } from './third-party-data-logic';
import { ThirdPartyScripts } from '../data/third-party-scripts';

// One thing the app fetches as it starts: a wedge of the loading screen's grimoire
export interface LoadingItem {
	id: string;
	label: string;
	// The second line once it has arrived
	detail: string;
	// The colour its wedge lights up in
	role: RoleType;
	// Official data has to be there before the app can open; third-party scripts never hold it up
	required: boolean;
	state: 'pending' | 'loaded' | 'failed';
	// There's a copy from an earlier visit to fall back on
	saved: boolean;
}

export interface LoadingState {
	// ready: the app can open; error: the official data couldn't be fetched and there's no saved copy
	phase: 'loading' | 'ready' | 'error';
	items: LoadingItem[];
}

const officialItems: { file: OfficialFile, label: string }[] = [
	{ file: 'roles', label: 'Characters' },
	{ file: 'jinxes', label: 'Jinxes' },
	{ file: 'nightsheet', label: 'Night Order' }
];

// With a saved copy of the official data, the app opens after this long even if some fetches are still going;
// they carry on in the background and fill in when they arrive
const patience = 6000;
// Long enough to see the last wedge light up before the app opens
const linger = 500;

let state: LoadingState = { phase: 'loading', items: [] };
let officialCached = false;
let officialDone = false;
let officialFailed = false;
let timedOut = false;
let timer: number | null = null;
let lingerTimer: number | null = null;
const listeners = new Set<() => void>();

const setState = (next: LoadingState) => {
	state = next;
	listeners.forEach(listener => listener());
};

const setItem = (id: string, itemState: LoadingItem['state']) => {
	setState({ ...state, items: state.items.map(i => i.id === id ? { ...i, state: itemState } : i) });
	LoadingLogic.evaluate();
};

export class LoadingLogic {
	static subscribe = (listener: () => void): (() => void) => {
		listeners.add(listener);
		return () => { listeners.delete(listener); };
	};

	static getState = (): LoadingState => state;

	// Starts every fetch; cached says whether the official data was already filled in from an earlier visit
	static start = (cached: boolean) => {
		officialCached = cached;
		const savedScripts = ThirdPartyDataLogic.getScripts().map(s => s.id);
		setState({
			phase: 'loading',
			items: [
				...officialItems.map((o): LoadingItem => ({
					id: o.file,
					label: o.label,
					detail: 'Official',
					role: RoleType.Fabled,
					required: true,
					state: 'pending',
					saved: cached
				})),
				...ThirdPartyScripts.map((s): LoadingItem => ({
					id: s.id,
					label: s.name,
					detail: s.author,
					role: RoleType.Townsfolk,
					required: false,
					state: 'pending',
					saved: savedScripts.includes(s.id)
				}))
			]
		});
		LoadingLogic.fetchAll();
	};

	static retry = () => {
		setState({ phase: 'loading', items: state.items.map(i => i.state === 'failed' ? { ...i, state: 'pending' } : i) });
		LoadingLogic.fetchAll();
	};

	// Uses official data files the Storyteller picked, when it can't be fetched; throws if the files aren't usable
	static importFiles = async (files: File[]) => {
		await OfficialDataLogic.importFiles(files);
		officialDone = true;
		officialFailed = false;
		setState({ phase: 'loading', items: state.items.map(i => i.required ? { ...i, state: 'loaded' } : i) });
		LoadingLogic.evaluate();
	};

	static fetchAll = () => {
		timedOut = false;
		if (timer !== null) {
			window.clearTimeout(timer);
		}
		timer = window.setTimeout(() => {
			timedOut = true;
			LoadingLogic.evaluate();
		}, patience);

		if (!officialDone) {
			officialFailed = false;
			OfficialDataLogic.refresh(file => setItem(file, 'loaded'))
				.then(() => {
					officialDone = true;
					LoadingLogic.evaluate();
				})
				.catch(error => {
					console.warn('Could not refresh the official game data.', error);
					officialFailed = true;
					setState({ ...state, items: state.items.map(i => i.required && (i.state === 'pending') ? { ...i, state: 'failed' } : i) });
					LoadingLogic.evaluate();
				});
		}

		if (state.items.some(i => !i.required && (i.state === 'pending'))) {
			ThirdPartyDataLogic.refresh((id, ok) => setItem(id, ok ? 'loaded' : 'failed'))
				.catch(error => {
					console.warn('Could not refresh third-party scripts.', error);
				})
				.finally(() => {
					// Anything not heard from by now didn't arrive
					setState({ ...state, items: state.items.map(i => !i.required && (i.state === 'pending') ? { ...i, state: 'failed' } : i) });
					LoadingLogic.evaluate();
				});
		}
	};

	static evaluate = () => {
		if (state.phase !== 'loading') {
			return;
		}
		if (officialFailed && !officialCached) {
			if (lingerTimer !== null) {
				window.clearTimeout(lingerTimer);
				lingerTimer = null;
			}
			setState({ ...state, phase: 'error' });
			return;
		}
		const settled = state.items.every(i => i.state !== 'pending');
		if ((officialDone || officialCached) && (settled || timedOut) && (lingerTimer === null)) {
			lingerTimer = window.setTimeout(() => {
				lingerTimer = null;
				if (timer !== null) {
					window.clearTimeout(timer);
					timer = null;
				}
				setState({ ...state, phase: 'ready' });
			}, linger);
		}
	};
}
