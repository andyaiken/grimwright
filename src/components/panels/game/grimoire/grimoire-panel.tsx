import * as stylex from '@stylexjs/stylex';
import { Eraser, Glasses, HeartPulse, PenLine, RotateCcw, RotateCw, Shapes, Skull, Users, Vote } from 'lucide-react';
import { type Seat, type SeatReminder, SeatRing } from '../../seat-ring.tsx';
import { palette, radius, space } from '../../../../tokens.stylex.ts';
import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { Button } from '../../../controls/button.tsx';
import type { Character } from '../../../../models/character.ts';
import { CharacterArt } from '../../character-art.tsx';
import { CharacterLogic } from '../../../../logic/character-logic.ts';
import { ClockMechanism } from '../../clock-mechanism/clock-mechanism.tsx';
import { ColourLogic } from '../../../../logic/colour-logic.ts';
import type { DayAction } from '../../../../models/day-action.ts';
import { DayLogic } from '../../../../logic/day-logic.ts';
import type { DayTimer } from '../../../../hooks/use-day-timer.ts';
import { DescriptionLogic } from '../../../../logic/description-logic.ts';
import { DraftLogic } from '../../../../logic/draft-logic.ts';
import type { Game } from '../../../../models/game.ts';
import { GameLogic } from '../../../../logic/game-logic.ts';
import { GrimoireCentre } from './grimoire-centre.tsx';
import type { GrimoireView } from '../../../../logic/grimoire-view-logic.ts';
import { GrimoireViewLogic } from '../../../../logic/grimoire-view-logic.ts';
import { HistoryLogic } from '../../../../logic/history-logic.ts';
import { PhaseType } from '../../../../enums/phase-type.ts';
import type { Player } from '../../../../models/player.ts';
import { PlayerState } from '../../../../enums/player-state.ts';
import { Popover } from '../../../controls/popover.tsx';
import { RoleType } from '../../../../enums/role-type.ts';
import type { SeatPick } from '../../../../models/seat-pick.ts';
import { SectionHeading } from '../../../controls/section-heading.tsx';
import { SetupLogic } from '../../../../logic/setup-logic.ts';
import type { SetupSelection } from '../../../../models/setup-selection.ts';
import clockRing from '../../../../assets/clock-ring.svg';
import { useMemo } from 'react';

interface Props {
	game: Game;
	selectedPlayerID: string | null;
	highlightedPlayerIDs?: string[];
	setupSelection: SetupSelection | null;
	onSetupSelectionChange: (selection: SetupSelection | null) => void;
	onChange: (game: Game) => void;
	onPlayerSelected: (id: string | null) => void;
	// Shows only names
	privacy?: boolean;
	// The gears and timer gauge are only drawn when this is given
	timer?: DayTimer;
	// Only the Storyteller's own grimoire can be turned, not a copy shown to a player
	turnable?: boolean;
	// When it's shown to a player, their seat goes at the bottom, as they see the table
	viewerID?: string | null;
	// While a nomination or vote is running, seat taps go to it rather than selecting the player
	dayAction?: DayAction | null;
	onDayActionChange?: (action: DayAction | null) => void;
	// Ink can be drawn on the circle when this is true; Apple Pencil always draws, a finger only in ink mode
	inkable?: boolean;
	// A seat tapped from the keyboard, by typing its number; n changes with each request
	tapRequest?: { index: number, n: number } | null;
	// The phase tint behind the circle, if any
	tint?: 'night' | 'day' | null;
	// Holding a seat for a moment opens its quick actions
	onSeatLongPress?: (player: Player, x: number, y: number) => void;
	// While a player's night choice is being made, seat taps pick players for it
	seatPick?: SeatPick | null;
	// The view selector is only shown when these are provided
	view?: GrimoireView;
	onViewChange?: (view: GrimoireView) => void;
	// Tapping a bluff or Fabled / Loric token opens its sheet
	onCornerClick?: (corner: 'bluffs' | 'fabled') => void;
}

const rotateClockRing = stylex.keyframes({
	from: { transform: 'rotate(-5.625deg)' },
	to: { transform: 'rotate(354.375deg)' }
});

