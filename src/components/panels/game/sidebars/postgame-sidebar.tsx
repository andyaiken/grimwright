import * as stylex from '@stylexjs/stylex';
import { ChevronLeft, ChevronRight, Flag, Repeat, RotateCcw } from 'lucide-react';
import { NIGHT_COMMAND_EVENT, type NightCommand } from '../../../../hooks/use-shortcuts';
import { font, palette, radius, space } from '../../../../tokens.stylex';
import { useEffect, useEffectEvent } from 'react';
import { AlignmentType } from '../../../../enums/alignment-type';
import { Button } from '../../../controls/button';
import { ConfirmButton } from '../../../controls/confirm-button';
import { DebriefLogic } from '../../../../logic/debrief-logic';
import type { Game } from '../../../../models/game';
import { PhaseLogic } from '../../../../logic/phase-logic';
import { PhaseType } from '../../../../enums/phase-type';
import { Segmented } from '../../../controls/segmented';
import { Text } from '../../../controls/text';

interface Props {
	game: Game;
	stepIndex: number;
	onStepChange: (index: number) => void;
	// The players picked out on the circle, from tapping a line
	highlightedPlayerIDs: string[];
	onHighlightPlayersChange: (playerIDs: string[]) => void;
	onChange: (game: Game) => void;
	onEndGame: () => void;
	onPlayAgain: () => void;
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
		flexDirection: 'column',
		gap: space.sm,
		padding: space.md,
		borderBottomWidth: '1px',
		borderBottomStyle: 'solid',
		borderBottomColor: palette.controlBorder
	},
	title: {
		display: 'flex',
		alignItems: 'center',
		gap: space.md
	},
	stepper: {
		display: 'flex',
		alignItems: 'center',
		gap: space.sm
	},
	stepLabel: {
		flex: '1 1 auto',
		minWidth: 0,
		textAlign: 'center'
	},
	body: {
		flex: '1 1 0',
		overflowY: 'auto',
		padding: space.md,
		display: 'flex',
		flexDirection: 'column',
		gap: space.lg
	},
	section: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm
	},
	list: {
		margin: 0,
		padding: 0,
		listStyle: 'none',
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm
	},
	// Each line can be tapped to pick out its players on the circle
	entry: {
		width: '100%',
		display: 'flex',
		flexDirection: 'column',
		gap: space.xxs,
		padding: `${space.sm} ${space.md}`,
		borderRadius: radius.medium,
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: 'transparent',
		backgroundColor: palette.controlFace,
		color: palette.text,
		fontSize: font.md,
		fontFamily: 'inherit',
		textAlign: 'left',
		cursor: 'pointer'
	},
	entrySelected: {
		borderColor: palette.controlBorderSelected
	},
	note: {
		fontSize: font.sm,
		color: palette.textDimmed
	},
	footer: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm,
		padding: space.md,
		borderTopWidth: '1px',
		borderTopStyle: 'solid',
		borderTopColor: palette.controlBorder
	}
});

const getShortLabel = (type: PhaseType, number: number) => {
	switch (type) {
		case PhaseType.Night:
			return `N${number}`;
		case PhaseType.Day:
			return `D${number}`;
		default:
			return type;
	}
};

