// Prints the hash of a feature flag's code word, for an entry in src/logic/feature-flag-logic.ts.
//
//   npm run flag:hash -- "the code word"

import { FeatureFlagLogic } from '../src/logic/feature-flag-logic.ts';

const word = process.argv.slice(2).join(' ');
if (FeatureFlagLogic.normalise(word) === '') {
	console.error('Usage: npm run flag:hash -- "the code word"');
	process.exit(1);
}

console.log(FeatureFlagLogic.hash(word));
