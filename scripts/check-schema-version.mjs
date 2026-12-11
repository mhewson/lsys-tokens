#!/usr/bin/env node
// Version-bump check: if core/canonical/schema.json changed, or the set of file
// paths under core/dist/ changed, versus a base ref, then SCHEMA_VERSION in
// core/intake/__main__.py must have changed too. Value changes inside existing
// dist files don't count. Compares the base ref with the working tree.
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
const versionOf = (text) => (text.match(/^SCHEMA_VERSION\s*=\s*["']([^"']+)["']/m) ?? [])[1];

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

const before = versionOf(git('show', `${base}:${VERSION_FILE}`));
const after = versionOf(readFileSync(join(ROOT, VERSION_FILE), 'utf8'));

if ((schemaChanged || distLayoutChanged) && before === after) {
  const why = [];
  if (schemaChanged) why.push('core/canonical/schema.json changed');
  if (added.length) why.push(`files added under core/dist/: ${added.join(', ')}`);
  if (removed.length) why.push(`files removed under core/dist/: ${removed.join(', ')}`);
  console.error(`check-schema-version: SCHEMA_VERSION is still "${after}" (${VERSION_FILE}) but the contract changed versus ${base}:\n  - ${why.join('\n  - ')}\nBump SCHEMA_VERSION (and core's version), then npm run all.`);
  process.exit(1);
}
console.log(`check-schema-version: ok (schema ${schemaChanged ? 'changed' : 'unchanged'}, dist layout ${distLayoutChanged ? 'changed' : 'unchanged'}, SCHEMA_VERSION ${before} -> ${after}, base ${base})`);
