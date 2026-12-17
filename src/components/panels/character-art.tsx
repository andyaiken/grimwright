import * as stylex from '@stylexjs/stylex';
import { type ReactNode, useState } from 'react';
import type { AlignmentType } from '../../enums/alignment-type';
import type { Character } from '../../models/character';
import { CharacterLogic } from '../../logic/character-logic';
import { useFeatureFlag } from '../../context/settings-context';

interface Props {
	character: Character;
	// Which side's artwork to show, if not the character's own, eg a Townsfolk turned evil
	alignment?: AlignmentType | null;
	// Shown instead while the flag is off, for a homebrew character, or if the artwork won't load (eg offline)
	fallback: ReactNode;
}

const styles = stylex.create({
	art: {
		display: 'block',
		width: '100%',
		height: '100%',
		objectFit: 'contain',
		pointerEvents: 'none',
		userSelect: 'none'
	}
});

// The official artwork for a character, to fill a disc in place of the monogram, when the 'artwork' feature flag is on
export const CharacterArt = (props: Props) => {
	const on = useFeatureFlag('artwork');
	const [ failed, setFailed ] = useState<string | null>(null);
	const src = on ? CharacterLogic.getImage(props.character, props.alignment) : null;

	return src && (src !== failed)
		? <img src={src} alt='' draggable={false} {...stylex.props(styles.art)} onError={() => setFailed(src)} />
		: <>{props.fallback}</>;
};
