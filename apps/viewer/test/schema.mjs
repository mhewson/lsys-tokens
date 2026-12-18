// Drift check (#207): BUILT_FOR_SCHEMA in src/lib/tokens.ts must equal the schema version core publishes.
// When this fails, someone has to look at what changed in the contract (docs/CHANGELOG.md, docs/SCHEMA.md) and
// whether the viewer still reads it, then bump BUILT_FOR_SCHEMA and the README line. Without it the viewer shows
// only the "Contract version mismatch" card and nothing else fails. Node standard library only.
import { readFileSync } from 'node:fs';
import manifest from '@lsys-tokens/core/manifest.json' with { type: 'json' };

const src = readFileSync(new URL('../src/lib/tokens.ts', import.meta.url), 'utf8');
const built = src.match(/export const BUILT_FOR_SCHEMA = '([^']+)'/)?.[1];
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8').match(/built for `([^`]+)`/)?.[1];
const problems = [];
if (!built) problems.push('BUILT_FOR_SCHEMA not found in src/lib/tokens.ts');
else if (built !== manifest.schemaVersion) problems.push(`BUILT_FOR_SCHEMA is ${built} but core publishes ${manifest.schemaVersion}: check what changed since, then bump it`);
if (readme !== built) problems.push(`apps/viewer/README.md says built for ${readme}, tokens.ts says ${built}`);
if (problems.length) { console.error('viewer schema check FAILED:\n  ' + problems.join('\n  ')); process.exit(1); }
console.log(`viewer schema: built for ${built}, core publishes ${manifest.schemaVersion}`);
