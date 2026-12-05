import { CharacterLogic } from './character-logic';
import { DescriptionLogic } from './description-logic';
import type { Game } from '../models/game';
import { GameLogic } from './game-logic';
import { GrimoireViewLogic } from './grimoire-view-logic';
import { PhaseLogic } from './phase-logic';
import { PlayerState } from '../enums/player-state';
import { RoleType } from '../enums/role-type';
import { Utility } from '../utils/utility';
import { lightColours } from '../colours.stylex';

// The light colours (src/colours.stylex.ts); the picture is always light, like paper
const roleColours: Record<RoleType, string> = {
	[ RoleType.Townsfolk ]: lightColours.roleTownsfolk,
	[ RoleType.Outsider ]: lightColours.roleOutsider,
	[ RoleType.Minion ]: lightColours.roleMinion,
	[ RoleType.Demon ]: lightColours.roleDemon,
	[ RoleType.Traveller ]: lightColours.roleTraveller,
	[ RoleType.Fabled ]: lightColours.roleFabled,
	[ RoleType.Loric ]: lightColours.roleLoric
};

const background = lightColours.background;
const ink = lightColours.text;
const dimmed = lightColours.textDimmed;
const faint = lightColours.controlBorder;
const font = '"Figtree Variable", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';

const WIDTH = 2000;
const HEIGHT = 2200;
const CENTRE = { x: WIDTH / 2, y: 1160 };
// Where the seats sit, and the furthest in a reminder can go
const RING = 760;
const INNER = 260;

interface ImageSeat {
	name: string;
	character: { name: string, monogram: string, role: RoleType } | null;
	dead: boolean;
	ghostVote: boolean;
	reminders: { label: string, role: RoleType | null }[];
}

// A colour washed towards white
const tint = (colour: string, percent: number) => {
	const hex = colour.replace('#', '');
	return '#' + [ 0, 2, 4 ]
		.map(n => parseInt(hex.slice(n, n + 2), 16))
		.map(c => Math.round((c * percent / 100) + (255 * (100 - percent) / 100)).toString(16).padStart(2, '0'))
		.join('');
};

// A picture of the grimoire to share: every seat round the circle with its character and reminders, the phase, the bluffs, and any Fabled and Loric
export class GrimoireImageLogic {
	static getExport = async (game: Game) => {
		const canvas = document.createElement('canvas');
		canvas.width = WIDTH;
		canvas.height = HEIGHT;
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			throw new Error('This device can\'t draw the picture.');
		}

		// A canvas draws with the fallback font if the app's font hasn't loaded yet
		await Promise.all([ 500, 600, 700 ].map(weight => document.fonts.load(`${weight} 16px "Figtree Variable"`))).catch(() => undefined);
		GrimoireImageLogic.draw(ctx, game);

