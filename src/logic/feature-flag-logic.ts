// Hidden features, turned on by typing a code word into Settings.
// Only a hash of each code word is kept here, so reading the source doesn't give the words away
// (this keeps features out of sight, it isn't security: anyone can still edit their own local storage).
//
// To add a flag, get its code word's hash with
//   npm run hash -- "the code word"
// and add an entry to featureFlags. This file has no imports, so that script can load it directly.

export interface FeatureFlag {
	id: string;
	name: string;
	description: string;
	// FeatureFlagLogic.hash of the code word
	hash: string;
}

export const featureFlags: FeatureFlag[] = [
	{
		id: 'artwork',
		name: 'Character artwork',
		description: 'Official characters show their artwork instead of a monogram',
		hash: '0cd6536679b4c2'
	},
	{
		id: 'drawsteel',
		name: 'Draw Steel',
		description: 'Adds the Draw Steel characters and their two scripts',
		hash: '0f875e8958cdfb'
	}
];

export class FeatureFlagLogic {
	// Case, surrounding spaces and runs of spaces don't matter, so 'Code Word' and ' code  word' are the same word
	static normalise = (word: string) => {
		return word.trim().toLowerCase().replace(/\s+/g, ' ');
	};

	// cyrb53: a quick, well-spread 53-bit hash, as 14 hex digits; synchronous, so it needs no secure context
	static hash = (word: string) => {
		const text = FeatureFlagLogic.normalise(word);
		let h1 = 0xdeadbeef;
		let h2 = 0x41c6ce57;
		for (let i = 0; i < text.length; i++) {
			const ch = text.charCodeAt(i);
			h1 = Math.imul(h1 ^ ch, 2654435761);
			h2 = Math.imul(h2 ^ ch, 1597334677);
		}
		h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
		h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
		h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
		h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
		return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
	};

	// The flag this code word turns on, if any
	static find = (word: string, flags: FeatureFlag[] = featureFlags) => {
		if (FeatureFlagLogic.normalise(word) === '') {
			return null;
		}
		const hash = FeatureFlagLogic.hash(word);
		return flags.find(f => f.hash === hash) ?? null;
	};

	// The stored IDs that still name a flag; one that has since been removed is ignored
	static getActive = (ids: string[], flags: FeatureFlag[] = featureFlags) => {
		return flags.filter(f => ids.includes(f.id));
	};
}
