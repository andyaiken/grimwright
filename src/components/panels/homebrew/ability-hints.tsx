import * as stylex from '@stylexjs/stylex';
import { font, palette, radius, space } from '../../../tokens.stylex.ts';
import { AbilityCheckLogic } from '../../../logic/ability-check-logic.ts';
import type { AbilityStyle } from '../../../enums/ability-style.ts';
import { Button } from '../../controls/button.tsx';
import type { Character } from '../../../models/character.ts';
import { Text } from '../../controls/text.tsx';
import { useMemo } from 'react';

interface Props {
	character: Character;
	// Replaces the ability with a hint's corrected wording
	onFix: (ability: string) => void;
	// Sets the ability style a hint says the ability reads as
	onSetStyle: (style: AbilityStyle) => void;
}

const styles = stylex.create({
	hints: {
		display: 'flex',
		flexDirection: 'column',
		gap: space.xs,
		padding: space.md,
		borderRadius: radius.medium,
		backgroundColor: palette.controlFace
	},
	hint: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: space.md,
		minHeight: '36px',
		fontSize: font.md,
		lineHeight: 1.35
	}
});

// How the ability's wording differs from the way official abilities are written, with a button to put right what can be
export const AbilityHints = (props: Props) => {
	const hints = useMemo(() => AbilityCheckLogic.check(props.character), [ props.character ]);
	if (hints.length === 0) {
		return null;
	}

	return (
		<div {...stylex.props(styles.hints)}>
			<div {...stylex.props(styles.hint)}>
				<Text type='label'>Wording</Text>
				{hints.filter(h => h.fix !== null).length > 1 ? <Button type='quiet' label='Fix All' onClick={() => props.onFix(AbilityCheckLogic.fixAll(props.character))} /> : null}
			</div>
			{
				hints.map(hint => (
					<div key={hint.id} {...stylex.props(styles.hint)}>
						<span>{hint.text}</span>
						{hint.fix !== null ? <Button type='quiet' label='Fix' onClick={() => props.onFix(hint.fix ?? '')} /> : null}
						{hint.style ? <Button type='quiet' label='Set It' onClick={() => hint.style && props.onSetStyle(hint.style)} /> : null}
					</div>
				))
			}
		</div>
	);
};