		const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
		if (!blob) {
			throw new Error('This device can\'t save the picture.');
		}
		return {
			filename: `${Utility.toFilename(game.script.name, 'game')}-${Utility.toFilename(PhaseLogic.getLabel(game.phase), 'grimoire')}.png`,
			blob: blob
		};
	};

	static getSeats = (game: Game): ImageSeat[] => {
		const monograms = GrimoireViewLogic.getMonograms(game);
		const monogram = (id: string, name: string) => monograms.get(id) ?? CharacterLogic.getMonogram(name);
		return game.players.map(player => {
			const reminders = GameLogic.getModifiersOnPlayer(game, player).map(pm => ({
				label: DescriptionLogic.getReminderLabel(pm.modifier),
				role: pm.player.character?.role ?? null
			}));
			const believed = GrimoireViewLogic.getBelieved(game, player);
			if (believed) {
				reminders.push({ label: `Thinks ${believed.name}`, role: believed.role });
			}
			return {
				name: player.name,
				character: player.character ? { name: player.character.name, monogram: monogram(player.character.id, player.character.name), role: player.character.role } : null,
				dead: player.state !== PlayerState.Alive,
				ghostVote: player.state === PlayerState.DeadWithGhostVote,
				reminders: reminders
			};
		});
	};

	private static draw = (ctx: CanvasRenderingContext2D, game: Game) => {
		ctx.fillStyle = background;
		ctx.fillRect(0, 0, WIDTH, HEIGHT);
		ctx.textBaseline = 'alphabetic';

		// The title
		const alive = game.players.filter(p => p.state === PlayerState.Alive).length;
		ctx.textAlign = 'left';
		GrimoireImageLogic.text(ctx, game.script.name, 100, 150, 64, 700, ink, WIDTH - 200);
		GrimoireImageLogic.text(ctx, `${PhaseLogic.getLabel(game.phase)} · ${alive} of ${game.players.length} alive`, 100, 210, 34, 500, dimmed, WIDTH - 200);

		// The table
		ctx.beginPath();
		ctx.arc(CENTRE.x, CENTRE.y, RING + 150, 0, Math.PI * 2);
		ctx.fillStyle = lightColours.controlFace;
		ctx.fill();
		ctx.lineWidth = 3;
		ctx.strokeStyle = lightColours.backgroundDark;
		ctx.stroke();

		const seats = GrimoireImageLogic.getSeats(game);
		const count = Math.max(seats.length, 1);
		// The seat drawn at the top, as on the iPad
		const top = game.topSeat ?? 0;
		const angleOf = (index: number) => (((index - top) / count) * Math.PI * 2) - (Math.PI / 2);
		// Seats get smaller as the table fills up
		const discR = Math.min(110, (Math.PI * RING / count) * 0.42);
		const arc = (Math.PI * 2 * RING) / count;

		seats.forEach((seat, index) => {
			const angle = angleOf(index);
			const x = CENTRE.x + (Math.cos(angle) * RING);
			const y = CENTRE.y + (Math.sin(angle) * RING);
			GrimoireImageLogic.drawSeat(ctx, seat, x, y, discR, arc * 0.92);

			// Reminders run in towards the centre
			const shown = seat.reminders.slice(0, 5);
			const more = seat.reminders.length - shown.length;
			const labels = [ ...shown, ...(more > 0 ? [ { label: `+${more} more`, role: null } ] : []) ];
			labels.forEach((reminder, n) => {
				// Clear of the names, which hang inwards on the top half of the table
				const r = RING - discR - 160 - (n * 62);
				if (r < INNER) {
					return;
				}
				const maxWidth = Math.min(340, ((Math.PI * 2 * r) / count) * 0.9);
				GrimoireImageLogic.drawPill(ctx, reminder.label, reminder.role, CENTRE.x + (Math.cos(angle) * r), CENTRE.y + (Math.sin(angle) * r), maxWidth);
			});
		});

		// The bluffs, and any Fabled and Loric, along the bottom
		const bluffs = game.bluffs.map(c => c.name);
		const others = game.otherCharacters.map(c => c.name);
		const footerY = HEIGHT - 90;
		ctx.textAlign = 'left';
		if (bluffs.length > 0) {
			GrimoireImageLogic.text(ctx, 'BLUFFS', 100, footerY - 44, 24, 700, dimmed, 800);
			GrimoireImageLogic.text(ctx, bluffs.join(', '), 100, footerY, 32, 500, ink, 820);
		}
		if (others.length > 0) {
			ctx.textAlign = 'right';
			GrimoireImageLogic.text(ctx, 'FABLED AND LORIC', WIDTH - 100, footerY - 44, 24, 700, dimmed, 800);
			GrimoireImageLogic.text(ctx, others.join(', '), WIDTH - 100, footerY, 32, 500, ink, 820);
		}
	};

	// A monogram disc in the character's colour, with the player's name and character under it; a dead player is drawn faded
	private static drawSeat = (ctx: CanvasRenderingContext2D, seat: ImageSeat, x: number, y: number, r: number, width: number) => {
		const colour = seat.character ? roleColours[ seat.character.role ] : faint;
		ctx.globalAlpha = seat.dead ? 0.45 : 1;

		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fillStyle = seat.character ? tint(colour, 16) : lightColours.background;
		ctx.fill();
		ctx.lineWidth = Math.max(4, r * 0.08);
		ctx.strokeStyle = colour;
		ctx.stroke();

		ctx.textAlign = 'center';
		if (seat.character) {
			GrimoireImageLogic.text(ctx, seat.character.monogram, x, y + (r * 0.24), r * 0.66, 700, ink, r * 1.7);
		}
		const nameSize = Math.min(40, r * 0.42);
		GrimoireImageLogic.text(ctx, seat.name, x, y + r + nameSize + 10, nameSize, 700, ink, width);
		const detail = [ seat.character?.name ?? null, seat.dead ? (seat.ghostVote ? 'dead, has vote' : 'dead') : null ].filter(d => d !== null).join(' · ');
		if (detail) {
			GrimoireImageLogic.text(ctx, detail, x, y + r + (nameSize * 2) + 14, nameSize * 0.8, 500, dimmed, width);
		}
		ctx.globalAlpha = 1;
	};

	// A reminder: a rounded label with a dot in the colour of the character that placed it
	private static drawPill = (ctx: CanvasRenderingContext2D, label: string, role: RoleType | null, x: number, y: number, maxWidth: number) => {
		const size = 28;
		const dot = role ? 14 : 0;
		ctx.font = `600 ${size}px ${font}`;
		const text = GrimoireImageLogic.fit(ctx, label, maxWidth - 36 - dot);
		const width = ctx.measureText(text).width + 36 + (dot ? dot + 10 : 0);
		const height = 50;
		const left = x - (width / 2);

		ctx.beginPath();
		ctx.roundRect(left, y - (height / 2), width, height, height / 2);
		ctx.fillStyle = lightColours.background;
		ctx.fill();
		ctx.lineWidth = 2;
		ctx.strokeStyle = lightColours.controlBorder;
		ctx.stroke();

		let textX = left + 18;
		if (role) {
			ctx.beginPath();
			ctx.arc(textX + (dot / 2), y, dot / 2, 0, Math.PI * 2);
			ctx.fillStyle = roleColours[ role ];
			ctx.fill();
			textX += dot + 10;
		}
		ctx.textAlign = 'left';
		ctx.fillStyle = ink;
		ctx.fillText(text, textX, y + (size * 0.35));
	};

	// Text that shrinks to fit (down to two thirds of its size), then is cut short
	private static text = (ctx: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, weight: number, colour: string, maxWidth: number) => {
		let s = size;
		ctx.font = `${weight} ${s}px ${font}`;
		while ((ctx.measureText(value).width > maxWidth) && (s > size * 0.67)) {
			s -= 1;
			ctx.font = `${weight} ${s}px ${font}`;
		}
		ctx.fillStyle = colour;
		ctx.fillText(GrimoireImageLogic.fit(ctx, value, maxWidth), x, y);
	};

	// Cuts text short with an ellipsis so it fits the width, in the current font
	private static fit = (ctx: CanvasRenderingContext2D, value: string, maxWidth: number) => {
		if (ctx.measureText(value).width <= maxWidth) {
			return value;
		}
		let cut = value;
		while ((cut.length > 1) && (ctx.measureText(`${cut}…`).width > maxWidth)) {
			cut = cut.slice(0, -1);
		}
		return `${cut.trimEnd()}…`;
	};
}
