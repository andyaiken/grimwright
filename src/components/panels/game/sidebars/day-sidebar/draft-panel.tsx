import * as stylex from '@stylexjs/stylex';
import { ArrowDown, ArrowUp, Check, Dices, Pin, RotateCcw, SkipForward, Undo2, View } from 'lucide-react';
import { Fragment, useState } from 'react';
import { BagAdjustmentType } from '../../../../../enums/bag-adjustment-type.ts';
import { Button } from '../../../../controls/button.tsx';
import { Callout } from '../../../../controls/callout.tsx';
import { CharacterLogic } from '../../../../../logic/character-logic.ts';
import { Chips } from '../../../../controls/chips.tsx';
import { DraftLogic } from '../../../../../logic/draft-logic.ts';
import { DraftOverlay } from '../../../reveal/reveal-overlay/draft-overlay.tsx';
import type { DraftPrompt } from '../../../../../models/draft.ts';
import type { Game } from '../../../../../models/game.ts';
import { GameLogic } from '../../../../../logic/game-logic.ts';
import { Group } from '../../../../controls/group.tsx';
import { PickerButton } from '../../../../controls/picker-button.tsx';
import { SeatingLogic } from '../../../../../logic/seating-logic.ts';
import { SetupLogic } from '../../../../../logic/setup-logic.ts';
import { Spacer } from '../../../../controls/spacer.tsx';
import { Text } from '../../../../controls/text.tsx';
import { createPortal } from 'react-dom';
import { space } from '../../../../../tokens.stylex.ts';

interface Props {
	game: Game;
	onChange: (game: Game) => void;
}

const styles = stylex.create({
	buttons: {
		display: 'flex',
		flexWrap: 'wrap',
		gap: space.xs
	},
	// The draft order: one row per seat, with buttons to move it
	order: {
		display: 'grid',
		gridTemplateColumns: 'minmax(0, 1fr) auto auto',
		alignItems: 'center',
		columnGap: space.xs,
		rowGap: space.xxs
	},
	orderPlayer: {
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0
	}
});

