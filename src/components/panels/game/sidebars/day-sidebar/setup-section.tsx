import * as stylex from '@stylexjs/stylex';
import { ChevronRight, Dices, Drama, ListChecks, type LucideIcon, Tags, Undo2, UserPen, View } from 'lucide-react';
import { Fragment, useState } from 'react';
import { NightRail, type RailItem } from '../night-sidebar/night-rail.tsx';
import { palette, radius, space } from '../../../../../tokens.stylex.ts';
import { BuffetLogic } from '../../../../../logic/buffet-logic.ts';
import { Button } from '../../../../controls/button.tsx';
import { Callout } from '../../../../controls/callout.tsx';
import { CharacterLogic } from '../../../../../logic/character-logic.ts';
import { Chips } from '../../../../controls/chips.tsx';
import { CompactCharacterPanel } from '../../../compact-character-panel.tsx';
import { DraftPanel } from './draft-panel.tsx';
import { Expander } from '../../../../controls/expander.tsx';
import type { Game } from '../../../../../models/game.ts';
import { GameLogic } from '../../../../../logic/game-logic.ts';
import { GameMode } from '../../../../../enums/game-mode.ts';
import { ListPickerLabel } from '../../../../controls/list-picker-label.tsx';
import { ModifierPanel } from '../../../modifier/modifier-panel.tsx';
import { PassDrawOverlay } from '../../../reveal/reveal-overlay/pass-draw-overlay.tsx';
import { PhaseLogic } from '../../../../../logic/phase-logic.ts';
import { PhaseType } from '../../../../../enums/phase-type.ts';
import { PickerButton } from '../../../../controls/picker-button.tsx';
import { SeatingLogic } from '../../../../../logic/seating-logic.ts';
import { SetupLogic } from '../../../../../logic/setup-logic.ts';
import type { SetupSelection } from '../../../../../models/setup-selection.ts';
import { Spacer } from '../../../../controls/spacer.tsx';
import { TargetOutline } from '../../../../controls/target-outline.tsx';
import { Text } from '../../../../controls/text.tsx';
import { TextBox } from '../../../../controls/textbox.tsx';
import { WhalePickOverlay } from '../../../reveal/reveal-overlay/whale-pick-overlay.tsx';
import { createPortal } from 'react-dom';

interface Props {
	game: Game;
	setupSelection: SetupSelection | null;
	onSetupSelectionChange: (selection: SetupSelection | null) => void;
	onChange: (game: Game) => void;
}

const styles = stylex.create({
	setup: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.md
	},
	characters: {
		display: 'grid',
		gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
		gap: space.xs
	},
	// A modifier waiting to be placed on a seat during setup
	modifierCard: {
		padding: `${space.md} ${space.md}`,
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: palette.controlBorder,
		borderRadius: radius.medium,
		backgroundColor: palette.controlFace
	},
	reminderRow: {
		display: 'grid',
		gridTemplateRows: '1fr',
		opacity: 1,
		transition: {
			'default': 'opacity 180ms ease, grid-template-rows 250ms ease 120ms',
			'@media (prefers-reduced-motion: reduce)': 'none'
		}
	},
	reminderRowDone: {
		gridTemplateRows: '0fr',
		opacity: 0
	},
	reminderInner: {
		minHeight: 0,
		overflow: 'hidden'
	},
	reminderContent: {
		paddingBottom: space.md
	},
	// The seats in a buffet mode, one row each: the player, the type they were dealt, and what they picked
	pickPlayer: {
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0
	},
	picks: {
		display: 'grid',
		gridTemplateColumns: 'minmax(0, 1fr) auto auto',
		alignItems: 'center',
		gap: space.sm
	}
});

type Step = 'names' | 'characters' | 'reminders';

const steps: { id: Step, title: string, icon: LucideIcon }[] = [
	{ id: 'names', title: 'Player Names', icon: UserPen },
	{ id: 'characters', title: 'Assign Characters', icon: Drama },
	{ id: 'reminders', title: 'Add Reminders', icon: Tags }
];

