// Regenerates the Help page's screenshots in public/help/.
//
//   npm run screenshots              all of them
//   npm run screenshots ink night    just these (the game is still played through, so they match)
//
// It starts the app's dev server, opens it in headless Chrome (your installed Chrome; set CHROME_PATH to use another),
// and plays through the same 8-player Trouble Brewing game each time, taking a picture at each step the Help page shows.
// It uses a fresh browser profile, so your own saved games and scripts are never touched.
// To add a screenshot: give a Help topic a `screenshot` id in src/data/help.ts, then take a picture with that id below.

import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'help');
const only = process.argv.slice(2);

// The table: seat, name and character, clockwise from seat 1
const TABLE = [
	[ 'Ada', 'Empath' ],
	[ 'Basil', 'Poisoner' ],
	[ 'Cora', 'Fortune Teller' ],
	[ 'Dev', 'Washerwoman' ],
	[ 'Esme', 'Imp' ],
	[ 'Finn', 'Recluse' ],
	[ 'Gwen', 'Monk' ],
	[ 'Hugo', 'Undertaker' ]
];
const BLUFFS = [ 'Chef', 'Virgin', 'Saint' ];

// Helpers the steps use inside the page
const pageHelpers = () => {
	const wait = ms => new Promise(r => setTimeout(r, ms));
	const buttons = () => [ ...document.querySelectorAll('button') ];
	const button = text => buttons().find(b => (b.textContent.trim() === text) || (b.getAttribute('aria-label') === text));
	const click = async text => {
		const b = button(text);
		if (!b) {
			throw new Error(`No button: ${text}`);
		}
		b.click();
		await wait(250);
	};
	// A confirm button can share its label with the button that opened it; the confirm comes later in the page
	const confirm = async text => {
		const b = buttons().filter(x => (x.textContent.trim() === text) || (x.getAttribute('aria-label') === text)).at(-1);
		if (!b) {
			throw new Error(`No button: ${text}`);
		}
		b.click();
		await wait(250);
	};
	const radio = async text => {
		const r = [ ...document.querySelectorAll('[role=radio], [role=tab]') ].find(e => e.textContent.trim().startsWith(text) || (e.getAttribute('aria-label') ?? '').startsWith(text));
		if (!r) {
			throw new Error(`No option: ${text}`);
		}
		r.click();
		await wait(250);
	};
	const section = async text => {
		const s = [ ...document.querySelectorAll('nav[aria-label="Part of the script"] button') ].find(b => b.textContent.trim().startsWith(text));
		if (!s) {
			throw new Error(`No section: ${text}`);
		}
		s.click();
		await wait(250);
	};
	const seat = name => {
		const s = [ ...document.querySelectorAll('path[role=button]') ].find(p => {
			const label = p.getAttribute('aria-label') ?? '';
			return (label === name) || label.startsWith(`${name},`);
		});
		if (!s) {
			throw new Error(`No seat: ${name}`);
		}
		return s;
	};
	const tapSeat = async name => {
		seat(name).dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await wait(200);
	};
	const centre = element => {
		const r = element.getBoundingClientRect();
		return { x: r.x + (r.width / 2), y: r.y + (r.height / 2) };
	};
	const pointer = (element, type, x, y, id = 7) => element.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: id, pointerType: 'touch' }));
	// A card whose text includes this (eg a setup reminder), or a character card whose first line is exactly this name
	const card = text => [ ...document.querySelectorAll('div[role=button]') ].find(d => d.innerText.includes(text));
	const character = name => [ ...document.querySelectorAll('div[role=button]') ].find(d => d.innerText.split('\n').some(line => line.trim() === name));
	// Anything shown to a player closes only when its button is held
	const closeReveal = async () => {
		const hold = document.querySelector('[role=dialog] button[aria-label="Hold To Close"]');
		if (hold) {
			hold.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 5, pointerType: 'touch' }));
			await wait(1150);
			hold.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 5, pointerType: 'touch' }));
		}
		await wait(250);
	};
	window.help = { wait, buttons, button, click, confirm, radio, section, seat, tapSeat, centre, pointer, card, character, closeReveal };
};

