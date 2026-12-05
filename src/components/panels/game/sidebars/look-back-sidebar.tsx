import * as stylex from '@stylexjs/stylex';
import type { Game, PhaseSnapshot } from '../../../../models/game';
import { History, X } from 'lucide-react';
import { font, palette, radius, space } from '../../../../tokens.stylex';
import { Button } from '../../../controls/button';
import { Callout } from '../../../controls/callout';
import { HistoryLogic } from '../../../../logic/history-logic';
import { PhaseLogic } from '../../../../logic/phase-logic';
import { PhaseType } from '../../../../enums/phase-type';
import { Text } from '../../../controls/text';
import { Utility } from '../../../../utils/utility';

interface Props {
	game: Game;
	snapshot: PhaseSnapshot;
	onClose: () => void;
}

const styles = stylex.create({
	panel: {
		height: '100%',
		display: 'flex',
		flexDirection: 'column',
		overflow: 'hidden',
		borderRadius: radius.large,
		backgroundColor: palette.backgroundDark
	},
	header: {
		display: 'flex',
		alignItems: 'center',
		gap: space.md,
		padding: `${space.sm} ${space.sm} ${space.sm} ${space.lg}`,
		borderBottomWidth: '1px',
		borderBottomStyle: 'solid',
		borderBottomColor: palette.controlBorder
	},
	title: {
		flex: '1 1 auto'
	},
	body: {
		flex: '1 1 0',
		overflowY: 'auto',
		padding: space.md,
		display: 'flex',
		flexDirection: 'column',
		gap: space.lg
	},
	list: {
		margin: 0,
		padding: 0,
		listStyle: 'none',
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm
	},
	entry: {
		display: 'flex',
		gap: space.md,
		alignItems: 'baseline',
		padding: `${space.sm} ${space.md}`,
		borderRadius: radius.medium,
		backgroundColor: palette.controlFace,
		fontSize: font.md
	},
	time: {
		flex: '0 0 auto',
		fontSize: font.xs,
		color: palette.textDimmed,
		fontVariantNumeric: 'tabular-nums'
	}
});

// A past phase: what happened in it, beside the circle as it stood when it ended
export const LookBackSidebar = (props: Props) => {
	const phase = props.snapshot.phase;
	const events = HistoryLogic.getEvents(props.game, phase);
	const records = phase.type === PhaseType.Night ? HistoryLogic.getNightRecords(props.game, phase.number) : [];

	return (
		<div {...stylex.props(styles.panel)} role='region' aria-label={`Looking back at ${PhaseLogic.getLabel(phase)}`}>
			<div {...stylex.props(styles.header)}>
				<History size={22} aria-hidden='true' />
				<div {...stylex.props(styles.title)}>
					<Text type='h2'>{PhaseLogic.getLabel(phase)}</Text>
					<Text type='dimmed'>Looking back</Text>
				</div>
				<Button type='quiet' icon={X} iconOnly={true} label='Back to now' onClick={props.onClose} />
			</div>
			<div {...stylex.props(styles.body)}>
				<Callout>The circle shows how things stood at the end of {PhaseLogic.getLabel(phase)}. Nothing can be changed while looking back.</Callout>
				{
					records.length > 0 ?
						<>
							<Text type='h3'>Wakes</Text>
							<ul {...stylex.props(styles.list)}>
								{records.map((r, n) => <li key={n} {...stylex.props(styles.entry)}>{r}</li>)}
							</ul>
						</>
						: null
				}
				<Text type='h3'>Events</Text>
				{
					events.length > 0 ?
						<ul {...stylex.props(styles.list)}>
							{
								events.map(e => (
									<li key={e.id} {...stylex.props(styles.entry)}>
										<span {...stylex.props(styles.time)}>{Utility.formatTime(e.timestamp)}</span>
										<span>{e.text}</span>
									</li>
								))
							}
						</ul>
						: <Text type='dimmed'>Nothing was logged in this phase.</Text>
				}
				<div>
					<Button type='primary' label='Back To Now' onClick={props.onClose} />
				</div>
			</div>
		</div>
	);
};
