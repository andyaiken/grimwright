import * as stylex from '@stylexjs/stylex';
import { type LoadingItem, LoadingLogic } from '../logic/loading-logic';
import { type ReactNode, useState, useSyncExternalStore } from 'react';
import { type Seat, SeatRing } from './panels/seat-ring';
import { font, palette, space } from '../tokens.stylex';
import { Button } from './controls/button';
import { OfficialDataFilesButton } from './panels/official-data-files-button';
import { RefreshCw } from 'lucide-react';

interface Props {
	children: ReactNode;
}

const styles = stylex.create({
	page: {
		position: 'fixed',
		inset: 0,
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'center',
		gap: space.xl,
		padding: space.xl,
		textAlign: 'center',
		backgroundColor: palette.background,
		color: palette.text,
		fontSize: font.base
	},
	grimoire: {
		position: 'relative',
		width: 'min(640px, 80vw, 70vh)',
		aspectRatio: '1 / 1',
		pointerEvents: 'none'
	},
	message: {
		maxWidth: '32rem',
		minHeight: '1.5em'
	},
	dimmed: {
		color: palette.textDimmed
	},
	error: {
		color: palette.textError
	},
	actions: {
		display: 'flex',
		gap: space.sm
	}
});

const getSeat = (item: LoadingItem): Seat => ({
	id: item.id,
	name: item.label,
	character: item.state === 'loaded' ? { name: item.detail, role: item.role } : null,
	dead: false,
	ghostVote: false,
	reminders: [],
	badge: item.state === 'failed' ?
		(item.saved ? { label: 'Saved copy', detail: null, tone: 'dim' } : { label: 'Unavailable', detail: null, tone: 'warning' })
		: null,
	selected: false,
	target: false,
	highlighted: item.state === 'loaded',
	dimmed: item.state === 'pending'
});

// Holds back the app while it fetches the official game data and the third-party scripts, lighting a wedge of the
// grimoire as each one lands. With a saved copy of the official data it never waits long, and opens offline;
// the first time, it needs the official data, and offers a retry if that can't be fetched.
export const LoadingScreen = (props: Props) => {
	const state = useSyncExternalStore(LoadingLogic.subscribe, LoadingLogic.getState);
	const [ importError, setImportError ] = useState<string | null>(null);

	const importFiles = (files: File[]) => {
		setImportError(null);
		LoadingLogic.importFiles(files).catch(e => setImportError(e instanceof Error ? e.message : String(e)));
	};

	if (state.phase === 'ready') {
		return props.children;
	}

	const settled = state.items.filter(i => i.state !== 'pending').length;

	return (
		<div {...stylex.props(styles.page)}>
			<div aria-hidden='true' {...stylex.props(styles.grimoire)}>
				<SeatRing
					seats={state.items.map(getSeat)}
					topSeat={0}
				/>
			</div>
			{
				state.phase === 'error' ?
					<>
						<div role='alert' {...stylex.props(styles.message)}>
							Grimwright couldn't get the official character data it needs to start, including the night order. Check your connection and try again, or load the data files (roles.json, nightsheet.json and jinxes.json) from this iPad. Once loaded, the data is cached for offline use.
						</div>
						<div {...stylex.props(styles.actions)}>
							<Button type='primary' label='Try Again' icon={RefreshCw} onClick={LoadingLogic.retry} />
							<OfficialDataFilesButton onPick={importFiles} />
						</div>
						{importError ? <div role='alert' {...stylex.props(styles.message, styles.error)}>{importError}</div> : null}
					</>
					:
					<div role='status' {...stylex.props(styles.message, styles.dimmed)}>
						Loading game data… {settled} of {state.items.length}
					</div>
			}
		</div>
	);
};
