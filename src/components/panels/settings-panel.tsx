import * as stylex from '@stylexjs/stylex';
import { type Appearance, useSettings } from '../../context/settings-context';
import { Mail, RefreshCw, X } from 'lucide-react';
import { palette, space } from '../../tokens.stylex';
import { Button } from '../controls/button';
import { Callout } from '../controls/callout';
import { Divider } from '../controls/divider';
import { ExternalLinkButton } from '../controls/external-link-button';
import { FeatureFlagLogic } from '../../logic/feature-flag-logic';
import { OfficialDataFilesButton } from './official-data-files-button';
import { OfficialDataLogic } from '../../logic/official-data-logic';
import { Segmented } from '../controls/segmented';
import { Text } from '../controls/text';
import { TextBox } from '../controls/textbox';
import { Toggle } from '../controls/toggle';
import ccc from '../../assets/ccc.png';
import { useState } from 'react';

// From package.json, set in vite.config.ts
const VERSION = import.meta.env.APP_VERSION as string;

const styles = stylex.create({
	panel: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.lg
	},
	group: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm
	},
	codeRow: {
		display: 'flex',
		alignItems: 'center',
		gap: space.xs
	},
	flagRow: {
		display: 'flex',
		alignItems: 'center',
		gap: space.xs
	},
	flagText: {
		flex: '1 1 auto',
		minWidth: 0,
		display: 'flex',
		flexDirection: 'column'
	},
	footer: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.xs,
		borderTopWidth: '1px',
		borderTopStyle: 'solid',
		borderTopColor: palette.controlBorder,
		paddingTop: space.sm
	},
	footerRow: {
		display: 'flex',
		alignItems: 'center',
		flexWrap: 'wrap',
		columnGap: space.xs
	}
});

const formatTime = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

// Where the data in use came from, in words
const describeSource = (from: string) => {
	if (from === 'file') {
		return 'files loaded on this iPad';
	}
	if (from === OfficialDataLogic.getCustomSource()) {
		try {
			return new URL(from).host;
		} catch {
			return from;
		}
	}
	return 'the official feed';
};

// When the official character data was last updated, whether the last check worked, and ways to get it
// from somewhere else if the official feed moves or goes away
const OfficialData = () => {
	const [ status, setStatus ] = useState(OfficialDataLogic.getStatus);
	const [ source, setSource ] = useState(OfficialDataLogic.getCustomSource);
	const [ busy, setBusy ] = useState(false);
	const [ message, setMessage ] = useState<{ text: string, error: boolean } | null>(null);

	const finish = (text: string, error: boolean) => {
		setBusy(false);
		setStatus(OfficialDataLogic.getStatus());
		setMessage({ text: text, error: error });
	};

	const checkNow = () => {
		setBusy(true);
		setMessage(null);
		OfficialDataLogic.refresh()
			.then(() => finish('The official data is up to date.', false))
			.catch(e => finish(e instanceof Error ? e.message : String(e), true));
	};

	const importFiles = (files: File[]) => {
		setBusy(true);
		setMessage(null);
		OfficialDataLogic.importFiles(files)
			.then(() => finish('The official data was loaded from your files.', false))
			.catch(e => finish(e instanceof Error ? e.message : String(e), true));
	};

	const saveSource = () => {
		if (OfficialDataLogic.setCustomSource(source)) {
			setSource(OfficialDataLogic.getCustomSource());
			setMessage({ text: source.trim() ? 'Saved. It will be tried first from now on.' : 'Cleared. Only the official feed will be used.', error: false });
		} else {
			setMessage({ text: 'That isn\'t a web address.', error: true });
		}
	};

	const failed = status.lastCheck && !status.lastCheck.ok ? status.lastCheck : null;

	return (
		<div {...stylex.props(styles.group)}>
			<Text type='dimmed'>Official character data</Text>
			<Text>
				{
					status.updatedAt && status.updatedFrom
						? `Updated ${formatTime(status.updatedAt)}, from ${describeSource(status.updatedFrom)}`
						: 'Saved on this iPad'
				}
			</Text>
			{
				failed ?
					<Callout type='warning'>
						The last check for new data, {formatTime(failed.at)}, didn't work{failed.message ? `: ${failed.message}` : ''}. The saved copy is still in use.
					</Callout>
					: null
			}
			<div {...stylex.props(styles.codeRow)}>
				<Button icon={RefreshCw} label='Check Now' disabled={busy} onClick={checkNow} />
				<OfficialDataFilesButton onPick={importFiles} />
			</div>
			{message ? <Text type={message.error ? 'body' : 'dimmed'} error={message.error}>{message.text}</Text> : null}
			<div {...stylex.props(styles.codeRow)}>
				<TextBox value={source} placeholder='Other address (optional)' maxLength={500} enterKeyHint='done' onChange={setSource} onEnter={saveSource} />
				<Button label='Save' disabled={source.trim() === OfficialDataLogic.getCustomSource()} onClick={saveSource} />
			</div>
			<Text type='dimmed'>Tried before the official feed, eg a mirror. It must serve roles.json, jinxes.json and nightsheet.json, and allow requests from other sites.</Text>
		</div>
	);
};