// Naming the players, seating the bag and placing setup reminders, as three steps on a rail; Begin Game is in the panel's footer
export const SetupSection = (props: Props) => {
	const players = props.game.players;
	const named = players.filter(p => !SetupLogic.isDefaultName(p.name)).length;
	const mods = SetupLogic.getSetupModifiers(props.game);
	const unplaced = SetupLogic.getUnplacedModifiers(props.game).length;
	// Optional reminders don't hold up the game, but the step shouldn't claim they're all placed
	const optionalOpen = mods.filter(m => (m.modifier.data.setup === 'optional') && !SetupLogic.isModifierPlaced(m.modifier)).length;
	// In the buffet modes there's no bag: each seat was dealt a type, and the player picks a character of it
	const buffet = GameLogic.isBuffet(props.game.mode);
	const whale = props.game.mode === GameMode.WhaleBuffet;
	const sushi = props.game.mode === GameMode.SushiBuffet;
	const uncast = SetupLogic.getUncastPlayers(props.game).length;
	const seated = (props.game.bag.length === 0) && (uncast === 0);

	const done: Record<Step, boolean> = {
		names: named === players.length,
		characters: seated,
		reminders: seated && SetupLogic.isSetupComplete(props.game)
	};

	// Opens on the first step that isn't done yet, then stays where the Storyteller puts it
	const [ step, setStep ] = useState<Step>(() => steps.find(s => !done[ s.id ])?.id ?? 'reminders');
	// Whale Buffet: the seat whose type and choices are on screen for its player
	const [ showingID, setShowingID ] = useState<string | null>(null);
	// Standard games: the bag is going round the table on the iPad
	const [ passing, setPassing ] = useState<boolean>(false);

	if (props.game.phase.type !== PhaseType.Setup) {
		return null;
	}

	const goTo = (id: Step) => {
		// A character or reminder picked on one step means nothing on another
		props.onSetupSelectionChange(null);
		setStep(id);
	};

	const details: Record<Step, string> = {
		names: done.names ? 'All named' : `${named} of ${players.length}`,
		characters: buffet
			? (done.characters ? (sushi ? 'All drafted' : 'All picked') : `${uncast} to ${sushi ? 'draft' : 'pick'}`)
			: (done.characters ? 'All seated' : `${props.game.bag.length} to seat`),
		reminders: done.reminders ? (mods.length === 0 ? 'None needed' : (optionalOpen > 0 ? `${optionalOpen} optional` : 'All placed')) : (!seated ? (buffet ? (sushi ? 'After drafting' : 'After picking') : 'After seating') : `${unplaced} to place`)
	};

	const getTitle = (id: Step) => {
		if ((id === 'characters') && buffet) {
			return sushi ? 'Draft' : 'Record Picks';
		}
		return steps.find(s => s.id === id)?.title ?? '';
	};

	const railItems: RailItem[] = steps.map(s => ({
		id: s.id,
		monogram: null,
		icon: s.icon,
		role: null,
		title: getTitle(s.id),
		detail: details[ s.id ],
		complete: done[ s.id ]
	}));

	const next = steps[ steps.findIndex(s => s.id === step) + 1 ];
	const nextButton = next ? <Button type={done[ step ] && !done.reminders ? 'primary' : 'default'} label={`Next: ${getTitle(next.id)}`} trailingIcon={ChevronRight} onClick={() => goTo(next.id)} /> : null;

	const getNames = () => {
		const duplicates = SetupLogic.getDuplicateNames(props.game);

		// Return moves on to the next seat clockwise, so names can be typed straight round the table
		const focusSeat = (index: number) => {
			const field = document.getElementById(`player-name-${index}`);
			if (field) {
				field.focus();
			} else if (document.activeElement instanceof HTMLElement) {
				document.activeElement.blur();
			}
		};

		return (
			<>
				<Text>Name the players in seating order, clockwise from seat 1. Return moves to the next seat.</Text>
				{
					players.map((player, index) => (
						<TextBox
							key={player.id}
							id={`player-name-${index}`}
							value={SetupLogic.isDefaultName(player.name) ? '' : player.name}
							placeholder={`Seat ${index + 1}`}
							maxLength={30}
							enterKeyHint={index < players.length - 1 ? 'next' : 'done'}
							onChange={name => props.onChange(PhaseLogic.setPlayerName(props.game, player.id, name.trim() === '' ? `Seat ${index + 1}` : name))}
							onEnter={() => focusSeat(index + 1)}
						/>
					))
				}
				{duplicates.map(name => <Callout key={name} type='warning'>More than one player is called {name}.</Callout>)}
			</>
		);
	};

	// Whale Buffet: who has been asked to reconsider, characters picked more than once, and bluffs that have been picked
	const getWhaleChecks = () => {
		const reconsidered = props.game.reconsidered;
		const duplicates = BuffetLogic.getDuplicates(props.game);
		// Bluffs are only checked once every pick is in, as a pick can still change until then
		const bluffsInPlay = uncast === 0 ? BuffetLogic.getBluffsInPlay(props.game) : [];

		return (
			<>
				{
					duplicates.map(({ character, players: pickers }) => (
						<Callout key={character.id} type='warning'>
							<Spacer>
								<Text>{character.name} has been picked by {pickers.map(p => p.name).join(' and ')}: one or more of the extras might be drunk.</Text>
								<Text type='dimmed'>Tap the players who are drunk.</Text>
								<Chips
									options={pickers.map(p => ({ id: p.id, label: p.name }))}
									selectedIDs={pickers.filter(p => BuffetLogic.isStorytellerDrunk(props.game, p.id)).map(p => p.id)}
									onToggle={id => props.onChange(BuffetLogic.setStorytellerDrunk(props.game, id, !BuffetLogic.isStorytellerDrunk(props.game, id)))}
								/>
							</Spacer>
						</Callout>
					))
				}
				{
					bluffsInPlay.map(bluff => (
						<Callout key={bluff.id} type='warning'>
							<Spacer>
								<Text>{bluff.name} is a bluff, but {BuffetLogic.getPickedBy(props.game, bluff.id).map(p => p.name).join(' and ')} picked it.</Text>
								<div>
									<Button icon={Dices} label={`Redraw ${bluff.name}`} onClick={() => props.onChange(BuffetLogic.redrawBluff(props.game, bluff.id))} />
								</div>
							</Spacer>
						</Callout>
					))
				}
				{
					reconsidered.length > 0 ?
						<Spacer>
							<Text type='h3'>Reconsidered</Text>
							<Text type='dimmed'>Evil learns these characters on Night 1. Tap one to keep it from them.</Text>
							<Chips
								options={reconsidered.map(id => CharacterLogic.getCharacters().find(c => c.id === id)).filter(c => c !== undefined).map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
								selectedIDs={reconsidered}
								onToggle={id => props.onChange(BuffetLogic.removeReconsidered(props.game, id))}
							/>
						</Spacer>
						: null
				}
			</>
		);
	};

	// Each seat's dealt type, which the Storyteller can change, and the character its player picked
	// Players are already sitting down, so a seating rule that isn't met (eg the Marionette next to the Demon) is only a warning
	const getPicks = () => {
		const seatingProblems = SeatingLogic.getProblems(props.game);

		return (
			<>
				{
					seatingProblems.map(problem => (
						<Callout key={`${problem.character.id}-${problem.text}`} type='warning'>
							Seating isn&apos;t met: {problem.character.name}: {problem.text}
						</Callout>
					))
				}
				<Text>Record the character each player picks, from the type their seat was dealt{whale ? ', or show them the iPad to pick for themselves' : ''}. To change a seat&apos;s type, edit the player.</Text>
				<Text type='dimmed'>{SetupLogic.countDealtRoles(props.game).map(({ role, count }) => `${count} ${count === 1 ? role : CharacterLogic.getPlural(role)}`).join(', ')}</Text>
				<div {...stylex.props(styles.picks)}>
					{
						players.map(player => {
							const options = SetupLogic.getPickOptions(props.game, player);
							return (
								<Fragment key={player.id}>
									<div {...stylex.props(styles.pickPlayer)}>
										<Text>{player.name}</Text>
										<Text type='dimmed'>{player.dealtRole ?? 'No type'}</Text>
									</div>
									{
										player.character ?
											<>
												<Text>{player.character.name}</Text>
												<Button
													type='quiet'
													icon={Undo2}
													label='Redo'
													description={`Ask ${player.name} to reconsider the ${player.character.name}`}
													onClick={() => props.onChange(BuffetLogic.askToReconsider(props.game, player.id))}
												/>
											</>
											:
											<>
												<Button
													type='quiet'
													icon={View}
													label='Show'
													description={`Show ${player.name} their type and let them pick`}
													disabled={options.length === 0}
													onClick={() => setShowingID(player.id)}
												/>
												<PickerButton
													type='quiet'
													icon={ListChecks}
													label='Record'
													description={`Record ${player.name}'s pick`}
													title={`${player.name} picks`}
													layout='compact-grid'
													options={options.map(c => {
														// Two players can pick the same character, so one that's taken is still offered, but says who has it
														const others = BuffetLogic.getPickedBy(props.game, c.id).filter(p => p.id !== player.id);
														return { id: c.id, label: others.length > 0 ? <ListPickerLabel title={c.name} subtitle={`Picked by ${others.map(p => p.name).join(', ')}`} /> : c.name };
													})}
													selectedID={null}
													disabled={options.length === 0}
													onChange={id => props.onChange(SetupLogic.pickCharacter(props.game, player.id, id))}
												/>
											</>
									}
								</Fragment>
							);
						})
					}
				</div>
				{uncast === 0 ? <Callout type='information'>Every player has a character.</Callout> : null}
				{whale ? getWhaleChecks() : null}
				{
					showingID ?
						createPortal(<WhalePickOverlay game={props.game} playerID={showingID} onChange={props.onChange} onClose={() => setShowingID(null)} />, document.body)
						: null
				}
			</>
		);
	};

	const getCharacters = () => {
		if (sushi) {
			return <DraftPanel game={props.game} onChange={props.onChange} />;
		}
		if (buffet) {
			return getPicks();
		}
		const seatingProblems = SeatingLogic.getProblems(props.game);
		const seatingGuided = (props.game.bag.length > 0) && (props.setupSelection?.type === 'character')
			&& (SeatingLogic.getSuggestedPlayerIDs(props.game, props.setupSelection.characterID) !== null);

		return (
			<>
				{
					seatingProblems.map(problem => (
						<Callout key={`${problem.character.id}-${problem.text}`} type='warning'>
							Seating can't be met: {problem.character.name}: {problem.text}
						</Callout>
					))
				}
				{
					props.game.bag.length > 0 ?
						<>
							<Text>Tap a character, then tap a player's seat.</Text>
							<Button
								label='Assign Remaining Characters Randomly'
								onClick={() => {
									props.onSetupSelectionChange(null);
									props.onChange(SetupLogic.finishSeating(props.game, SeatingLogic.assignRandomly(props.game)));
								}}
							/>
							<Button
								label='Pass The iPad To Draw'
								onClick={() => {
									props.onSetupSelectionChange(null);
									setPassing(true);
								}}
							/>
							<Text type='dimmed'>Each player without a character draws one in turn, and only they see it.</Text>
							{seatingGuided ? <Text type='dimmed'>Outlined seats keep the seating modifiers possible.</Text> : null}
							<div {...stylex.props(styles.characters)}>
								{props.game.bag.filter((c, n, all) => all.findIndex(x => x.id === c.id) === n).map(character => {
									const selected = props.setupSelection?.type === 'character'
										&& props.setupSelection.characterID === character.id;
									// Copies of the same character share a card (eg Village Idiots), which says how many are left to seat
									const copies = props.game.bag.filter(c => c.id === character.id).length;
									return (
										<TargetOutline
											key={character.id}
											clickable={true}
											outlined={selected}
											onClick={() => props.onSetupSelectionChange(selected
												? null
												: {
													type: 'character',
													characterID: character.id
												})}
										>
											<CompactCharacterPanel character={character} copies={copies} />
										</TargetOutline>
									);
								})}
							</div>
						</>
						:
						<Callout type='information'>Every character has a seat.</Callout>
				}
				{passing ? createPortal(<PassDrawOverlay game={props.game} onChange={props.onChange} onClose={() => setPassing(false)} />, document.body) : null}
			</>
		);
	};

	const getReminders = () => {
		if (!seated) {
			return <Callout type='information'>{buffet ? (sushi ? 'Finish the draft first' : 'Record every pick first') : 'Seat every character first'}: the reminders to place depend on who is in play.</Callout>;
		}
		if (mods.length === 0) {
			return <Callout type='information'>No reminders need placing for these characters.</Callout>;
		}
		const isSelected = (ownerID: string, modifierID: string) => props.setupSelection?.type === 'modifier'
			&& props.setupSelection.playerID === ownerID
			&& props.setupSelection.modifierID === modifierID;

		const getModifier = ({ player: owner, modifier }: typeof mods[ number ]) => {
			const selected = isSelected(owner.id, modifier.id);
			return (
				<div key={`${owner.id}-${modifier.id}`} {...stylex.props(styles.setup)}>
					<TargetOutline
						clickable={true}
						outlined={selected}
						onClick={() => props.onSetupSelectionChange(selected
							? null
							: {
								type: 'modifier',
								playerID: owner.id,
								modifierID: modifier.id
							})}
					>
						<div {...stylex.props(styles.modifierCard)}>
							<ModifierPanel modifier={modifier} owner={owner.name} game={props.game} display='summary' />
						</div>
					</TargetOutline>
					{
						(GameLogic.isChosenInBag(modifier) ? [] : GameLogic.getCharacterEffects(modifier)).map(effect => (
							<Chips
								key={effect.id}
								options={GameLogic.getCharacterEffectOptions(props.game, effect.data.restrictions).map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
								selectedIDs={effect.data.characterID ? [ effect.data.characterID ] : []}
								onToggle={id => {
									const updated = GameLogic.setEffectCharacter(props.game, owner.id, modifier.id, effect.id, effect.data.characterID === id ? '' : id);
									const updatedModifier = SetupLogic.findSetupModifier(updated, {
										type: 'modifier',
										playerID: owner.id,
										modifierID: modifier.id
									});
									props.onChange(updated);
									if (selected && !SetupLogic.isModifierPlaced(modifier) && updatedModifier && SetupLogic.isModifierPlaced(updatedModifier.modifier)) {
										props.onSetupSelectionChange(null);
									}
								}}
							/>
						))
					}
					{
						GameLogic.getSecretEffects(modifier).map(effect => (
							<TextBox
								key={effect.id}
								value={effect.data.text}
								placeholder={`${effect.data.label || 'Secret'} (optional)`}
								maxLength={100}
								onChange={value => props.onChange(GameLogic.setEffectSecret(props.game, owner.id, modifier.id, effect.id, value))}
							/>
						))
					}
				</div>
			);
		};

		const placed = mods.filter(m => SetupLogic.isModifierPlaced(m.modifier));
		const pending = mods.filter(m => !SetupLogic.isModifierPlaced(m.modifier));

		return (
			<>
				<div>
					<div aria-hidden={pending.length === 0} {...stylex.props(styles.reminderRow, pending.length === 0 && styles.reminderRowDone)}>
						<div {...stylex.props(styles.reminderInner)}>
							<div {...stylex.props(styles.reminderContent)}>
								<Text>Tap a reminder, then tap a player's seat to add or remove it.</Text>
							</div>
						</div>
					</div>
					{mods.map(m => {
						const complete = SetupLogic.isModifierPlaced(m.modifier);
						return (
							<div key={`${m.player.id}-${m.modifier.id}`} inert={complete} aria-hidden={complete} {...stylex.props(styles.reminderRow, complete && styles.reminderRowDone)}>
								<div {...stylex.props(styles.reminderInner)}>
									<div {...stylex.props(styles.reminderContent)}>{getModifier(m)}</div>
								</div>
							</div>
						);
					})}
				</div>
				{pending.length === 0 ? <Callout type='information'>Every reminder is in place.</Callout> : null}
				{
					placed.length > 0 ?
						<Expander label={`Placed (${placed.length})`}>
							<Spacer>{placed.map(getModifier)}</Spacer>
						</Expander>
						: null
				}
			</>
		);
	};

	return (
		<div {...stylex.props(styles.setup)}>
			<Text type='h2'>Setup</Text>
			<NightRail label='Setup steps' fill={true} items={railItems} selectedID={step} onSelect={id => goTo(id as Step)} />
			<Spacer>
				{step === 'names' ? getNames() : null}
				{step === 'characters' ? getCharacters() : null}
				{step === 'reminders' ? getReminders() : null}
				{nextButton}
			</Spacer>
		</div>
	);
};
