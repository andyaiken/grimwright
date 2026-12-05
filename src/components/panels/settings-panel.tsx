import * as stylex from '@stylexjs/stylex';
import { type Appearance, useSettings } from '../../context/settings-context';
import { palette, space } from '../../tokens.stylex';
import { Divider } from '../controls/divider';
import { ExternalLinkButton } from '../controls/external-link-button';
import { Mail } from 'lucide-react';
import { Segmented } from '../controls/segmented';
import { Text } from '../controls/text';
import { Toggle } from '../controls/toggle';
import ccc from '../../assets/ccc.png';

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

// Appearance, the sidebar position, phase tint, chimes and hand-over screen, and which version this is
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
			<Toggle
				block={true}
				label='Hand-over screen'
				description='Reveals start with ‘Hand the iPad to …’ and end with a cover, so you never have to look at the screen'
				checked={settings.handOver}
				onChange={value => onSettingsChange({ ...settings, handOver: value })}
			/>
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
