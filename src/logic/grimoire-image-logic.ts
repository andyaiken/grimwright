import type { Character } from '../models/character';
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

// image: the URL of the artwork for that side, drawn when the export asks for artwork
interface ImageSeat {
	name: string;
	character: { name: string, monogram: string, role: RoleType, image: string | null } | null;
	dead: boolean;
	ghostVote: boolean;
	reminders: { label: string, role: RoleType | null, image: string | null }[];
}

// The artwork, fetched and decoded, by URL; one that couldn't be fetched is missing, and its monogram or dot is drawn instead
type Artwork = Map<string, ImageBitmap>;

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
	// With artwork (the 'artwork' feature flag), official characters' discs and reminders show their artwork
	static getExport = async (game: Game, options: { artwork?: boolean } = {}) => {
		const canvas = document.createElement('canvas');
		canvas.width = WIDTH;
		canvas.height = HEIGHT;
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			throw new Error('This device can\'t draw the picture.');
		}

		// A canvas draws with the fallback font if the app's font hasn't loaded yet
		await Promise.all([ 500, 600, 700 ].map(weight => document.fonts.load(`${weight} 16px "Figtree Variable"`))).catch(() => undefined);
		const seats = GrimoireImageLogic.getSeats(game);
		const artwork = options.artwork ? await GrimoireImageLogic.loadArtwork(seats, [ ...game.bluffs, ...game.otherCharacters ].map(c => CharacterLogic.getImage(c))) : new Map<string, ImageBitmap>();
		GrimoireImageLogic.draw(ctx, game, seats, artwork);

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
			// Artwork for the side each is on: the player's, or for a reminder the side of the player who placed it
			const reminders = GameLogic.getModifiersOnPlayer(game, player).map(pm => ({
				label: DescriptionLogic.getReminderLabel(pm.modifier),
				role: pm.player.character?.role ?? null,
				image: pm.player.character ? CharacterLogic.getImage(pm.player.character, pm.player.alignment) : null
			}));
			const believed = GrimoireViewLogic.getBelieved(game, player);
			if (believed) {
				reminders.push({ label: `Thinks ${believed.name}`, role: believed.role, image: CharacterLogic.getImage(believed) });
			}
			return {
				name: player.name,
				character: player.character
					? { name: player.character.name, monogram: monogram(player.character.id, player.character.name), role: player.character.role, image: CharacterLogic.getImage(player.character, player.alignment) }
					: null,
				dead: player.state !== PlayerState.Alive,
				ghostVote: player.state === PlayerState.DeadWithGhostVote,
				reminders: reminders
			};
		});
	};

	// Fetched rather than loaded as an <img>, so the cross-origin pictures don't stop the canvas being saved
	private static loadArtwork = async (seats: ImageSeat[], others: (string | null)[]): Promise<Artwork> => {
		const urls = new Set<string>(others.filter(url => url !== null));
		seats.forEach(seat => {
			if (seat.character?.image) {
				urls.add(seat.character.image);
			}
			seat.reminders.forEach(r => r.image ? urls.add(r.image) : null);
		});
		const loaded = await Promise.all(Array.from(urls).map(async url => {
			try {
				const response = await fetch(url);
				return response.ok ? { url: url, bitmap: await createImageBitmap(await response.blob()) } : null;
			} catch {
				return null;
			}
		}));
		const artwork: Artwork = new Map();
		loaded.forEach(l => l ? artwork.set(l.url, l.bitmap) : null);
		return artwork;
	};

	private static draw = (ctx: CanvasRenderingContext2D, game: Game, seats: ImageSeat[], artwork: Artwork) => {
		ctx.fillStyle = background;
		ctx.fillRect(0, 0, WIDTH, HEIGHT);
		ctx.textBaseline = 'alphabetic';

		// The title
		ctx.textAlign = 'left';
		GrimoireImageLogic.text(ctx, game.script.name, 100, 150, 64, 700, ink, WIDTH - 200);
		GrimoireImageLogic.text(ctx, `${PhaseLogic.getLabel(game.phase)} · ${GameLogic.getPlayerSummary(game)}`, 100, 210, 34, 500, dimmed, WIDTH - 200);

		// The table
		ctx.beginPath();
		ctx.arc(CENTRE.x, CENTRE.y, RING + 150, 0, Math.PI * 2);
		ctx.fillStyle = lightColours.controlFace;
		ctx.fill();
		ctx.lineWidth = 3;
		ctx.strokeStyle = lightColours.backgroundDark;
		ctx.stroke();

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
			GrimoireImageLogic.drawSeat(ctx, seat, x, y, discR, arc * 0.92, artwork);

			// Reminders run in towards the centre
			const shown = seat.reminders.slice(0, 5);
			const more = seat.reminders.length - shown.length;
			const labels = [ ...shown, ...(more > 0 ? [ { label: `+${more} more`, role: null, image: null } ] : []) ];
			labels.forEach((reminder, n) => {
				// Clear of the names, which hang inwards on the top half of the table
				const r = RING - discR - 160 - (n * 62);
				if (r < INNER) {
					return;
				}
				const maxWidth = Math.min(340, ((Math.PI * 2 * r) / count) * 0.9);
				const art = reminder.image ? (artwork.get(reminder.image) ?? null) : null;
				GrimoireImageLogic.drawPill(ctx, reminder.label, reminder.role, CENTRE.x + (Math.cos(angle) * r), CENTRE.y + (Math.sin(angle) * r), maxWidth, art);
			});
		});

		// The bluffs, and any Fabled and Loric, along the bottom
		const withArt = (characters: Character[]) => characters.map(c => {
			const url = CharacterLogic.getImage(c);
			return { name: c.name, art: url ? (artwork.get(url) ?? null) : null };
		});
		const footerY = HEIGHT - 90;
		if (game.bluffs.length > 0) {
			ctx.textAlign = 'left';
			GrimoireImageLogic.text(ctx, 'BLUFFS', 100, footerY - 44, 24, 700, dimmed, 800);
			GrimoireImageLogic.drawList(ctx, withArt(game.bluffs), 100, footerY, 'left');
		}
		if (game.otherCharacters.length > 0) {
			ctx.textAlign = 'right';
			GrimoireImageLogic.text(ctx, 'FABLED AND LORIC', WIDTH - 100, footerY - 44, 24, 700, dimmed, 800);
			GrimoireImageLogic.drawList(ctx, withArt(game.otherCharacters), WIDTH - 100, footerY, 'right');
		}
	};

	// Character names in a row, each after its artwork if it has any, starting or ending at x;
	// with no artwork at all, a plain list
	private static drawList = (ctx: CanvasRenderingContext2D, items: { name: string, art: ImageBitmap | null }[], x: number, y: number, align: 'left' | 'right') => {
		const maxWidth = 820;
		const size = 32;
		if (!items.some(i => i.art)) {
			ctx.textAlign = align;
			GrimoireImageLogic.text(ctx, items.map(i => i.name).join(', '), x, y, size, 500, ink, maxWidth);
			return;
		}

		// A long row shrinks as a whole (to two thirds of its size), so the names stay the same size as each other
		const measure = (scale: number) => {
			ctx.font = `500 ${size * scale}px ${font}`;
			const widths = items.map(i => (i.art ? (icon + iconGap) * scale : 0) + ctx.measureText(i.name).width);
			return { widths: widths, total: widths.reduce((sum, w) => sum + w, 0) + (gap * scale * (items.length - 1)) };
		};
		const icon = 52;
		const iconGap = 8;
		const gap = 36;
		const natural = measure(1).total;
		const scale = Math.max(0.67, Math.min(1, maxWidth / natural));
		const { widths, total } = measure(scale);
		// Still too long: each gets an equal share, and long names are cut short
		const share = total > maxWidth ? ((maxWidth + (gap * scale)) / items.length) - (gap * scale) : null;
		const slots = widths.map(w => share ?? w);
		let left = align === 'left' ? x : x - (slots.reduce((sum, w) => sum + w, 0) + (gap * scale * (items.length - 1)));
		items.forEach((item, n) => {
			const iconSize = icon * scale;
			if (item.art) {
				ctx.drawImage(item.art, left, y - (11 * scale) - (iconSize / 2), iconSize, iconSize);
			}
			const textX = item.art ? left + ((icon + iconGap) * scale) : left;
			ctx.textAlign = 'left';
			ctx.font = `500 ${size * scale}px ${font}`;
			ctx.fillStyle = ink;
			ctx.fillText(GrimoireImageLogic.fit(ctx, item.name, slots[ n ] - (textX - left)), textX, y);
			left += slots[ n ] + (gap * scale);
		});
	};

	// A disc in the character's colour with their monogram or artwork, and the player's name and character under it; a dead player is drawn faded
	private static drawSeat = (ctx: CanvasRenderingContext2D, seat: ImageSeat, x: number, y: number, r: number, width: number, artwork: Artwork) => {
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
		const art = seat.character?.image ? (artwork.get(seat.character.image) ?? null) : null;
		if (art) {
			// Inside the ring
			const size = r * 1.84;
			ctx.drawImage(art, x - (size / 2), y - (size / 2), size, size);
		} else if (seat.character) {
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

	// A reminder: a rounded label with a dot in the colour of the character that placed it, or their artwork
	private static drawPill = (ctx: CanvasRenderingContext2D, label: string, role: RoleType | null, x: number, y: number, maxWidth: number, art: ImageBitmap | null) => {
		const size = 28;
		const dot = art ? 40 : (role ? 14 : 0);
		ctx.font = `600 ${size}px ${font}`;
		const text = GrimoireImageLogic.fit(ctx, label, maxWidth - 36 - dot);
		// The artwork sits closer to the edge than a dot does
		const width = ctx.measureText(text).width + (art ? 8 + dot + 6 + 18 : 36 + (dot ? dot + 10 : 0));
		const height = 50;
		const left = x - (width / 2);

		ctx.beginPath();
		ctx.roundRect(left, y - (height / 2), width, height, height / 2);
		ctx.fillStyle = lightColours.background;
		ctx.fill();
		ctx.lineWidth = 2;
		ctx.strokeStyle = lightColours.controlBorder;
		ctx.stroke();

		let textX = left + (art ? 8 : 18);
		if (art) {
			ctx.drawImage(art, textX, y - (dot / 2), dot, dot);
			textX += dot + 6;
		} else if (role) {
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
