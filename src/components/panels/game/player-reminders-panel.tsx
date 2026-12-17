import * as stylex from '@stylexjs/stylex';
import { Plus, Tags, X } from 'lucide-react';
import { font, palette, radius, space } from '../../../tokens.stylex.ts';
import { Button } from '../../controls/button.tsx';
import { Chips } from '../../controls/chips.tsx';
import { DescriptionLogic } from '../../../logic/description-logic.ts';
import { Expander } from '../../controls/expander.tsx';
import type { Game } from '../../../models/game.ts';
import { GameLogic } from '../../../logic/game-logic.ts';
import { GrimoireViewLogic } from '../../../logic/grimoire-view-logic.ts';
import type { Player } from '../../../models/player.ts';
import { Tag } from '../../controls/tag.tsx';
import { Text } from '../../controls/text.tsx';
import { TextBox } from '../../controls/textbox.tsx';

interface Props {
	game: Game;
	player: Player;
	onChange: (game: Game) => void;
}

const styles = stylex.create({
	panel: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.md
	},
	tags: {
		display: 'flex',
		flexWrap: 'wrap',
		gap: space.xs
	},
	list: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm,
		listStyle: 'none',
		margin: 0,
		padding: 0
	},
	placed: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm,
		padding: space.md,
		borderWidth: '1px',
		borderStyle: 'solid',
		borderColor: palette.controlBorder,
		borderRadius: radius.large,
		backgroundColor: palette.controlFace
	},
	reminder: {
		display: 'flex',
		alignItems: 'center',
		gap: space.sm
	},
	icon: {
		color: palette.textHighlight,
		flexShrink: 0
	},
	details: {
		flex: '1 1 auto',
		minWidth: 0,
		overflowWrap: 'anywhere'
	},
	name: {
		fontSize: font.base,
		fontWeight: '600',
		lineHeight: 1.3
	},
	source: {
		color: palette.textDimmed,
		fontSize: font.sm,
		lineHeight: 1.3
	},
	choice: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.sm
	},
	options: {
		display: 'flex',
		flexWrap: 'wrap',
		gap: space.xs,
		paddingTop: space.xs
	}
});

export const PlayerRemindersPanel = (props: Props) => {
	const placed = GameLogic.getModifiersOnPlayer(props.game, props.player);
	// Reminders the Storyteller placed that belong to no character (eg making a player drunk)
	const storyteller = GameLogic.getStorytellerModifiersOnPlayer(props.game, props.player);
	const available = GameLogic.getAvailableModifiers(props.game, props.player);
	const states = GameLogic.getStateLabels(props.game, props.player);
	// Who they think they are (eg the Drunk's Townsfolk), as the grimoire shows it on their seat
	const believed = GrimoireViewLogic.getBelieved(props.game, props.player);

	return (
		<div {...stylex.props(styles.panel)}>
			<Text type='h3'>Reminders</Text>
			{
				(states.length > 0 || believed) ?
					<div {...stylex.props(styles.tags)}>
						{states.map(s => <Tag key={s}>{s}</Tag>)}
						{believed ? <Tag>Thinks {believed.name}</Tag> : null}
					</div>
					: null
			}
			{(placed.length === 0) && (storyteller.length === 0) ? <Text type='dimmed'>No reminders placed</Text> : null}
			{
				storyteller.length > 0 ?
					<ul {...stylex.props(styles.list)}>
						{storyteller.map(modifier => (
							<li key={modifier.id} {...stylex.props(styles.placed)}>
								<div {...stylex.props(styles.reminder)}>
									<Tags size={20} aria-hidden='true' {...stylex.props(styles.icon)} />
									<div {...stylex.props(styles.details)} title={modifier.data.text}>
										<div {...stylex.props(styles.name)}>{DescriptionLogic.getReminderLabel(modifier)}</div>
										<div {...stylex.props(styles.source)}>From the Storyteller</div>
									</div>
									<Button type='quiet' icon={X} iconOnly={true} label={`Remove ${DescriptionLogic.getModifierName(modifier)}`} onClick={() => props.onChange(GameLogic.removeStorytellerModifier(props.game, modifier.id, props.player.id))} />
								</div>
							</li>
						))}
					</ul>
					: null
			}
			{
				placed.length > 0 ?
					<ul {...stylex.props(styles.list)}>
						{placed.map(({ player: owner, modifier }) => (
							<li key={`${owner.id}-${modifier.id}`} {...stylex.props(styles.placed)}>
								<div {...stylex.props(styles.reminder)}>
									<Tags size={20} aria-hidden='true' {...stylex.props(styles.icon)} />
									<div {...stylex.props(styles.details)} title={modifier.data.text}>
										<div {...stylex.props(styles.name)}>{DescriptionLogic.getReminderLabel(modifier)}</div>
										{owner.character?.name ? <div {...stylex.props(styles.source)}>From {owner.character.name}</div> : null}
									</div>
									<Button type='quiet' icon={X} iconOnly={true} label={`Remove ${DescriptionLogic.getModifierName(modifier, owner.character?.name)}`} onClick={() => props.onChange(GameLogic.removeModifier(props.game, owner.id, modifier.id, props.player.id))} />
								</div>
								{
									// The character a reminder names (eg the Cerenovus' madness), picked as for the Drunk's during setup;
									// folded away once picked, so a long list of characters doesn't crowd the panel
									GameLogic.getCharacterEffects(modifier).map(effect => {
										const chips = (
											<Chips
												options={GameLogic.getCharacterEffectOptions(props.game, effect.data.restrictions).map(c => ({ id: c.id, label: c.name, role: c.role, character: c }))}
												selectedIDs={effect.data.characterID ? [ effect.data.characterID ] : []}
												onToggle={id => props.onChange(GameLogic.setEffectCharacter(props.game, owner.id, modifier.id, effect.id, effect.data.characterID === id ? '' : id))}
											/>
										);
										return effect.data.characterID
											? <Expander key={effect.id} label='Change character' secondary={DescriptionLogic.describeCharacter(effect.data.characterID)}>{chips}</Expander>
											: <div key={effect.id} {...stylex.props(styles.choice)}><Text type='dimmed'>Choose a character</Text>{chips}</div>;
									})
								}
								{
									// Secret text a reminder holds (eg the Amnesiac's ability), as chosen during setup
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
							</li>
						))}
					</ul>
					: null
			}
			{
				available.length > 0 ?
					<Expander label='Add a reminder'>
						<div {...stylex.props(styles.options)}>
							{
								available.map(({ player: owner, modifier }) => (
									<Button
										key={`${owner.id}-${modifier.id}`}
										icon={Plus}
										label={DescriptionLogic.getModifierName(modifier, owner.character?.name)}
										onClick={() => props.onChange(GameLogic.placeModifier(props.game, owner.id, modifier.id, props.player.id))}
									/>
								))
							}
						</div>
					</Expander>
					: null
			}
		</div>
	);
};