const styles = stylex.create({
	grimoirePanel: {
		position: 'relative',
		isolation: 'isolate',
		height: '100%',
		width: '100%',
		containerType: 'size',
		borderRadius: radius.xlarge,
		backgroundColor: palette.background,
		color: palette.text
	},
	// The phase tint: a sky behind the circle that fades between night and day over a second and a half
	sky: {
		position: 'absolute',
		inset: 0,
		zIndex: -1,
		borderRadius: radius.xlarge,
		pointerEvents: 'none',
		opacity: 0,
		transition: {
			'default': 'opacity 1500ms ease-in-out',
			'@media (prefers-reduced-motion: reduce)': 'none'
		}
	},
	night: {
		backgroundImage: `radial-gradient(circle at 50% 40%, color-mix(in srgb, #3a4f9e 26%, ${palette.background}), color-mix(in srgb, #0b1238 42%, ${palette.background}))`
	},
	day: {
		backgroundImage: `radial-gradient(circle at 50% 35%, color-mix(in srgb, #ffcf73 24%, ${palette.background}), color-mix(in srgb, #e9d2ae 14%, ${palette.background}))`
	},
	skyShown: {
		opacity: 1
	},
	// The circle has the whole panel, bar a thin margin; the corners and the controls float over the space it leaves.
	// The padding comes off the container's content box, so the circle below sizes itself to what's left
	circleArea: {
		position: 'absolute',
		inset: 0,
		overflow: 'hidden',
		display: 'grid',
		placeItems: 'center',
		padding: space.md,
		containerType: 'size'
	},
	// As large as the panel allows
	playerCircle: {
		position: 'relative',
		width: 'min(100cqw, 100cqh)',
		aspectRatio: '1 / 1'
	},
	artwork: {
		position: 'absolute',
		left: '26%', // The middle of the seat ring, as in seat-ring.tsx
		top: '26%',
		width: '48%',
		height: '48%',
		pointerEvents: 'none',
		transform: 'rotate(-5.625deg)',
		animationName: {
			'default': rotateClockRing,
			'@media (prefers-reduced-motion: reduce)': 'none'
		},
		animationDuration: '600s',
		animationTimingFunction: 'linear',
		animationIterationCount: 'infinite'
	},
	// The bottom row, mirroring the top: the lens at the left, the circle's own controls at the right
	bottom: {
		position: 'absolute',
		// Over the seat ring's own layers (its svg, seat labels and ink), but under a dragged reminder's ghost
		zIndex: 5,
		right: 0,
		bottom: 0,
		left: 0,
		display: 'flex',
		justifyContent: 'space-between',
		alignItems: 'flex-end',
		gap: space.sm,
		padding: space.md,
		// Only the controls themselves take taps; the rest of the row is the circle's
		pointerEvents: 'none'
	},
	bottomGroup: {
		display: 'flex',
		alignItems: 'center',
		gap: space.sm,
		minWidth: 0,
		pointerEvents: 'auto'
	},
	menu: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'stretch',
		gap: space.xxs,
		minWidth: '140px',
		maxHeight: '50vh',
		overflowY: 'auto'
	},
	// The corners float over the circle, independently of its rotation
	tokenCorners: {
		position: 'absolute',
		zIndex: 5,
		top: 0,
		right: 0,
		left: 0,
		display: 'flex',
		alignItems: 'flex-start',
		justifyContent: 'space-between',
		gap: space.sm,
		padding: space.md,
		pointerEvents: 'none'
	},
	tokenGroup: {
		display: 'flex',
		flexWrap: 'wrap',
		gap: space.xs,
		maxWidth: '20%',
		maxHeight: '35cqh',
		overflowY: 'auto',
		pointerEvents: 'auto'
	},
	tokenGroupRight: {
		marginLeft: 'auto',
		justifyContent: 'flex-end'
	},
	tokenCaption: {
		width: '100%'
	},
	token: {
		appearance: 'none',
		margin: 0,
		padding: 0,
		borderWidth: 0,
		borderRadius: '50%',
		fontFamily: 'inherit',
		display: 'grid',
		placeItems: 'center',
		width: 'clamp(28px, 4cqh, 40px)',
		height: 'clamp(28px, 4cqh, 40px)',
		fontSize: 'clamp(10px, 1.5cqh, 15px)',
		color: palette.text,
		fontWeight: '700',
		letterSpacing: '-0.02em',
		pointerEvents: 'auto'
	},
	tokenClickable: {
		cursor: 'pointer',
		outline: {
			'default': 'none',
			':focus-visible': `2px solid ${palette.controlBorderHighlight}`
		}
	}
});

