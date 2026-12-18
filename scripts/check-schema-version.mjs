#!/usr/bin/env node
// Version-bump check: if core/canonical/schema.json changed, the set of file
// paths under core/dist/ changed, or core/package.json "exports" changed (an
// entry added, removed or retargeted), versus a base ref, then SCHEMA_VERSION in
// core/intake/__main__.py must have changed too. Value changes inside existing
// dist files don't count. And if SCHEMA_VERSION changed, core's package version
// must have changed in its major part (major.minor while 0.x), as the contract in
// docs/ARCHITECTURE.md promises. Compares the base ref with the working tree.
// The data has its own version (decision 0064): if any record file under core/canonical/ changed (manifest.json and
// schema.json aside), DATA_VERSION in the same file must have changed too. Schema and data bump independently.
// Node standard library + git. Usage: node scripts/check-schema-version.mjs <base-ref>
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2];
if (!base) {
  console.error('usage: node scripts/check-schema-version.mjs <base-ref>   (e.g. origin/main)');
  process.exit(2);
}
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });

const VERSION_FILE = 'core/intake/__main__.py';
const versionOf = (text, name = 'SCHEMA_VERSION') => (text.match(new RegExp(`^${name}\\s*=\\s*["']([^"']+)["']`, 'm')) ?? [])[1];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

const schemaChanged = git('diff', '--name-only', base, '--', 'core/canonical/schema.json').trim() !== '';

const baseDist = new Set(git('ls-tree', '-r', '--name-only', base, '--', 'core/dist').split('\n').filter(Boolean));
const headDist = new Set([...walk(join(ROOT, 'core/dist'))].map((p) => relative(ROOT, p).split(sep).join('/')));
const added = [...headDist].filter((p) => !baseDist.has(p)).sort();
const removed = [...baseDist].filter((p) => !headDist.has(p)).sort();
const distLayoutChanged = added.length + removed.length > 0;

const PKG_FILE = 'core/package.json';
const basePkg = JSON.parse(git('show', `${base}:${PKG_FILE}`));
const headPkg = JSON.parse(readFileSync(join(ROOT, PKG_FILE), 'utf8'));
// Exports are the paths consumers import the contract by (decision 0027).
const exportsOf = (pkg) => Object.entries(pkg.exports ?? {}).map(([k, v]) => `${k} -> ${JSON.stringify(v)}`);
const baseExports = new Set(exportsOf(basePkg));
const headExports = new Set(exportsOf(headPkg));
const exportsAdded = [...headExports].filter((e) => !baseExports.has(e)).sort();
const exportsRemoved = [...baseExports].filter((e) => !headExports.has(e)).sort();
const exportsChanged = exportsAdded.length + exportsRemoved.length > 0;

const dataFiles = git('diff', '--name-only', base, '--', 'core/canonical/').split('\n')
  .filter((f) => f.endsWith('.json') && !/\/(manifest|schema)\.json$/.test(f));
const dataBefore = versionOf(git('show', `${base}:${VERSION_FILE}`), 'DATA_VERSION');
const dataAfter = versionOf(readFileSync(join(ROOT, VERSION_FILE), 'utf8'), 'DATA_VERSION');
if (dataFiles.length && dataAfter && dataBefore === dataAfter) {
  console.error(`check-schema-version: DATA_VERSION is still "${dataAfter}" (${VERSION_FILE}) but records changed versus ${base}: ${dataFiles.join(', ')}.\nBump DATA_VERSION (minor for added records, major for a removed or renamed id or a changed value once 1.0), then npm run all.`);
  process.exit(1);
}

const before = versionOf(git('show', `${base}:${VERSION_FILE}`));
const after = versionOf(readFileSync(join(ROOT, VERSION_FILE), 'utf8'));

if ((schemaChanged || distLayoutChanged || exportsChanged) && before === after) {
  const why = [];
  if (schemaChanged) why.push('core/canonical/schema.json changed');
  if (added.length) why.push(`files added under core/dist/: ${added.join(', ')}`);
  if (removed.length) why.push(`files removed under core/dist/: ${removed.join(', ')}`);
  if (exportsAdded.length) why.push(`exports added or retargeted in ${PKG_FILE}: ${exportsAdded.join(', ')}`);
  if (exportsRemoved.length) why.push(`exports removed or retargeted in ${PKG_FILE}: ${exportsRemoved.join(', ')}`);
  console.error(`check-schema-version: SCHEMA_VERSION is still "${after}" (${VERSION_FILE}) but the contract changed versus ${base}:\n  - ${why.join('\n  - ')}\nBump SCHEMA_VERSION (and core's version), then npm run all.`);
  process.exit(1);
}

// The breaking part of a semver version: major, or major.minor while major is 0.
const breakingPart = (v) => {
  const [major, minor] = String(v).split('.');
  return major === '0' ? `${major}.${minor}` : major;
};
if (before !== after && breakingPart(basePkg.version) === breakingPart(headPkg.version)) {
  const part = headPkg.version.startsWith('0.') ? 'minor (core is 0.x)' : 'major';
  console.error(`check-schema-version: SCHEMA_VERSION changed (${before} -> ${after}) but core's version in ${PKG_FILE} did not move its ${part} part (${basePkg.version} -> ${headPkg.version}) versus ${base}.\nA contract change bumps core's major version (minor while 0.x); see docs/ARCHITECTURE.md, "The contract". Bump "version" in ${PKG_FILE}, then npm run all.`);
  process.exit(1);
}
console.log(`check-schema-version: ok (schema ${schemaChanged ? 'changed' : 'unchanged'}, dist layout ${distLayoutChanged ? 'changed' : 'unchanged'}, exports ${exportsChanged ? 'changed' : 'unchanged'}, SCHEMA_VERSION ${before} -> ${after}, DATA_VERSION ${dataBefore ?? 'none'} -> ${dataAfter}, core ${basePkg.version} -> ${headPkg.version}, base ${base})`);