// After the game: who won, and a step through each phase, with the circle showing how things stood
export const PostgameSidebar = (props: Props) => {
	const steps = DebriefLogic.getSteps(props.game);
	const index = Math.min(Math.max(props.stepIndex, 0), Math.max(steps.length - 1, 0));
	const step = steps[ index ] ?? null;
	const sections = DebriefLogic.getCommentary(props.game, index);
	const highlightKey = props.highlightedPlayerIDs.join(',');

	const goTo = (n: number) => {
		if ((n >= 0) && (n < steps.length)) {
			props.onStepChange(n);
			props.onHighlightPlayersChange([]);
		}
	};

	// The arrow keys step through the game, as they step through a night
	const onCommand = useEffectEvent((command: NightCommand) => {
		if (command === 'next') {
			goTo(index + 1);
		} else if (command === 'previous') {
			goTo(index - 1);
		}
	});
	useEffect(() => {
		const listener = (e: Event) => onCommand((e as CustomEvent<NightCommand>).detail);
		window.addEventListener(NIGHT_COMMAND_EVENT, listener);
		return () => window.removeEventListener(NIGHT_COMMAND_EVENT, listener);
	}, []);

	return (
		<div {...stylex.props(styles.panel)} role='region' aria-label='Game over'>
			<div {...stylex.props(styles.header)}>
				<div {...stylex.props(styles.title)}>
					<Flag size={22} aria-hidden='true' />
					<Text type='h2'>{DebriefLogic.getWinnerLabel(props.game.result?.winner ?? null)}</Text>
				</div>
				<Segmented
					label='Winner'
					block={true}
					options={[ { id: AlignmentType.Good, label: 'Good' }, { id: AlignmentType.Evil, label: 'Evil' } ]}
					selectedID={props.game.result?.winner ?? null}
					onChange={id => props.onChange(DebriefLogic.setWinner(props.game, id as AlignmentType))}
				/>
			</div>
			{
				step ?
					<>
						<div {...stylex.props(styles.header)}>
							<div {...stylex.props(styles.stepper)}>
								<Button type='quiet' icon={ChevronLeft} iconOnly={true} label='Previous phase' disabled={index === 0} onClick={() => goTo(index - 1)} />
								<div {...stylex.props(styles.stepLabel)}>
									<Text type='h3'>{DebriefLogic.getStepLabel(step)}</Text>
									<Text type='dimmed'>{index + 1} of {steps.length}</Text>
								</div>
								<Button type='quiet' icon={ChevronRight} iconOnly={true} label='Next phase' disabled={index === steps.length - 1} onClick={() => goTo(index + 1)} />
							</div>
							<Segmented
								label='Phase'
								overflow='scroll'
								options={steps.map((s, n) => ({ id: `${n}`, label: getShortLabel(s.phase.type, s.phase.number) }))}
								selectedID={`${index}`}
								onChange={id => goTo(Number(id))}
							/>
						</div>
						{/* Keyed so each step starts scrolled to the top */}
						<div key={index} {...stylex.props(styles.body)}>
							{
								sections.map(section => (
									<div key={section.heading} {...stylex.props(styles.section)}>
										<Text type='label'>{section.heading}</Text>
										<ul {...stylex.props(styles.list)}>
											{
												section.lines.map((l, n) => {
													const key = l.playerIDs.join(',');
													const selected = (key !== '') && (key === highlightKey);
													return (
														<li key={n}>
															<button
																type='button'
																aria-pressed={selected}
																{...stylex.props(styles.entry, selected && styles.entrySelected)}
																onClick={() => props.onHighlightPlayersChange(selected ? [] : l.playerIDs)}
															>
																<span>{l.text}</span>
																{l.note ? <span {...stylex.props(styles.note)}>{l.note}</span> : null}
															</button>
														</li>
													);
												})
											}
										</ul>
									</div>
								))
							}
							{sections.length === 0 ? <Text type='dimmed'>Nothing was recorded in this phase.</Text> : null}
							{step.phase.type !== PhaseType.Setup ? <Text type='dimmed'>The circle shows how things stood at the end of {DebriefLogic.getStepLabel(step)}, so drunkenness and poison are as they were then.</Text> : null}
						</div>
					</>
					:
					<div {...stylex.props(styles.body)}>
						<Text type='dimmed'>This game was saved before Grimwright kept a record of each phase, so there's nothing to step through.</Text>
					</div>
			}
			<div {...stylex.props(styles.footer)}>
				<Button icon={RotateCcw} block={true} label={props.game.result ? `Back to ${PhaseLogic.getLabel(props.game.result.endedIn)}` : 'Back to the game'} onClick={() => props.onChange(DebriefLogic.resumeGame(props.game))} />
				<Button icon={Repeat} block={true} label='Play again with these players' onClick={props.onPlayAgain} />
				<ConfirmButton type='primary' block={true} label='End Game' confirmLabel='End the game' message='This closes the game and goes back to the home screen. It can be undone.' onConfirm={props.onEndGame} />
			</div>
		</div>
	);
};
