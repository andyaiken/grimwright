// A small PDF writer: text in the standard Helvetica fonts, filled circles, lines, rectangles and images.
// Enough for a printable script sheet, with nothing to download or install.
// Coordinates are in points (1/72 inch) from the top left of the page.

export type PDFFont = 'regular' | 'bold' | 'oblique';

// A colour as '#rrggbb'
export type PDFColour = string;

// A picture ready to embed: its pixels as RGB and its transparency as greyscale, each Flate (zlib) compressed
export interface PDFImage {
	width: number;
	height: number;
	rgb: Uint8Array;
	alpha: Uint8Array;
}

const fontNames: Record<PDFFont, string> = {
	regular: 'Helvetica',
	bold: 'Helvetica-Bold',
	oblique: 'Helvetica-Oblique'
};

// Characters outside Latin-1 that the standard fonts' WinAnsi encoding still has
const winAnsi: Record<string, number> = {
	'€': 0x80,
	'‚': 0x82,
	'ƒ': 0x83,
	'„': 0x84,
	'…': 0x85,
	'†': 0x86,
	'‡': 0x87,
	'ˆ': 0x88,
	'‰': 0x89,
	'Š': 0x8A,
	'‹': 0x8B,
	'Œ': 0x8C,
	'Ž': 0x8E,
	'‘': 0x91,
	'’': 0x92,
	'“': 0x93,
	'”': 0x94,
	'•': 0x95,
	'–': 0x96,
	'—': 0x97,
	'˜': 0x98,
	'™': 0x99,
	'š': 0x9A,
	'›': 0x9B,
	'œ': 0x9C,
	'ž': 0x9E,
	'Ÿ': 0x9F
};

// Helvetica's metrics match Arial's, so the browser can measure text for us
let measureContext: CanvasRenderingContext2D | null | undefined;

export class PDFWriter {
	readonly width: number;
	readonly height: number;
	private pages: string[][] = [];
	// Each image is held once, however many times it's drawn, and named Im1, Im2 ...
	private images = new Map<string, { name: string, image: PDFImage }>();

	constructor(width: number, height: number) {
		this.width = width;
		this.height = height;
		this.addPage();
	}

	get pageCount() {
		return this.pages.length;
	}

	addPage = () => {
		this.pages.push([]);
	};

	private get ops() {
		return this.pages[ this.pages.length - 1 ];
	}

	// The width of the text in points
	measure = (text: string, font: PDFFont, size: number) => {
		if (measureContext === undefined) {
			measureContext = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
		}
		if (!measureContext) {
			return text.length * size * 0.52;
		}
		const weight = font === 'bold' ? 'bold ' : font === 'oblique' ? 'italic ' : '';
		measureContext.font = `${weight}100px Helvetica, Arial, sans-serif`;
		return measureContext.measureText(text).width * size / 100;
	};

	// Breaks the text into lines no wider than the width
	wrap = (text: string, font: PDFFont, size: number, width: number): string[] => {
		const lines: string[] = [];
		text.split('\n').forEach(paragraph => {
			let line = '';
			paragraph.split(/\s+/).filter(w => w.length > 0).forEach(word => {
				const candidate = line ? `${line} ${word}` : word;
				if (line && (this.measure(candidate, font, size) > width)) {
					lines.push(line);
					line = word;
				} else {
					line = candidate;
				}
			});
			lines.push(line);
		});
		return lines;
	};

	// Text with its baseline at y
	text = (text: string, x: number, y: number, font: PDFFont, size: number, colour: PDFColour = '#000000', align: 'left' | 'center' = 'left') => {
		const left = align === 'center' ? x - (this.measure(text, font, size) / 2) : x;
		this.ops.push(`BT ${this.fill(colour)} /${this.fontKey(font)} ${num(size)} Tf ${num(left)} ${num(this.height - y)} Td (${encode(text)}) Tj ET`);
	};

	line = (x1: number, y1: number, x2: number, y2: number, colour: PDFColour, thickness: number) => {
		this.ops.push(`${this.stroke(colour)} ${num(thickness)} w ${num(x1)} ${num(this.height - y1)} m ${num(x2)} ${num(this.height - y2)} l S`);
	};

