// A script found on botcscripts.com, as its search lists it
export interface OnlineScript {
	// The version's own number in the database, so every result has a different key
	key: string;
	name: string;
	author: string;
	version: string;
	type: string;
	// How many characters it lists, leaving out its _meta entry
	count: number;
	// The script file itself, as any Clocktower tool would save it
	content: unknown[];
}

const api = 'https://www.botcscripts.com/api/';
const isObject = (value: unknown): value is Record<string, unknown> => (typeof value === 'object') && (value !== null);

// Looking scripts up on botcscripts.com. Only what the Storyteller types is sent; a script they pick is then imported like a file
export class OnlineScriptLogic {
	// The most results a search shows; the site ranks them, so the best matches come first
	static limit = 30;

	// Scripts whose names match, best first; or for a link to a script's page, that script's latest version
	static search = async (query: string): Promise<OnlineScript[]> => {
		const text = query.trim();
		if (text === '') {
			return [];
		}

		const link = /botcscripts\.com\/script\/(\d+)/i.exec(text);
		if (link) {
			const entry = await OnlineScriptLogic.get(`${api}script_ids/${link[ 1 ]}/?format=json`);
			if (!isObject(entry) || (typeof entry.latest_version !== 'string') || !entry.latest_version.startsWith(`${api}scripts/`)) {
				throw new Error('That link doesn\'t lead to a script.');
			}
			const script = OnlineScriptLogic.read(await OnlineScriptLogic.get(entry.latest_version));
			return script ? [ script ] : [];
		}

		const page = await OnlineScriptLogic.get(`${api}scripts/?format=json&search=${encodeURIComponent(text)}`);
		if (!isObject(page) || !Array.isArray(page.results)) {
			throw new Error('The search came back in a form that couldn\'t be read.');
		}
		return page.results
			.map(OnlineScriptLogic.read)
			.filter(s => s !== null)
			.slice(0, OnlineScriptLogic.limit);
	};

	// The script as a file's text, ready to import; its name and author are filled in if the file itself leaves them out
	static toJSON = (script: OnlineScript): string => {
		const meta = script.content.find(c => isObject(c) && (c.id === '_meta'));
		const filled = { id: '_meta', name: script.name, author: script.author, ...(isObject(meta) ? meta : {}) };
		return JSON.stringify([ filled, ...script.content.filter(c => c !== meta) ]);
	};

	private static get = async (url: string): Promise<unknown> => {
		const response = await fetch(url);
		if (!response.ok) {
			throw new Error(response.status === 404 ? 'That script couldn\'t be found.' : `botcscripts.com answered with an error (${response.status}).`);
		}
		return response.json() as Promise<unknown>;
	};

	private static read = (data: unknown): OnlineScript | null => {
		if (!isObject(data) || !Array.isArray(data.content) || (typeof data.name !== 'string')) {
			return null;
		}
		const count = data.content.filter(c => (typeof c === 'string') ? c !== '_meta' : isObject(c) && (c.id !== '_meta')).length;
		if (count === 0) {
			return null;
		}
		return {
			key: String(data.pk ?? `${data.name}-${String(data.version)}`),
			name: data.name.trim() || 'Unnamed script',
			author: typeof data.author === 'string' ? data.author.trim() : '',
			version: typeof data.version === 'string' ? data.version : '',
			type: data.script_type === 'Teensyville' ? 'Teensyville' : '',
			count: count,
			content: data.content
		};
	};
}