// Turning on a hidden feature with its code word; only a word that names a flag can be added, and any flag that's on can be taken off
const FeatureFlags = () => {
	const { featureFlags, onFeatureFlagsChange } = useSettings();
	const [ word, setWord ] = useState('');
	const match = FeatureFlagLogic.find(word);
	const canAdd = (match !== null) && !featureFlags.includes(match.id);
	const active = FeatureFlagLogic.getActive(featureFlags);

	const add = () => {
		if (canAdd) {
			onFeatureFlagsChange([ ...featureFlags, match.id ]);
			setWord('');
		}
	};

	return (
		<div {...stylex.props(styles.group)}>
			<Text type='dimmed'>Feature flags</Text>
			<div {...stylex.props(styles.codeRow)}>
				<TextBox value={word} placeholder='Code word' maxLength={100} enterKeyHint='done' onChange={setWord} onEnter={add} />
				<Button label='Add' disabled={!canAdd} onClick={add} />
			</div>
			{
				// A flag that's since been removed from the app has no name, but can still be taken off
				featureFlags.map(id => {
					const flag = active.find(f => f.id === id);
					return (
						<div key={id} {...stylex.props(styles.flagRow)}>
							<div {...stylex.props(styles.flagText)}>
								<Text>{flag ? flag.name : id}</Text>
								<Text type='dimmed'>{flag ? flag.description : 'No longer used'}</Text>
							</div>
							<Button type='quiet' icon={X} iconOnly={true} label={`Remove ${flag ? flag.name : id}`} onClick={() => onFeatureFlagsChange(featureFlags.filter(x => x !== id))} />
						</div>
					);
				})
			}
		</div>
	);
};

// Appearance, the sidebar position, phase tint and chimes, the official data, feature flags, and which version this is
export const SettingsPanel = () => {
	const { settings, appearance, onSettingsChange, onAppearanceChange } = useSettings();

	return (
		<div {...stylex.props(styles.panel)}>
			<div {...stylex.props(styles.group)}>
				<Text type='dimmed'>Appearance</Text>
				<Segmented
					label='Appearance'
					block={true}
					options={[ { id: 'auto', label: 'Auto' }, { id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' } ]}
					selectedID={appearance}
					onChange={id => onAppearanceChange(id as Appearance)}
				/>
				<Text type='dimmed'>Auto follows the iPad.</Text>
			</div>
			<div {...stylex.props(styles.group)}>
				<Text type='dimmed'>Sidebar position</Text>
				<Segmented
					label='Sidebar position'
					block={true}
					options={[ { id: 'left', label: 'Left' }, { id: 'right', label: 'Right' } ]}
					selectedID={settings.sidebarPosition}
					onChange={id => {
						if ((id === 'left') || (id === 'right')) {
							onSettingsChange({ ...settings, sidebarPosition: id });
						}
					}}
				/>
			</div>
			<Toggle
				block={true}
				label='Phase tint'
				description='A cool night sky or a warm day behind the circle, so the phase is obvious from across the table'
				checked={settings.phaseTint}
				onChange={value => onSettingsChange({ ...settings, phaseTint: value })}
			/>
			<Toggle
				block={true}
				label='Chimes'
				description='A soft bell at dusk and dawn'
				checked={settings.chimes}
				onChange={value => onSettingsChange({ ...settings, chimes: value })}
			/>
			<OfficialData />
			<FeatureFlags />
			<footer {...stylex.props(styles.footer)}>
				<div {...stylex.props(styles.footerRow)}>
					<Text type='dimmed'><b>Grimwright v{VERSION}</b> created by <b>Andy Aiken</b></Text>
					<ExternalLinkButton url='mailto:andy.aiken@live.co.uk' icon={Mail} />
				</div>
				<div {...stylex.props(styles.footerRow)}>
					<Text type='dimmed'><b>Blood on the Clocktower</b> created by <b>The Pandemonium Institute</b></Text>
					<ExternalLinkButton url='https://www.bloodontheclocktower.com' />
				</div>
				<Divider />
				<img src={ccc} style={{ margin: '0 auto', height: '50px' }} />
			</footer>
		</div>
	);
};
