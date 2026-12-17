// Gets a release ready: bumps the version, checks the app still builds, and retakes the Help page's screenshots.
//
//   npm run release            0.1.2 -> 0.1.3
//   npm run release minor      0.1.2 -> 0.2.0
//   npm run release major      0.1.2 -> 1.0.0
//
// The version shows at the bottom of Settings, so you can tell which build the iPad is running.
// Nothing is committed or tagged: review the changes and commit them yourself; pushing to main deploys.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const kind = process.argv[2] ?? 'patch';

if (![ 'patch', 'minor', 'major' ].includes(kind)) {
	console.error(`Unknown release kind: ${kind} (use patch, minor or major)`);
	process.exit(1);
}

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const run = (...args) => execFileSync(npm, args, { cwd: root, stdio: 'inherit' });
const readVersion = () => JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version;

const before = readVersion();
run('version', kind, '--no-git-tag-version');
const after = readVersion();
console.log(`\nVersion ${before} -> ${after}\n`);

// Builds first, so a broken build stops here rather than after the screenshots
run('run', 'build');
run('run', 'screenshots');

console.log(`\nGrimwright ${after} is ready to commit.`);