// An icon for each lens; 'characters' is the grimoire as it is, so it keeps the lens button's own icon
const lensIcons: Record<GrimoireView, typeof Glasses> = {
	characters: Glasses,
	alignment: Users,
	role: Shapes,
	drunk: HeartPulse,
	alive: Skull,
	votes: Vote
};

export const GrimoirePanel = (props: Props) => {
	const monograms = useMemo(() => GrimoireViewLogic.getMonograms(props.game), [ props.game ]);
	const getMonogram = (id: string, name: string) => monograms.get(id) ?? CharacterLogic.getMonogram(name);

	const onPlayerClicked = (player: Player) => {
		if (props.seatPick) {
			props.seatPick.onPick(player.id);
			return;
		}

		if (props.dayAction && props.onDayActionChange) {
			const tapped = DayLogic.tapSeat(props.game, props.dayAction, player.id);
			if (tapped.game !== props.game) {
				props.onChange(tapped.game);
			}
			props.onDayActionChange(tapped.action);
			return;
		}

		const result = SetupLogic.selectSeat(props.game, props.setupSelection, player);
		if (result) {
			props.onChange(result.game);
			if (result.clearSelection) {
				props.onSetupSelectionChange(null);
			}
			return;
		}

		props.onPlayerSelected(props.selectedPlayerID === player.id ? null : player.id);
	};

	// Typing a seat number does what tapping the seat would
	const onTapRequest = useEffectEvent(() => {
		const player = props.tapRequest ? props.game.players[ props.tapRequest.index ] : undefined;
		if (player) {
			onPlayerClicked(player);
		}
	});
	useEffect(() => onTapRequest(), [ props.tapRequest?.n ]);

	// The seats where clicking would do something with the current setup selection
	const targetPlayerIDs = SetupLogic.getTargetPlayerIDs(props.game, props.setupSelection);

	const view = props.privacy ? 'characters' : (props.view ?? 'characters');
	const spotlight = !props.privacy && ((props.highlightedPlayerIDs?.length ?? 0) > 0);
	// Sushi Buffet: the seat drafting now
	const draftingID = !props.privacy && (props.game.phase.type === PhaseType.Setup) ? DraftLogic.getCurrentSeat(props.game)?.player.id ?? null : null;

	// Reminders that can be dragged to another seat, by key; only on the live grimoire
	const movable = new Map<string, { ownerID: string, modifierID: string }>();
	const canMove = (props.turnable ?? false) && !props.privacy;

	const seats: Seat[] = props.game.players.map(player => {
		const reminders: SeatReminder[] = GameLogic.getModifiersOnPlayer(props.game, player)
			.map(pm => {
				const owner = pm.player.character;
				const key = `${pm.player.id}-${pm.modifier.id}`;
				if (canMove) {
					movable.set(key, { ownerID: pm.player.id, modifierID: pm.modifier.id });
				}
				return {
					movable: canMove,
					key: key,
					monogram: owner ? getMonogram(owner.id, owner.name) : CharacterLogic.getMonogram(pm.player.name),
					role: owner?.role ?? null,
					character: owner,
					alignment: pm.player.alignment,
					label: DescriptionLogic.getReminderLabel(pm.modifier)
				};
			});
		// Reminders the Storyteller placed that belong to no character (eg making a player drunk)
		GameLogic.getStorytellerModifiersOnPlayer(props.game, player).forEach(m => reminders.push({
			movable: false,
			key: `storyteller-${m.id}`,
			monogram: 'ST',
			role: null,
			label: DescriptionLogic.getReminderLabel(m)
		}));
		const believed = GrimoireViewLogic.getBelieved(props.game, player);
		if (believed) {
			reminders.push({ movable: false, key: 'believed', monogram: getMonogram(believed.id, believed.name), role: believed.role, character: believed, label: `Thinks ${believed.name}` });
		}

		const dayState = DayLogic.getSeatState(props.game, props.dayAction ?? null, player);
		const woken = props.highlightedPlayerIDs?.includes(player.id) ?? false;

		return {
			id: player.id,
			name: player.name,
			// In the buffet modes, a seat shows the type it was dealt until its player picks a character
			character: player.character
				? { name: player.character.name, role: player.character.role, image: CharacterLogic.getImage(player.character, player.alignment) }
				: player.dealtRole ? { name: player.dealtRole, role: player.dealtRole, dealt: true } : null,
			dead: player.state !== PlayerState.Alive,
			ghostVote: player.state === PlayerState.DeadWithGhostVote,
			reminders: reminders,
			badge: GrimoireViewLogic.getBadge(props.game, player, view),
			selected: player.id === props.selectedPlayerID,
			highlighted: woken || dayState.picked || (player.id === draftingID),
			target: targetPlayerIDs.includes(player.id) || (props.seatPick?.pickedIDs.includes(player.id) ?? false),
			// A spotlight: while players are being woken, everyone else dims
			dimmed: !dayState.available || (props.seatPick ? !props.seatPick.availableIDs.includes(player.id) : (spotlight && !woken)),
			hand: dayState.hand
		};
	});

	// The lens menu, opened from the button at the bottom left
	const [ lensOpen, setLensOpen ] = useState(false);
	const closeLens = useCallback(() => setLensOpen(false), []);
	const lensView = GrimoireViewLogic.views.find(v => v.id === view) ?? GrimoireViewLogic.views[ 0 ];
	const lensOn = view !== 'characters';
	// The lens cannot be left open behind a hidden grimoire
	useEffect(() => {
		if (props.privacy) {
			setLensOpen(false);
		}
	}, [ props.privacy ]);

	const [ fingerInk, setFingerInk ] = useState(false);
	const strokes = HistoryLogic.getInk(props.game, props.game.phase);
	const inkable = (props.inkable ?? false) && !props.privacy;

	const link = DayLogic.getLink(props.game, props.dayAction ?? null);
	const indexOf = (id: string) => props.game.players.findIndex(p => p.id === id);

	const viewerIndex = props.viewerID ? props.game.players.findIndex(p => p.id === props.viewerID) : -1;
	const topSeat = viewerIndex >= 0 ? (viewerIndex + Math.round(props.game.players.length / 2)) % props.game.players.length : (props.game.topSeat ?? 0);
	// Kept between 0 and the number of seats, so 'is this seat at the top?' is a simple comparison
	const onTurn = (seat: number) => props.onChange({ ...props.game, topSeat: ((seat % props.game.players.length) + props.game.players.length) % props.game.players.length });
	const turnable = props.turnable ?? false;

	// Like characters, bluffs and Fabled / Loric are hidden while the grimoire is
	const bluffs = props.privacy ? [] : props.game.bluffs;
	const others = props.privacy ? [] : props.game.otherCharacters;
	const othersLabel = others.every(c => c.role === RoleType.Fabled) ? 'Fabled' : (others.every(c => c.role === RoleType.Loric) ? 'Loric' : 'Fabled & Loric');

	const getGroup = (corner: 'bluffs' | 'fabled', label: string, characters: Character[]) => {
		if (characters.length === 0) {
			return null;
		}
		return (
			<div role='group' aria-label={label} {...stylex.props(styles.tokenGroup, corner === 'fabled' && styles.tokenGroupRight)}>
				{characters.map(character => {
					const tokenStyle = {
						backgroundColor: ColourLogic.tint(ColourLogic.roleColour(character.role), 18),
						boxShadow: `inset 0 0 0 2px ${ColourLogic.roleColour(character.role)}`
					};
					const monogram = <CharacterArt character={character} fallback={getMonogram(character.id, character.name)} />;
					return props.onCornerClick ?
						<button
							key={character.id}
							type='button'
							aria-label={character.name}
							title={character.name}
							{...stylex.props(styles.token, styles.tokenClickable)}
							style={tokenStyle}
							onClick={e => {
								e.stopPropagation();
								props.onCornerClick?.(corner);
							}}
						>
							{monogram}
						</button>
						:
						<span key={character.id} role='img' aria-label={character.name} title={character.name} {...stylex.props(styles.token)} style={tokenStyle}>{monogram}</span>;
				})}
				<div {...stylex.props(styles.tokenCaption)}>
					<SectionHeading align={corner === 'fabled' ? 'right' : 'left'} placement='below'>{label}</SectionHeading>
				</div>
			</div>
		);
	};

	return (
		<div {...stylex.props(styles.grimoirePanel)} onClick={() => props.onPlayerSelected(null)}>
			<div aria-hidden='true' {...stylex.props(styles.sky, styles.night, (props.tint === 'night') && styles.skyShown)} />
			<div aria-hidden='true' {...stylex.props(styles.sky, styles.day, (props.tint === 'day') && styles.skyShown)} />
			<div {...stylex.props(styles.circleArea)}>
				<div {...stylex.props(styles.playerCircle)}>
					<SeatRing
						seats={seats}
						topSeat={topSeat}
						privacy={props.privacy}
						centre={
							<>
								{
									props.timer ?
										<>
											<ClockMechanism />
											<img src={clockRing} alt='' {...stylex.props(styles.artwork)} />
											<GrimoireCentre timer={props.timer} />
										</>
										: null
								}
							</>
						}
						link={link ? { from: indexOf(link.fromID), to: indexOf(link.toID) } : null}
						onSeatClick={index => onPlayerClicked(props.game.players[ index ])}
						onTurn={turnable ? onTurn : undefined}
						onSeatLongPress={props.onSeatLongPress && !props.privacy ? (index, x, y) => props.onSeatLongPress?.(props.game.players[ index ], x, y) : undefined}
						onMoveReminder={canMove
							? (key, from, to) => {
								const found = movable.get(key);
								const source = props.game.players[ from ];
								const target = props.game.players[ to ];
								if (found && source && target) {
									const moved = GameLogic.placeModifier(GameLogic.removeModifier(props.game, found.ownerID, found.modifierID, source.id), found.ownerID, found.modifierID, target.id);
									props.onChange(moved);
								}
							}
							: undefined}
						ink={{
							strokes: strokes,
							fingerInk: inkable && fingerInk,
							onStroke: inkable ? stroke => props.onChange(HistoryLogic.addInk(props.game, stroke)) : undefined
						}}
					/>
				</div>
			</div>
			<div {...stylex.props(styles.tokenCorners)}>
				{getGroup('bluffs', 'Bluffs', bluffs)}
				{getGroup('fabled', othersLabel, others)}
			</div>
			{
				(turnable || props.onViewChange || inkable) && !props.privacy ?
					<div {...stylex.props(styles.bottom)} onClick={e => e.stopPropagation()}>
						<div {...stylex.props(styles.bottomGroup)}>
							{
								props.onViewChange ?
									<Popover
										open={lensOpen}
										label='Lens'
										anchor={
											<Button
												type={lensOn ? 'primary' : 'quiet'}
												icon={lensIcons[ view ]}
												label={lensOn ? lensView.label : ''}
												description={lensOn ? `The ${lensView.label} lens; tap for Info` : 'Choose a lens'}
												onClick={() => {
													// A tap while a lens is on puts the seats back to Info, rather than opening the menu again
													if (lensOn) {
														setLensOpen(false);
														props.onViewChange?.('characters');
													} else {
														setLensOpen(value => !value);
													}
												}}
											/>
										}
										onClose={closeLens}
									>
										<div {...stylex.props(styles.menu)}>
											{
												GrimoireViewLogic.views
													.filter(v => v.id !== 'characters')
													.map(v => (
														<Button
															key={v.id}
															type='quiet'
															icon={lensIcons[ v.id ]}
															label={v.label}
															block={true}
															alignStart={true}
															onClick={() => {
																setLensOpen(false);
																props.onViewChange?.(v.id);
															}}
														/>
													))
											}
										</div>
									</Popover>
									: null
							}
						</div>
						<div {...stylex.props(styles.bottomGroup)}>
							{turnable ? <Button type='quiet' icon={RotateCcw} iconOnly={true} label='Turn the circle anticlockwise' disabled={props.game.players.length < 2} onClick={() => onTurn(topSeat + 1)} /> : null}
							{turnable ? <Button type='quiet' icon={RotateCw} iconOnly={true} label='Turn the circle clockwise' disabled={props.game.players.length < 2} onClick={() => onTurn(topSeat - 1)} /> : null}
							{
								inkable ?
									<>
										<Button
											type={fingerInk ? 'primary' : 'quiet'}
											icon={PenLine}
											iconOnly={true}
											label={fingerInk ? 'Stop drawing with a finger' : 'Draw with a finger (Apple Pencil always draws)'}
											onClick={() => setFingerInk(value => !value)}
										/>
										{strokes.length > 0 ? <Button type='quiet' icon={Eraser} iconOnly={true} label={'Clear this phase\'s ink'} onClick={() => props.onChange(HistoryLogic.clearInk(props.game))} /> : null}
									</>
									: null
							}
						</div>
					</div>
					: null
			}
		</div>
	);
};