const main = async () => {
	await mkdir(outDir, { recursive: true });

	const server = await createServer({ root: root, logLevel: 'error', server: { port: 5199, strictPort: false } });
	await server.listen();
	const url = server.resolvedUrls.local[ 0 ];

	const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
	const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, colorScheme: 'light', reducedMotion: 'reduce' });
	const page = await context.newPage();
	await page.addInitScript(pageHelpers);

	const run = (fn, arg) => page.evaluate(fn, arg);
	const shot = async (id, clip) => {
		if (only.length && !only.includes(id)) {
			return;
		}
		// Undo notes only belong in the picture about undo
		if (id !== 'undo') {
			await run(() => help.button('Dismiss')?.click());
		}
		await page.waitForTimeout(400);
		// JPEG keeps the set small enough to keep offline; shown at about half width on the Help page, 1x is still sharp.
		// A string picks out one element (eg a sheet) to photograph on its own; a box crops the page.
		const options = { path: path.join(outDir, `${id}.jpg`), type: 'jpeg', quality: 85 };
		if (typeof clip === 'string') {
			await page.locator(clip).first().screenshot(options);
		} else {
			await page.screenshot({ ...options, clip: clip });
		}
		console.log(`  ${id}.jpg`);
	};
	const sheet = '[role=dialog][aria-modal=true]';

	try {
		await page.goto(url);
		await page.waitForSelector('text=Grimwright');

		// Settings
		await run(() => help.click('Settings'));
		await shot('settings', sheet);
		await page.keyboard.press('Escape');

		// Setup: players and script, then the bag
		await run(() => help.click('Start A New Game'));
		await shot('setup-players');
		await run(async () => {
			await help.click('Next: Script');
			await help.radio('Trouble Brewing');
			await help.click('Next: Bag');
		});
		await run(async ({ table, bluffs }) => {
			for (const [ , character ] of table) {
				await help.click(`Add ${character}`);
			}
			// Bluffs are chips in their own section of the bag
			const bluffSection = [ ...document.querySelectorAll('section') ].find(s => s.textContent.trim().startsWith('Bluffs:'));
			for (const character of bluffs) {
				const chip = [ ...(bluffSection?.querySelectorAll('button[aria-pressed]') ?? []) ].find(b => b.innerText.split('\n').some(line => line.trim() === character));
				if (!chip) {
					throw new Error(`No bluff: ${character}`);
				}
				chip.click();
				await help.wait(250);
			}
		}, { table: TABLE, bluffs: BLUFFS });
		await shot('setup-bag');
		await run(() => help.click('Start'));

		// Names and seats
		for (let i = 0; i < TABLE.length; i++) {
			await page.fill(`#player-name-${i}`, TABLE[ i ][ 0 ]);
		}
		await page.locator('body').click({ position: { x: 5, y: 5 } });
		// Drawing from the bag: the first player's tokens, before anyone has a character; Escape closes it without a draw
		await run(async () => {
			await help.radio('Assign Characters');
			await help.click('Pass The iPad To Draw');
		});
		await page.getByRole('dialog', { name: 'Draw characters from the bag' }).click({ position: { x: 590, y: 300 } });
		await shot('pass-draw');
		await page.keyboard.press('Escape');
		await run(async table => {
			await help.radio('Assign Characters');
			for (const [ name, character ] of table.slice(0, 5)) {
				help.character(character).click();
				await help.wait(100);
				await help.tapSeat(name);
			}
			// Leave the next character picked, ready to tap its seat
			help.character(table[ 5 ][ 1 ]).click();
			await help.wait(200);
		}, TABLE);
		await shot('seating');
		await run(async table => {
			// The sixth character is already picked
			await help.tapSeat(table[ 5 ][ 0 ]);
			for (const [ name, character ] of table.slice(6)) {
				help.character(character).click();
				await help.wait(100);
				await help.tapSeat(name);
			}
			// Setup reminders: the Washerwoman's two, and the Fortune Teller's red herring
			await help.radio('Add Reminders');
			for (const [ reminder, name ] of [ [ ': Townsfolk', 'Cora' ], [ ': Wrong', 'Hugo' ], [ ': Red herring', 'Gwen' ] ]) {
				help.card(reminder).click();
				await help.wait(100);
				await help.tapSeat(name);
			}
			await help.click('Begin Game');
		}, TABLE);

		// A new builder starts with its first type selected and keeps Show in the footer.
		await page.getByRole('button', { name: 'Reveal', exact: true }).click();
		const groupBuilder = page.getByRole('dialog', { name: 'Show to group' });
		await groupBuilder.waitFor();
		const revealTypes = groupBuilder.getByRole('radiogroup', { name: 'Choose what to show' });
		const types = revealTypes.getByRole('radio');
		assert.equal(await revealTypes.getByRole('radio', { name: 'You Are' }).getAttribute('aria-checked'), 'true');
		assert.equal(await groupBuilder.getByRole('heading', { name: 'Show to group · You Are' }).count(), 1);
		assert.equal(await groupBuilder.getByPlaceholder('Text shown to the player').inputValue(), 'You are');
		assert.equal(await groupBuilder.getByRole('button', { name: 'Cancel' }).count(), 0);
		assert.equal(await groupBuilder.locator('footer').getByRole('button', { name: 'Show', exact: true }).count(), 1);
		const wideCount = await types.count();
		const layout = await revealTypes.evaluate(element => ({
			clientWidth: element.clientWidth,
			scrollWidth: element.scrollWidth,
			rows: new Set(Array.from(element.querySelectorAll('[role=radio]'), option => option.getBoundingClientRect().top)).size
		}));
		assert.ok(layout.scrollWidth <= layout.clientWidth, `Wide selector overflows: ${JSON.stringify(layout)}`);
		assert.equal(layout.rows, 1);
		await page.setViewportSize({ width: 430, height: 820 });
		await page.waitForFunction(count => document.querySelectorAll('[aria-label="Choose what to show"] [role=radio]').length < count, wideCount);
		const narrowCount = await types.count();
		const narrowLayout = await revealTypes.evaluate(element => ({ scrollWidth: element.scrollWidth, clientWidth: element.clientWidth }));
		assert.ok(narrowCount > 0 && narrowCount < wideCount);
		assert.ok(narrowLayout.scrollWidth <= narrowLayout.clientWidth);
		const typeRow = revealTypes.locator('../..');
		const overflowButton = typeRow.getByRole('button');
		await overflowButton.click();
		const moreTypes = typeRow.getByRole('dialog');
		const chooseRevealType = async name => {
			const visible = revealTypes.getByRole('radio', { name: name, exact: true });
			if (await visible.count()) {
				await visible.click();
			} else {
				await overflowButton.click();
				await moreTypes.getByRole('radio', { name: name, exact: true }).click();
			}
		};
		assert.equal(await moreTypes.getByRole('radio').count(), 12 - narrowCount);
		await moreTypes.getByRole('radio', { name: 'Text', exact: true }).click();
		assert.equal(await groupBuilder.getByRole('heading', { name: 'Show to group · Text' }).count(), 1);
		await groupBuilder.getByPlaceholder('Text shown to the player').fill('A custom message');
		await page.setViewportSize({ width: 1180, height: 820 });
		await page.waitForFunction(count => document.querySelectorAll('[aria-label="Choose what to show"] [role=radio]').length === count, wideCount);
		assert.equal(await revealTypes.getByRole('radio', { name: 'Text', exact: true }).getAttribute('aria-checked'), 'true');
		assert.equal(await groupBuilder.getByPlaceholder('Text shown to the player').inputValue(), 'A custom message');
		const builderBody = groupBuilder.locator(':scope > div').nth(1);
		const textHeight = (await builderBody.boundingBox()).height;
		assert.ok(textHeight >= 400, `Builder content is only ${textHeight}px tall`);
		await chooseRevealType('Number');
		assert.equal((await builderBody.boundingBox()).height, textHeight);
		await chooseRevealType('Text');
		assert.equal((await builderBody.boundingBox()).height, textHeight);
		await revealTypes.getByRole('radio', { name: 'Text', exact: true }).focus();
		await page.setViewportSize({ width: 430, height: 820 });
		await page.waitForFunction(count => document.querySelectorAll('[aria-label="Choose what to show"] [role=radio]').length < count, wideCount);
		assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Text selected');
		await overflowButton.click();
		assert.equal(await moreTypes.getByRole('radio', { name: 'Text', exact: true }).getAttribute('aria-checked'), 'true');
		await page.keyboard.press('Escape');
		await page.setViewportSize({ width: 1180, height: 820 });
		await page.waitForFunction(count => document.querySelectorAll('[aria-label="Choose what to show"] [role=radio]').length === count, wideCount);
		await groupBuilder.focus();
		await page.keyboard.press('Space');
		assert.equal(await page.getByRole('dialog', { name: 'Shown to player' }).count(), 0);
		await chooseRevealType('Demon Is');
		assert.equal(await groupBuilder.getByRole('heading', { name: 'Show to group · Demon Is' }).count(), 1);
		assert.equal(await groupBuilder.getByPlaceholder('Text shown to the player').inputValue(), 'Your Demon is');
		assert.equal(await groupBuilder.locator('button[aria-pressed]', { hasText: 'Esme' }).getAttribute('aria-pressed'), 'true');
		await groupBuilder.getByPlaceholder('Text shown to the player').fill('A custom Demon');
		await revealTypes.getByRole('radio', { name: 'Number', exact: true }).click();
		await chooseRevealType('Demon Is');
		assert.equal(await groupBuilder.getByPlaceholder('Text shown to the player').inputValue(), 'A custom Demon');
		await chooseRevealType('Minions Are');
		assert.equal(await groupBuilder.getByPlaceholder('Text shown to the player').inputValue(), 'Your Minions are');
		assert.equal(await groupBuilder.locator('button[aria-pressed]', { hasText: 'Basil' }).getAttribute('aria-pressed'), 'true');
		await chooseRevealType('Bluffs Are');
		assert.equal(await groupBuilder.getByPlaceholder('Text shown to the player').inputValue(), 'These characters are not in play');
		// A long list of characters sits behind a button that names what's selected, and opens them in an overlay
		const bluffsButton = groupBuilder.getByRole('button', { name: /Chef/ });
		for (const bluff of [ 'Chef', 'Virgin', 'Saint' ]) {
			assert.match(await bluffsButton.textContent(), new RegExp(`\\b${bluff}\\b`));
		}
		await bluffsButton.click();
		const bluffsSheet = page.getByRole('dialog', { name: 'These characters are not in play' });
		for (const bluff of [ 'Chef', 'Virgin', 'Saint' ]) {
			assert.equal(await bluffsSheet.locator('button[aria-pressed]').getByText(bluff, { exact: true }).locator('xpath=ancestor-or-self::button[1]').getAttribute('aria-pressed'), 'true');
		}
		await bluffsSheet.getByRole('radio', { name: 'Demon', exact: true }).click();
		assert.equal(await bluffsSheet.locator('button[aria-pressed]').count(), 1);
		await page.keyboard.press('Escape');
		assert.equal(await bluffsSheet.count(), 0);
		assert.equal(await groupBuilder.count(), 1);
		await page.setViewportSize({ width: 1180, height: 320 });
		await revealTypes.getByRole('radio', { name: 'Character', exact: true }).click();
		const footerBefore = await groupBuilder.locator('footer').boundingBox();
		const scroll = await builderBody.evaluate(element => {
			element.scrollTop = element.scrollHeight;
			return { top: element.scrollTop, client: element.clientHeight, height: element.scrollHeight };
		});
		const footerAfter = await groupBuilder.locator('footer').boundingBox();
		assert.ok(scroll.height > scroll.client && scroll.top > 0);
		assert.equal(footerBefore.y, footerAfter.y);
		await page.setViewportSize({ width: 1180, height: 820 });
		await revealTypes.getByRole('radio', { name: 'Number', exact: true }).click();
		await groupBuilder.getByRole('button', { name: 'More number' }).click();
		await groupBuilder.getByPlaceholder('Text shown to the player').fill('A custom number');
		await revealTypes.getByRole('radio', { name: 'Number', exact: true }).focus();
		await page.keyboard.press('ArrowRight');
		assert.equal(await revealTypes.getByRole('radio', { name: 'Text', exact: true }).getAttribute('aria-checked'), 'true');
		await page.keyboard.press('ArrowLeft');
		assert.equal(await revealTypes.getByRole('radio', { name: 'Number', exact: true }).getAttribute('aria-checked'), 'true');
		await revealTypes.getByRole('radio', { name: 'Player', exact: true }).click();
		await revealTypes.getByRole('radio', { name: 'Number', exact: true }).click();
		assert.equal(await groupBuilder.getByPlaceholder('Text shown to the player').inputValue(), 'A custom number');
		assert.equal(await groupBuilder.getByRole('group', { name: 'Number' }).locator('output').textContent(), '1');
		await groupBuilder.locator('footer').getByRole('button', { name: 'Show', exact: true }).click();
		const groupReveal = page.getByRole('dialog', { name: 'Shown to player' });
		assert.equal(await groupReveal.getByText('1', { exact: true }).count(), 1);
		assert.equal(await groupBuilder.count(), 0);
		await page.keyboard.press('Escape');
		assert.equal(await groupReveal.isVisible(), true);
		// A tap doesn't close a reveal; only holding its button does
		await groupReveal.click({ position: { x: 100, y: 100 } });
		assert.equal(await groupReveal.isVisible(), true);
		await run(() => help.closeReveal());
		assert.equal(await groupBuilder.isVisible(), true);
		await page.keyboard.press('Escape');
		assert.equal(await groupBuilder.count(), 0);
		assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), 'Reveal');
		await page.getByRole('button', { name: 'Reveal', exact: true }).click();
		assert.equal(await revealTypes.getByRole('radio', { name: 'You Are' }).getAttribute('aria-checked'), 'true');
		await groupBuilder.locator('footer').getByRole('button', { name: 'Show', exact: true }).click();
		assert.equal(await groupReveal.getByText('You are', { exact: true }).count(), 1);
		// A tap doesn't close a reveal; only holding its button does
		await groupReveal.click({ position: { x: 100, y: 100 } });
		assert.equal(await groupReveal.isVisible(), true);
		await run(() => help.closeReveal());
		assert.equal(await groupBuilder.isVisible(), true);
		await page.mouse.click(5, 5);
		assert.equal(await groupBuilder.count(), 0);
		await page.getByRole('button', { name: 'Reveal', exact: true }).click();
		await page.keyboard.press('p');
		assert.equal(await groupBuilder.count(), 0);
		const unhide = page.getByRole('button', { name: 'Hold To Show' });
		await unhide.hover();
		await page.mouse.down();
		await page.waitForTimeout(1100);
		await page.mouse.up();

		// Night 1: the Poisoner chooses, then the Fortune Teller
		await run(() => help.radio('Poisoner'));
		await shot('night');
		await run(async () => {
			// The Poisoner answers on the reveal screen
			await help.click('Show');
			document.querySelector('[role=dialog] [role=button][aria-label="Ada"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
			await help.wait(250);
			await help.click('Confirm');
			// The hand-back cover needs a tap to close
			await help.closeReveal();
		});
		// The reminder to place is offered in the step, below the answered choice
		await shot('night-choice');
		await run(async () => {
			await help.click('Place Reminder');
			await help.radio('Fortune Teller');
			// The Fortune Teller points, and their choice is tapped on the circle
			await help.tapSeat('Gwen');
			await help.tapSeat('Dev');
			await help.confirm('Done');
			[ ...document.querySelectorAll('div') ].find(d => d.textContent === 'Worked out from the grimoire')?.scrollIntoView({ block: 'center' });
		});
		await shot('night-answer');

		// Day 1
		await run(() => help.click('End Night 1'));
		await shot('undo', { x: 0, y: 0, width: 1180, height: 400 });
		await run(async () => {
			help.button('Dismiss')?.click();
			const finn = help.seat('Finn');
			const at = help.centre(finn);
			help.pointer(finn, 'pointerdown', at.x, at.y);
			await help.wait(700);
		});
		await shot('seat-menu');
		await run(async () => {
			const finn = help.seat('Finn');
			const at = help.centre(finn);
			help.pointer(finn, 'pointerup', at.x, at.y);
			await help.wait(100);
			await help.click('Mark Dead');
		});
		await shot('grimoire');
		await run(async () => {
			await help.click('Choose a lens');
			await help.click('Health');
		});
		await shot('lens-health');
		await run(async () => {
			// The lens button shows the lens it's on; tapping it again goes back to Info
			await help.click('Health');
			await help.tapSeat('Ada');
		});
		await shot('inspector');
		await run(async () => {
			await help.click('Close');
			// A ring round Cora and Dev, who might both claim to be the Washerwoman
			await help.click('Draw with a finger (Apple Pencil always draws)');
			const ring = help.seat('Ada').closest('svg').parentElement;
			const box = ring.getBoundingClientRect();
			const cx = box.x + (box.width / 2);
			const cy = box.y + (box.height / 2);
			const r = box.width * 0.4;
			const start = Math.PI * 0.05;
			const end = Math.PI * 0.95;
			const point = t => ({ x: cx + (r * Math.sin(t)), y: cy - (r * Math.cos(t)) });
			let p = point(start);
			help.pointer(ring, 'pointerdown', p.x, p.y, 9);
			for (let i = 1; i <= 30; i++) {
				p = point(start + ((end - start) * i / 30));
				help.pointer(ring, 'pointermove', p.x, p.y, 9);
			}
			help.pointer(ring, 'pointerup', p.x, p.y, 9);
			await help.wait(200);
			await help.click('Stop drawing with a finger');
		});
		await shot('ink');
		await run(async () => {
			await help.click('Clear this phase\'s ink');
			await help.click('New Nomination');
			await help.tapSeat('Cora');
		});
		await shot('day-nominate');
		await run(async () => {
			// Picking the nominee opens the vote
			await help.tapSeat('Esme');
			for (const name of [ 'Ada', 'Dev', 'Gwen', 'Finn' ]) {
				await help.tapSeat(name);
			}
		});
		await shot('day-vote');
		await run(async () => {
			await help.click('Close The Vote');
			await help.click('History');
			await help.click('Look back at the end of Night 1');
		});
		await shot('look-back');
		await run(async () => {
			await help.click('Back To Now');
			await help.tapSeat('Dev');
		});
		const playerSidebar = page.getByRole('region', { name: 'Dev, seat 4' });
		const playerHeader = playerSidebar.locator(':scope > div').first();
		const showToPlayer = playerHeader.getByRole('button', { name: 'Show to player' });
		assert.equal(await showToPlayer.textContent(), '');
		assert.equal(await playerHeader.getByRole('button', { name: 'Close' }).count(), 1);
		assert.equal(await playerSidebar.getByRole('button', { name: 'Show to player' }).count(), 1);
		await showToPlayer.click();
		const playerBuilder = page.getByRole('dialog', { name: /^Show to Dev · / });
		await playerBuilder.waitFor();
		const playerTypes = playerBuilder.getByRole('radiogroup', { name: 'Choose what to show' });
		assert.equal(await playerTypes.getByRole('radio', { name: 'You Are' }).getAttribute('aria-checked'), 'true');
		assert.equal(await playerBuilder.getByRole('heading', { name: 'Show to Dev · You Are' }).count(), 1);
		assert.equal(await playerBuilder.getByRole('button', { name: 'Washerwoman', exact: true }).count(), 1);
		await playerTypes.getByRole('radio', { name: 'Player', exact: true }).click();
		await run(async () => {
			const esme = [ ...document.querySelectorAll('button[aria-pressed]') ].find(b => b.innerText.split('\n').some(line => line.trim() === 'Esme'));
			if (!esme) {
				throw new Error('No player option: Esme');
			}
			esme.click();
			await help.wait(100);
			await help.click('Show');
		});
		await shot('reveal');
		const playerReveal = page.getByRole('dialog', { name: 'Shown to player' });
		assert.ok(await playerReveal.getByText('Esme', { exact: true }).count() > 0);
		assert.ok(await playerReveal.getByText('You', { exact: true }).count() > 0);
		await run(() => help.closeReveal());
		assert.equal(await playerBuilder.isVisible(), true);
		await playerBuilder.getByRole('button', { name: 'Close' }).click();
		await run(async () => {
			await help.click('Close');
			await help.click('Script');
		});
		await shot('script');
		await page.keyboard.press('Escape');
		await run(() => help.click('More'));
		await shot('menu', { x: 640, y: 0, width: 540, height: 620 });
		await page.keyboard.press('Escape');
		await run(() => help.click('Hide'));
		await shot('privacy');
		const hold = page.getByRole('button', { name: 'Hold To Show' });
		await hold.hover();
		await page.mouse.down();
		await page.waitForTimeout(1100);
		await page.mouse.up();
		// After the game: finish it, look at the first night with the Fortune Teller's players picked out, then pick it up again
		await run(async () => {
			await help.click('More');
			await help.click('Finish Game');
			await help.confirm('Finish Game');
			await help.radio('Good');
			// Setup comes first, then Night 1
			await help.click('Next phase');
			[ ...document.querySelectorAll('button[aria-pressed]') ].find(b => b.innerText.includes('(Fortune Teller):'))?.click();
			await help.wait(200);
		});
		await shot('postgame');
		await run(() => help.click('Back To Day 1'));
		await run(() => help.click('Home (the game is saved)'));
		await shot('home');

		// Game types: a Whale Buffet game with the same players, dealt types and some recorded picks
		await run(async () => {
			await help.click('Start A New Game');
			// The buffets start with every character as the pool, so setup goes straight on to dealing types
			await help.radio('Whale Buffet');
			await help.click('Next: Types');
			await help.click('Fill Randomly');
		});
		await shot('setup-types');
		await run(async () => {
			await help.click('Start');
			await help.click('Replace It');
		});
		for (let i = 0; i < TABLE.length; i++) {
			await page.fill(`#player-name-${i}`, TABLE[ i ][ 0 ]);
		}
		await page.locator('body').click({ position: { x: 5, y: 5 } });
		await run(() => help.radio('Record Picks'));
		// Each player picks the first character offered, so two players dealt the same type pick the same character
		for (const [ name ] of TABLE.slice(0, 6)) {
			await page.getByRole('button', { name: `Record ${name}'s pick` }).click();
			await page.getByRole('dialog', { name: `${name} picks` }).getByRole('radio').first().click();
		}
		// Cora is asked to reconsider, and picks again; then the warning about a character picked twice is brought into view
		await page.getByRole('button', { name: /^Ask Cora to reconsider/ }).click();
		await page.getByRole('button', { name: 'Record Cora\'s pick' }).click();
		// Types are dealt at random, and a type with one character (eg the Demon) has no second choice
		const coraOptions = page.getByRole('dialog', { name: 'Cora picks' }).getByRole('radio');
		await coraOptions.first().waitFor();
		await coraOptions.nth((await coraOptions.count()) > 1 ? 1 : 0).click();
		await page.getByText('might be drunk').first().scrollIntoViewIfNeeded();
		await shot('buffet-picks');
		// The last player, who hasn't picked, is shown their type, then chooses from the row of cards; Escape closes it without a pick
		{
			const [ last ] = TABLE[ TABLE.length - 1 ];
			await page.getByRole('button', { name: `Show ${last} their type and let them pick` }).click();
			// The hand-over cover needs a tap
			await page.getByRole('dialog').click({ position: { x: 590, y: 300 } });
			const whaleOptions = page.getByRole('dialog').getByRole('option');
			await whaleOptions.first().waitFor();
			await whaleOptions.nth((await whaleOptions.count()) > 1 ? 1 : 0).click();
			await shot('whale-pick');
			await page.keyboard.press('Escape');
		}
		await run(() => help.click('Home (the game is saved)'));

		// Sushi Buffet: the same players draft; Ada, first in the draft order, is offered three characters and picks one
		await run(async () => {
			await help.click('Start A New Game');
			await help.radio('Sushi Buffet');
			await help.click('Next: Draft');
		});
		await page.getByText('Offers', { exact: true }).scrollIntoViewIfNeeded();
		await shot('setup-draft');
		await run(async () => {
			await help.click('Start');
			await help.click('Replace It');
		});
		for (let i = 0; i < TABLE.length; i++) {
			await page.fill(`#player-name-${i}`, TABLE[ i ][ 0 ]);
		}
		await page.locator('body').click({ position: { x: 5, y: 5 } });
		await run(async () => {
			await help.radio('Draft');
			await help.click('Show To Ada');
			// The hand-over cover needs a tap
			document.querySelector('[role=dialog]').click();
			await help.wait(250);
			document.querySelector('[role=dialog] button[aria-pressed]').click();
			await help.wait(250);
		});
		await shot('draft-offer');
		await run(async () => {
			help.buttons().find(b => b.textContent.trim().startsWith('Confirm The')).click();
			await help.wait(250);
			// The pass-back cover needs its button held to close
			await help.closeReveal();
		});
		await shot('draft-panel');
		await run(() => help.click('Home (the game is saved)'));

		// Scripts
		await run(async () => {
			await help.click('Scripts & Characters');
			await help.radio('Trouble Brewing');
		});
		await shot('browse');
		await run(() => help.click('New Script'));
		await page.fill('input[placeholder="Script name"]', 'Lantern Light');
		await run(async () => {
			// The editor opens on the script's details; characters are on their own section
			await help.section('Characters');
			for (const character of [ 'Chef', 'Empath', 'Fortune Teller', 'Butler', 'Spy', 'Imp' ]) {
				await help.click(`Add ${character}`);
			}
		});
		await shot('editor');
		await run(async () => {
			await help.click('Done');
			await help.radio('Characters');
			await help.radio('Acrobat');
		});
		await shot('browse-characters');
	} finally {
		await browser.close();
		await server.close();
	}
};

main().catch(error => {
	console.error(error);
	process.exit(1);
});