// Sushi Buffet: the Storyteller runs the draft, one seat at a time, and deals with what each pick changes
export const DraftPanel = (props: Props) => {
	const game = props.game;
	const draft = game.draft;
	// The seat whose offer is on screen for its player
	const [ showingID, setShowingID ] = useState<string | null>(null);
	// The seat the pool ran out for, so the Storyteller can choose what to do
	const [ exhaustedID, setExhaustedID ] = useState<string | null>(null);
	const [ linkTargets, setLinkTargets ] = useState<Record<string, string[]>>({});

	if (!draft) {
		return null;
	}

	const current = DraftLogic.getCurrentSeat(game);
	const seats = DraftLogic.getSeatsInOrder(game);
	const plural = (count: number, role: string) => `${count} ${count === 1 ? role : CharacterLogic.getPlural(role as never)}`;

	const show = (playerID: string) => {
		const seat = DraftLogic.getSeat(game, playerID);
		if (seat && DraftLogic.getOpenOffer(seat)) {
			setShowingID(playerID);
			return;
		}
		const offered = DraftLogic.makeOffer(game, playerID);
		if (offered) {
			setExhaustedID(null);
			props.onChange(offered);
			setShowingID(playerID);
		} else {
			setExhaustedID(playerID);
		}
	};

	const getWarnings = () => {
		const problems = SeatingLogic.getProblems(game);
		const match = DraftLogic.countsMatch(game);
		const redealt = match ? null : DraftLogic.redeal(game);
		const dealt = DraftLogic.getDealtCounts(game);
		return (
			<>
				{
					problems.map(problem => (
						<Callout key={`${problem.character.id}-${problem.text}`} type='warning'>
							Seating isn&apos;t met: {problem.character.name}: {problem.text}
						</Callout>
					))
				}
				{
					!match ?
						<Callout type='warning'>
							<Spacer>
								<Text>
									The draft calls for {SetupLogic.dealtRoles.map(r => plural(draft.counts[ r ], r)).join(', ')},
									but the seats are dealt {SetupLogic.dealtRoles.map(r => plural(dealt[ r ], r)).join(', ')}.
								</Text>
								{redealt ? null : <Text type='dimmed'>Too few seats are left to draft to make that up. Redraft a seat, or keep the types as dealt.</Text>}
								<div {...stylex.props(styles.buttons)}>
									{redealt ? <Button type='primary' icon={Dices} label='Re-Deal The Seats Still To Draft' onClick={() => props.onChange(redealt)} /> : null}
									<Button label='Keep The Dealt Types' onClick={() => props.onChange(DraftLogic.keepDealtCounts(game))} />
								</div>
							</Spacer>
						</Callout>
						: null
				}
			</>
		);
	};

	const getPrompt = (prompt: DraftPrompt) => {
		const a = prompt.adjustment;
		const options = DraftLogic.getPromptOptions(prompt);
		const skip = <Button type='quiet' icon={SkipForward} label='Skip' onClick={() => props.onChange(DraftLogic.skipPrompt(game, prompt.id))} />;
		let actions;
		if (a.type === BagAdjustmentType.AddCharacter) {
			const chosen = linkTargets[ prompt.id ] ?? [];
			const targets = DraftLogic.getLinkTargets(game);
			actions = (
				<>
					{targets.length === 0 ? <Text type='dimmed'>There are no seats left to draft.</Text> : null}
					<Chips
						options={targets.map(p => ({ id: p.id, label: p.name, secondary: p.dealtRole }))}
						selectedIDs={chosen}
						onToggle={id => setLinkTargets({ ...linkTargets, [ prompt.id ]: chosen.includes(id) ? chosen.filter(x => x !== id) : [ ...chosen, id ] })}
					/>
					<div {...stylex.props(styles.buttons)}>
						<Button type='primary' icon={Check} label='Apply' disabled={chosen.length === 0} onClick={() => props.onChange(DraftLogic.applyPrompt(game, prompt.id, null, chosen))} />
						{skip}
					</div>
				</>
			);
		} else if (a.type === BagAdjustmentType.ReplaceRole) {
			actions = (
				<div {...stylex.props(styles.buttons)}>
					<Button type='primary' icon={Check} label='Apply' onClick={() => props.onChange(DraftLogic.applyPrompt(game, prompt.id, null))} />
					{skip}
				</div>
			);
		} else {
			const role = 'role' in a.data ? a.data.role : null;
			const set = a.type === BagAdjustmentType.SetRoleCount;
			actions = (
				<div {...stylex.props(styles.buttons)}>
					{
						options.map(value => (
							<Button
								key={value}
								label={role ? (set ? plural(value, role) : `${value > 0 ? '+' : '−'}${plural(Math.abs(value), role)}`) : String(value)}
								onClick={() => props.onChange(DraftLogic.applyPrompt(game, prompt.id, value))}
							/>
						))
					}
					{skip}
				</div>
			);
		}
		return (
			<Callout key={prompt.id} type='information'>
				<Spacer>
					<Text>{DraftLogic.describePrompt(prompt)}</Text>
					{actions}
				</Spacer>
			</Callout>
		);
	};

	const getCurrent = () => {
		if (!current) {
			return <Callout type='information'>Every seat has drafted.</Callout>;
		}
		const { seat, player } = current;
		const roles = DraftLogic.getOfferRoles(game, seat);
		const picked = seat.pickedID ? GameLogic.findCharacter(game, seat.pickedID) : null;
		const offer = DraftLogic.getOpenOffer(seat);
		const candidates = DraftLogic.getCandidates(game, seat).map(c => c.character);
		return (
			<Group>
				<Spacer>
					<Text type='h3'>{player.name}</Text>
					<Text type='dimmed'>
						Drafts {roles.map(r => CharacterLogic.getPlural(r)).join(' or ')}
						{seat.hiddenAs ? `, as the ${CharacterLogic.getName(seat.hiddenAs)}: what they pick is what they believe they are` : ''}
					</Text>
					{
						picked ?
							<>
								<Text>{player.name} picked the {picked.name}.</Text>
								<div {...stylex.props(styles.buttons)}>
									<Button type='primary' icon={Check} label='Accept' description={`Accept the ${picked.name}`} onClick={() => props.onChange(DraftLogic.accept(game, player.id))} />
									<Button type='quiet' icon={RotateCcw} iconOnly={true} label='Redraft' onClick={() => props.onChange(DraftLogic.redraft(game, player.id))} />
									<Button type='quiet' icon={SkipForward} iconOnly={true} label='Skip' onClick={() => props.onChange(DraftLogic.setSkipped(game, player.id, true))} />
								</div>
							</>
							:
							<>
								{
									!offer ?
										(
											seat.pinnedIDs.length > 0 ?
												<>
													<Text type='dimmed'>Always offered. Deselect one to stop rigging it.</Text>
													<Chips
														options={seat.pinnedIDs.map(id => CharacterLogic.getCharacter(id)).map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
														selectedIDs={seat.pinnedIDs}
														onToggle={id => props.onChange(DraftLogic.setPinned(game, player.id, seat.pinnedIDs.filter(x => x !== id)))}
													/>
												</>
												: null
										)
										: <Text type='dimmed'>The offer is waiting for {player.name}.</Text>
								}
								<div {...stylex.props(styles.buttons)}>
									<Button type='primary' icon={View} label={offer ? `Show ${player.name} Again` : `Show To ${player.name}`} onClick={() => show(player.id)} />
									{offer ? <Button icon={RotateCcw} label='Withdraw The Offer' onClick={() => props.onChange(DraftLogic.redraft(game, player.id))} /> : null}
									{
										!offer ?
											<PickerButton
												type='quiet'
												icon={Pin}
												iconOnly={true}
												label='Rig the offer'
												title={`Always offer ${player.name}`}
												layout='compact-grid'
												options={candidates.filter(c => !seat.pinnedIDs.includes(c.id)).map(c => ({ id: c.id, label: c.name }))}
												selectedID={null}
												disabled={candidates.length === 0}
												onChange={id => props.onChange(DraftLogic.setPinned(game, player.id, [ ...seat.pinnedIDs, id ]))}
											/>
											: null
									}
									<Button type='quiet' icon={SkipForward} iconOnly={true} label='Skip' onClick={() => props.onChange(DraftLogic.setSkipped(game, player.id, true))} />
								</div>
								{
									exhaustedID === player.id ?
										<Callout type='warning'>
											<Spacer>
												<Text>There&apos;s nothing left in the pool to offer {player.name}.</Text>
												<div {...stylex.props(styles.buttons)}>
													{
														!seat.allowRejected ?
															<Button
																label='Allow Rejected Characters'
																onClick={() => {
																	setExhaustedID(null);
																	props.onChange(DraftLogic.allowRejected(game, player.id));
																}}
															/>
															: null
													}
													<Button
														label='Skip This Seat'
														onClick={() => {
															setExhaustedID(null);
															props.onChange(DraftLogic.setSkipped(game, player.id, true));
														}}
													/>
												</div>
											</Spacer>
										</Callout>
										: null
								}
							</>
					}
				</Spacer>
			</Group>
		);
	};

	// The hidden characters in the pool, each brought in its own way (see DraftLogic.getHiddenFlow)
	const getHidden = () => {
		if (draft.settings.hiddenIDs.length === 0) {
			return null;
		}
		return (
			<Spacer>
				<Text type='h3'>Hidden characters</Text>
				{
					draft.settings.hiddenIDs.map(id => {
						const hidden = CharacterLogic.getCharacter(id);
						const flow = DraftLogic.getHiddenFlow(hidden);
						const owner = seats.find(({ seat }) => seat.hiddenAs === id);
						const believed = DraftLogic.getBelievedRoles(hidden).map(r => CharacterLogic.getPlural(r)).join(' or ');
						if (owner && (owner.player.character || flow !== 'premark')) {
							const believedID = DraftLogic.getBelievedID(owner.player);
							return <Text key={id}>{owner.player.name} is the {hidden.name}{believedID ? `, and believes they are the ${CharacterLogic.getName(believedID)}` : ''}.</Text>;
						}
						if (flow === 'premark') {
							const untouched = DraftLogic.getMarkCandidates(game, id);
							if ((untouched.length === 0) && !owner) {
								return <Text key={id} type='dimmed'>{hidden.name}: not in play, as every seat has started drafting.</Text>;
							}
							return (
								<Spacer key={id}>
									<Text>{hidden.name}: mark a seat still to draft. It&apos;s offered {believed}, and believes it&apos;s what it picks.</Text>
									<Chips
										options={untouched.map(p => ({ id: p.id, label: p.name, secondary: p.dealtRole }))}
										selectedIDs={owner ? [ owner.player.id ] : []}
										onToggle={playerID => {
											let updated = owner ? DraftLogic.markHidden(game, owner.player.id, null) : game;
											if (owner?.player.id !== playerID) {
												updated = DraftLogic.markHidden(updated, playerID, id);
											}
											props.onChange(updated);
										}}
									/>
								</Spacer>
							);
						}
						const reserved = draft.reserved.includes(id);
						if ((flow === 'reserve') && !reserved) {
							return null;
						}
						const candidates = DraftLogic.getConversionCandidates(game, id);
						return (
							<Spacer key={id}>
								<Text>
									{hidden.name}: {reserved ? `a ${hidden.role} slot is held for it. ` : ''}
									Choose a player who drafted one of the {believed}; they believe they are what they drafted.
								</Text>
								{candidates.length === 0 ? <Text type='dimmed'>No one can be the {hidden.name} yet.</Text> : null}
								<Chips
									options={candidates.map(p => ({ id: p.id, label: p.name, secondary: p.character?.name }))}
									selectedIDs={[]}
									onToggle={playerID => props.onChange(DraftLogic.convert(game, playerID, id))}
								/>
								{reserved ? <div><Button type='quiet' icon={Undo2} label={`Release The ${hidden.role} Slot`} onClick={() => props.onChange(DraftLogic.release(game, id))} /></div> : null}
							</Spacer>
						);
					})
				}
			</Spacer>
		);
	};

	const getOrder = () => (
		<Spacer>
			<Text type='h3'>Draft order</Text>
			<div {...stylex.props(styles.order)}>
				{
					seats.map(({ seat, player }, n) => {
						const status = player.character
							? (DraftLogic.getBelievedID(player) ? `${player.character.name} (believes ${CharacterLogic.getName(DraftLogic.getBelievedID(player)!)})` : player.character.name)
							: (seat.skipped ? 'Skipped: set by hand' : (seat.pickedID ? `Picked the ${CharacterLogic.getName(seat.pickedID)}` : (player.dealtRole ?? '')));
						const isCurrent = current?.player.id === player.id;
						return (
							<Fragment key={player.id}>
								<div {...stylex.props(styles.orderPlayer)}>
									<Text>{player.name}</Text>
									<Text type='dimmed'>{isCurrent ? `Drafting now: ${status}` : status}</Text>
								</div>
								{
									seat.skipped && !player.character ?
										<Button type='quiet' icon={Undo2} iconOnly={true} label={`Draft ${player.name} after all`} onClick={() => props.onChange(DraftLogic.setSkipped(game, player.id, false))} />
										: <Button type='quiet' icon={ArrowUp} iconOnly={true} label={`Move ${player.name} earlier`} disabled={n === 0} onClick={() => props.onChange(DraftLogic.move(game, player.id, -1))} />
								}
								<Button type='quiet' icon={ArrowDown} iconOnly={true} label={`Move ${player.name} later`} disabled={n === seats.length - 1} onClick={() => props.onChange(DraftLogic.move(game, player.id, 1))} />
							</Fragment>
						);
					})
				}
			</div>
		</Spacer>
	);

	const getBluffs = () => {
		if (SetupLogic.getUncastPlayers(game).length > 0 || (SetupLogic.getBluffCount(game.players.length) === 0)) {
			return null;
		}
		return (
			<Spacer>
				<Text type='h3'>Bluffs</Text>
				<Text>{game.bluffs.length > 0 ? game.bluffs.map(b => b.name).join(', ') : 'None'}</Text>
				<div><Button icon={Dices} label='Draw Again' onClick={() => props.onChange(DraftLogic.drawBluffs(game))} /></div>
			</Spacer>
		);
	};

	return (
		<>
			{getWarnings()}
			<Text type='dimmed'>{SetupLogic.countDealtRoles(game).map(({ role, count }) => plural(count, role)).join(', ')}</Text>
			{draft.prompts.map(getPrompt)}
			{draft.prompts.length === 0 ? getCurrent() : <Text type='dimmed'>Deal with the changes above before the next seat drafts.</Text>}
			{getHidden()}
			{getBluffs()}
			{getOrder()}
			{
				showingID ?
					createPortal(<DraftOverlay game={game} playerID={showingID} onChange={props.onChange} onClose={() => setShowingID(null)} />, document.body)
					: null
			}
		</>
	);
};