	rect = (x: number, y: number, width: number, height: number, colour: PDFColour) => {
		this.ops.push(`${this.fill(colour)} ${num(x)} ${num(this.height - y - height)} ${num(width)} ${num(height)} re f`);
	};

	// A filled circle, with an optional ring drawn just inside its edge
	circle = (cx: number, cy: number, r: number, fill: PDFColour, ring?: { colour: PDFColour, thickness: number }) => {
		this.ops.push(`${this.fill(fill)} ${circlePath(cx, this.height - cy, r)} f`);
		if (ring) {
			this.ops.push(`${this.stroke(ring.colour)} ${num(ring.thickness)} w ${circlePath(cx, this.height - cy, r - (ring.thickness / 2))} S`);
		}
	};

	// Makes an image available to draw by its key
	addImage = (key: string, image: PDFImage) => {
		if (!this.images.has(key)) {
			this.images.set(key, { name: `Im${this.images.size + 1}`, image: image });
		}
	};

	hasImage = (key: string) => this.images.has(key);

	// An image added with addImage, stretched to the box; does nothing for an unknown key
	image = (key: string, x: number, y: number, width: number, height: number) => {
		const entry = this.images.get(key);
		if (entry) {
			this.ops.push(`q ${num(width)} 0 0 ${num(height)} ${num(x)} ${num(this.height - y - height)} cm /${entry.name} Do Q`);
		}
	};

	// Fetches a picture (any format the browser can show) and gets it ready to embed at size x size pixels;
	// null if it can't be fetched or drawn, eg offline, so the caller can draw something else
	static loadImage = async (url: string, size: number): Promise<PDFImage | null> => {
		try {
			const response = await fetch(url);
			if (!response.ok) {
				return null;
			}
			const bitmap = await createImageBitmap(await response.blob());
			const canvas = document.createElement('canvas');
			canvas.width = size;
			canvas.height = size;
			const context = canvas.getContext('2d');
			if (!context) {
				return null;
			}
			// Fitted into the square, keeping its shape
			const scale = Math.min(size / bitmap.width, size / bitmap.height);
			const w = bitmap.width * scale;
			const h = bitmap.height * scale;
			context.drawImage(bitmap, (size - w) / 2, (size - h) / 2, w, h);
			const pixels = context.getImageData(0, 0, size, size).data;
			const rgb = new Uint8Array(size * size * 3);
			const alpha = new Uint8Array(size * size);
			for (let n = 0; n < size * size; ++n) {
				rgb[ n * 3 ] = pixels[ n * 4 ];
				rgb[ (n * 3) + 1 ] = pixels[ (n * 4) + 1 ];
				rgb[ (n * 3) + 2 ] = pixels[ (n * 4) + 2 ];
				alpha[ n ] = pixels[ (n * 4) + 3 ];
			}
			return { width: size, height: size, rgb: await deflate(rgb), alpha: await deflate(alpha) };
		} catch {
			return null;
		}
	};

