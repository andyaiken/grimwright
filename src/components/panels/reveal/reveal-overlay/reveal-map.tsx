import * as stylex from '@stylexjs/stylex';
import { SIZE, polar, sector } from '../../seat-ring.tsx';
import type { Game } from '../../../../models/game.ts';
import type { KeyboardEvent } from 'react';
import { palette } from '../../../../tokens.stylex.ts';

interface Props {
	game: Game;
	// The seats to light up
	litIDs: string[];
	// The player looking, whose seat is marked 'You' and drawn at the bottom, as they see the table
	viewerID: string | null;
	// For a choice: the seats the player can tap, and what tapping one does; the others are dimmed
	pickableIDs?: string[];
	onPick?: (id: string) => void;
}

const R_IN = 250;
const R_OUT = 490;

const styles = stylex.create({
	// As big as its column allows, leaving room on screen for a title above and the names below
	map: {
		display: 'block',
		width: 'min(100%, 56vh)',
		height: 'auto',
		aspectRatio: '1'
	},
	seat: {
		fill: palette.controlFace,
		stroke: palette.background,
		strokeWidth: 6
	},
	lit: {
		fill: palette.controlFacePrimary
	},
	you: {
		stroke: palette.text,
		strokeWidth: 10
	},
	pickable: {
		cursor: 'pointer',
		outline: 'none',
		stroke: {
			'default': palette.background,
			':focus-visible': palette.text
		}
	},
	unpickable: {
		opacity: 0.35
	},
	label: {
		pointerEvents: 'none'
	},
	name: {
		fill: palette.textDimmed,
		fontSize: '30px',
		fontWeight: 600
	},
	litName: {
		fill: palette.textLight,
		fontSize: '40px',
		fontWeight: 700
	},
	youLabel: {
		fill: palette.text,
		fontSize: '44px',
		fontWeight: 700
	}
});

// The table with some seats lit, turned so the viewer's own seat is at the bottom
export const RevealMap = (props: Props) => {
	const players = props.game.players;
	const count = Math.max(players.length, 1);
	const span = 360 / count;
	const viewerIndex = props.viewerID ? players.findIndex(p => p.id === props.viewerID) : -1;
	const angle = (index: number) => viewerIndex >= 0 ? ((index - viewerIndex) * span) + 180 : index * span;
	const lit = (id: string) => props.litIDs.includes(id);
	const names = players.filter(p => lit(p.id)).map(p => p.name).join(' and ');
	const picking = !!props.onPick;
	const pickable = (id: string) => picking && (props.pickableIDs ?? []).includes(id);
	const onKey = (e: KeyboardEvent, id: string) => {
		if ((e.key === 'Enter') || (e.key === ' ')) {
			e.preventDefault();
			props.onPick?.(id);
		}
	};

	return (
		<svg
			{...stylex.props(styles.map)}
			viewBox={`0 0 ${SIZE} ${SIZE}`}
			role={picking ? 'group' : 'img'}
			aria-label={picking ? 'Seats to choose from' : `A map of the table with ${names || 'nobody'} lit${viewerIndex >= 0 ? ', and your seat marked' : ''}`}
		>
			{
				players.map((p, index) => {
					const mid = angle(index);
					return (
						<path
							key={p.id}
							d={sector(R_IN, R_OUT, mid - (span / 2), mid + (span / 2))}
							{...stylex.props(styles.seat, lit(p.id) && styles.lit, (index === viewerIndex) && styles.you, pickable(p.id) && styles.pickable, picking && !pickable(p.id) && styles.unpickable)}
							role={pickable(p.id) ? 'button' : undefined}
							tabIndex={pickable(p.id) ? 0 : undefined}
							aria-label={pickable(p.id) ? (index === viewerIndex ? `${p.name} (you)` : p.name) : undefined}
							aria-pressed={pickable(p.id) ? lit(p.id) : undefined}
							onClick={pickable(p.id) ? () => props.onPick?.(p.id) : undefined}
							onKeyDown={pickable(p.id) ? e => onKey(e, p.id) : undefined}
						/>
					);
				})
			}
			{
				players.map((p, index) => {
					const at = polar((R_IN + R_OUT) / 2, angle(index));
					const isYou = index === viewerIndex;
					return (
						<text
							key={p.id}
							x={at.x}
							y={at.y}
							textAnchor='middle'
							dominantBaseline='central'
							{...stylex.props(styles.name, isYou && styles.youLabel, lit(p.id) && styles.litName, styles.label, picking && !pickable(p.id) && styles.unpickable)}
							aria-hidden={picking ? true : undefined}
						>
							{isYou ? 'You' : p.name}
						</text>
					);
				})
			}
		</svg>
	);
};
