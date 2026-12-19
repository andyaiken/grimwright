import * as stylex from '@stylexjs/stylex';
import { font, palette, space } from '../../../tokens.stylex';
import { useMemo, useState } from 'react';
import { Button } from '../../controls/button';
import { Callout } from '../../controls/callout';
import { CharacterLogic } from '../../../logic/character-logic';
import { Chips } from '../../controls/chips';
import { CircleCheck } from 'lucide-react';
import type { Script } from '../../../models/script';
import { ScriptCheckLogic } from '../../../logic/script-check-logic';
import type { ScriptFinding } from '../../../models/script-advice';
import { ScriptType } from '../../../enums/script-type';
import { SectionHeading } from '../../controls/section-heading';
import { Text } from '../../controls/text';

interface Props {
	script: Script;
	// Adds a suggested character to the script; leave out for a script that can't be edited
	onAdd?: (characterID: string) => void;
}

// How many suggestions a finding shows before the rest are asked for
const suggestionLimit = 8;

const styles = stylex.create({
	panel: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.xl
	},
	group: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm
	},
	finding: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.xs
	},
	title: {
		fontSize: font.base,
		fontWeight: '600',
		lineHeight: 1.3,
		color: palette.textHeader
	},
	text: {
		fontSize: font.md,
		lineHeight: 1.4
	},
	names: {
		fontSize: font.sm,
		lineHeight: 1.4,
		color: palette.textDimmed
	},
	suggestions: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-start',
		gap: space.xs,
		marginTop: space.xs
	},
	// What to expect is a description, not something to act on, so it's set plainly
	plain: {
		padding: `${space.xs} ${space.md}`
	},
	clear: {
		display: 'flex',
		alignItems: 'center',
		gap: space.sm,
		padding: `0 ${space.md}`,
		color: palette.ok,
		fontSize: font.md,
		fontWeight: '600'
	}
});

const Finding = (props: { finding: ScriptFinding, onAdd?: (characterID: string) => void }) => {
	const [ showAll, setShowAll ] = useState<boolean>(false);
	const f = props.finding;
	const names = f.characterIDs.map(CharacterLogic.getName);
	const suggestions = f.suggestionIDs.map(id => CharacterLogic.getCharacters().find(c => c.id === id)).filter(c => c !== undefined);
	const shown = showAll ? suggestions : suggestions.slice(0, suggestionLimit);

	return (
		<div {...stylex.props(styles.finding)}>
			<div {...stylex.props(styles.title)}>{f.title}</div>
			<div {...stylex.props(styles.text)}>{f.text}</div>
			{/* The title and text of some findings already name everyone; the list is for those that don't */}
			{(f.kind === 'expect') || (names.length > 3) ? <div {...stylex.props(styles.names)}>{names.join(', ')}</div> : null}
			{
				props.onAdd && (suggestions.length > 0) ?
					<div {...stylex.props(styles.suggestions)}>
						<Text type='label'>{suggestions.length === 1 ? 'Tap to add' : 'Tap one to add it'}</Text>
						<Chips
							options={shown.map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
							selectedIDs={[]}
							onToggle={id => props.onAdd?.(id)}
						/>
						{
							suggestions.length > suggestionLimit ?
								<Button type='quiet' label={showAll ? 'Show Fewer' : `Show ${suggestions.length - suggestionLimit} More`} onClick={() => setShowAll(!showAll)} />
								: null
						}
					</div>
					: null
			}
		</div>
	);
};

// What the script checker makes of a script: problems, warnings, things worth knowing, and what games on it will be like
export const ScriptCheckPanel = (props: Props) => {
	const findings = useMemo(() => ScriptCheckLogic.check(props.script), [ props.script ]);
	const groups = ScriptCheckLogic.getGroups(findings);

	if (findings.length === 0) {
		return <Text type='dimmed'>Add some characters, and the script is checked as you go.</Text>;
	}

	return (
		<div {...stylex.props(styles.panel)}>
			{
				ScriptCheckLogic.countConcerns(findings) === 0 ?
					<div {...stylex.props(styles.clear)}>
						<CircleCheck size={20} aria-hidden='true' />
						No problems found
					</div>
					: null
			}
			{
				groups.map(group => (
					<section key={group.kind} {...stylex.props(styles.group)}>
						<SectionHeading note={group.kind === 'expect' ? null : `${group.findings.length}`}>{group.label}</SectionHeading>
						{
							group.findings.map(f => group.kind === 'expect'
								? <div key={f.id} {...stylex.props(styles.plain)}><Finding finding={f} /></div>
								: (
									<Callout key={f.id} type={group.kind === 'problem' ? 'error' : group.kind === 'warning' ? 'warning' : 'information'}>
										<Finding finding={f} onAdd={props.onAdd} />
									</Callout>
								))
						}
					</section>
				))
			}
			{
				props.script.type === ScriptType.Teensy ?
					<Text type='dimmed'>A Teensyville script is too small to cover everything a full script should, so it's only checked for what it needs to work.</Text>
					: null
			}
		</div>
	);
};