	// The finished file
	toBytes = (title: string): Uint8Array<ArrayBuffer> => {
		const objects: string[] = [];
		const add = (body: string) => {
			objects.push(body);
			return objects.length;
		};

		const catalog = add('');
		const pagesRoot = add('');
		const fonts = (Object.keys(fontNames) as PDFFont[])
			.map(f => `/${this.fontKey(f)} ${add(`<< /Type /Font /Subtype /Type1 /BaseFont /${fontNames[ f ]} /Encoding /WinAnsiEncoding >>`)} 0 R`)
			.join(' ');
		// Each image's transparency is a separate greyscale image (its soft mask)
		const images = Array.from(this.images.values())
			.map(({ name, image }) => {
				const size = `/Width ${image.width} /Height ${image.height} /BitsPerComponent 8 /Filter /FlateDecode`;
				const mask = add(`<< /Type /XObject /Subtype /Image ${size} /ColorSpace /DeviceGray /Length ${image.alpha.length} >>\nstream\n${toBinary(image.alpha)}\nendstream`);
				const ref = add(`<< /Type /XObject /Subtype /Image ${size} /ColorSpace /DeviceRGB /SMask ${mask} 0 R /Length ${image.rgb.length} >>\nstream\n${toBinary(image.rgb)}\nendstream`);
				return `/${name} ${ref} 0 R`;
			})
			.join(' ');
		const resources = images ? `/Font << ${fonts} >> /XObject << ${images} >>` : `/Font << ${fonts} >>`;
		const pageRefs = this.pages.map(ops => {
			const content = ops.join('\n');
			const stream = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
			return add(`<< /Type /Page /Parent ${pagesRoot} 0 R /MediaBox [0 0 ${num(this.width)} ${num(this.height)}] /Resources << ${resources} >> /Contents ${stream} 0 R >>`);
		});
		const info = add(`<< /Title (${encode(title)}) /Producer (Grimwright) >>`);
		objects[ catalog - 1 ] = `<< /Type /Catalog /Pages ${pagesRoot} 0 R >>`;
		objects[ pagesRoot - 1 ] = `<< /Type /Pages /Kids [${pageRefs.map(p => `${p} 0 R`).join(' ')}] /Count ${pageRefs.length} >>`;

		// Every character here is a single byte, so string lengths are byte offsets
		let file = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
		const offsets = objects.map((body, n) => {
			const offset = file.length;
			file += `${n + 1} 0 obj\n${body}\nendobj\n`;
			return offset;
		});
		const xref = file.length;
		file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
		offsets.forEach(o => file += `${String(o).padStart(10, '0')} 00000 n \n`);
		file += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

		const bytes = new Uint8Array(file.length);
		for (let n = 0; n < file.length; ++n) {
			bytes[ n ] = file.charCodeAt(n) & 0xFF;
		}
		return bytes;
	};

	private fontKey = (font: PDFFont) => `F${(Object.keys(fontNames) as PDFFont[]).indexOf(font) + 1}`;

	private fill = (colour: PDFColour) => `${rgb(colour)} rg`;

	private stroke = (colour: PDFColour) => `${rgb(colour)} RG`;
}

// Bytes as a string of one character per byte, the form the file is built in
const toBinary = (bytes: Uint8Array) => {
	let out = '';
	for (let n = 0; n < bytes.length; n += 0x8000) {
		out += String.fromCharCode(...bytes.subarray(n, n + 0x8000));
	}
	return out;
};

// zlib-wrapped deflate, which is what PDF's FlateDecode expects
const deflate = async (bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> => {
	const stream = new Blob([ bytes ]).stream().pipeThrough(new CompressionStream('deflate'));
	return new Uint8Array(await new Response(stream).arrayBuffer());
};

const num = (value: number) => (Math.round(value * 100) / 100).toString();

const rgb = (colour: PDFColour) => {
	const hex = colour.replace('#', '');
	return [ 0, 2, 4 ].map(n => num(parseInt(hex.slice(n, n + 2), 16) / 255)).join(' ');
};

// A circle as four Bézier curves, in PDF coordinates (from the bottom left)
const circlePath = (cx: number, cy: number, r: number) => {
	const k = r * 0.5523;
	return [
		`${num(cx + r)} ${num(cy)} m`,
		`${num(cx + r)} ${num(cy + k)} ${num(cx + k)} ${num(cy + r)} ${num(cx)} ${num(cy + r)} c`,
		`${num(cx - k)} ${num(cy + r)} ${num(cx - r)} ${num(cy + k)} ${num(cx - r)} ${num(cy)} c`,
		`${num(cx - r)} ${num(cy - k)} ${num(cx - k)} ${num(cy - r)} ${num(cx)} ${num(cy - r)} c`,
		`${num(cx + k)} ${num(cy - r)} ${num(cx + r)} ${num(cy - k)} ${num(cx + r)} ${num(cy)} c`
	].join(' ');
};

// Text as a PDF string: one byte per character, with anything the fonts can't show replaced
const encode = (text: string) => {
	return Array.from(text).map(ch => {
		const code = ch.codePointAt(0) ?? 0x3F;
		const byte = winAnsi[ ch ] ?? (((code >= 0x20) && (code <= 0x7E)) || ((code >= 0xA0) && (code <= 0xFF)) ? code : 0x3F);
		const out = String.fromCharCode(byte);
		return (out === '\\') || (out === '(') || (out === ')') ? `\\${out}` : out;
	}).join('');
};
