#!/usr/bin/env node
// Boundary check: consumers (apps/*, examples/*) may read core only through the
// contract, i.e. `@lsys-tokens/core/...` specifiers that core/package.json exports.
// Fails on (1) any string literal that is a relative path resolving into core/,
// and (2) any import of an `@lsys-tokens/core` path that core does not export.
// Node standard library only. Usage: node scripts/check-contract.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CORE = join(ROOT, 'core');
const CONSUMER_DIRS = ['apps', 'examples'];
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.vite']);
const EXTS = /\.(m?js|cjs|jsx|ts|tsx|mts|cts|json|html|css|vue|svelte|py)$/;
const PKG = '@lsys-tokens/core';

const exportKeys = Object.keys(JSON.parse(readFileSync(join(CORE, 'package.json'), 'utf8')).exports ?? {});

/** Is `sub` (e.g. "./dist/x/y.json") matched by one of core's export keys? */
function exported(sub) {
  if (sub.split('/').includes('..')) return false;
  return exportKeys.some((key) => {
    const star = key.indexOf('*');
    if (star < 0) return key === sub;
    const [pre, post] = [key.slice(0, star), key.slice(star + 1)];
    return sub.length > pre.length + post.length && sub.startsWith(pre) && sub.endsWith(post);
  });
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (EXTS.test(name)) yield p;
  }
}

const STRING = /(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g;
// Module specifiers: from '…', import '…', import('…'), require('…'), import.meta.resolve('…'), @import '…'
const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*|\bresolve\s*\(\s*|@import\s+(?:url\()?\s*)(['"`])([^'"`\n]+)\1/g;

const problems = [];
for (const top of CONSUMER_DIRS) {
  let files;
  try { files = [...walk(join(ROOT, top))]; } catch { continue; }
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    const rel = relative(ROOT, file);
    const lineOf = (i) => text.slice(0, i).split('\n').length;
    for (const m of text.matchAll(STRING)) {
      const s = m[2];
      if (!/^\.{1,2}\//.test(s)) continue;
      const target = resolve(dirname(file), s);
      if (target === CORE || target.startsWith(CORE + sep)) {
        problems.push(`${rel}:${lineOf(m.index)}: relative path into core/ ("${s}"); use ${PKG}/... exports`);
      }
    }
    for (const m of text.matchAll(SPECIFIER)) {
      const s = m[2];
      if (s !== PKG && !s.startsWith(PKG + '/')) continue;
      const sub = '.' + s.slice(PKG.length);
      if (!exported(sub)) {
        problems.push(`${rel}:${lineOf(m.index)}: "${s}" is not exported by core (exports: ${exportKeys.join(', ')})`);
      }
    }
  }
}

if (problems.length) {
  console.error(`check-contract: ${problems.length} problem(s)\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log('check-contract: ok (consumers read core only through its exports)');
