#!/usr/bin/env node
// Stamp the numbers a PR left open (#170, decision 0NEXT): run on main after merging a PR that wrote its changelog
// entry as vNEXT and its decision as 0NEXT. Replaces them with the next free changelog version and decision number.
// Touches only: the `- **vNEXT**` line of docs/CHANGELOG.md, the `## 0NEXT:` heading (and its `(vNEXT)`) in docs/DECISIONS.md,
// and the forms `decision 0NEXT` / `DECISIONS.md 0NEXT` in other tracked text files. Never touches versions that are written
// into generated files (SCHEMA_VERSION, DATA_VERSION, core's version): those stay hand-bumped.
// Usage: node scripts/stamp-next.mjs [--dry-run]     (then commit; nothing else changes)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dry = process.argv.includes('--dry-run');
const read = p => readFileSync(join(ROOT, p), 'utf8');

const changelog = read('docs/CHANGELOG.md'), decisions = read('docs/DECISIONS.md');
const pendingV = /^- \*\*vNEXT\*\*/m.test(changelog), pendingD = /^## 0NEXT:/m.test(decisions);
if (!pendingV && !pendingD) { console.log('stamp-next: nothing to stamp (no vNEXT entry and no 0NEXT decision)'); process.exit(0); }

const nums = [...decisions.matchAll(/^## (\d{4}):/gm)].map(m => +m[1]);
const decision = String(Math.max(...nums) + 1).padStart(4, '0');
const vs = [...changelog.matchAll(/^- \*\*v(\d+)\.(\d+)\*\*/gm)].map(m => [+m[1], +m[2]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const [maj, min] = vs[vs.length - 1];
const version = `v${maj}.${min + 1}`;

const edits = new Map();
const edit = (p, fn) => { const before = edits.get(p) ?? read(p), after = fn(before); if (after !== before) edits.set(p, after); };
if (pendingV) edit('docs/CHANGELOG.md', t => t.replace(/^- \*\*vNEXT\*\*/m, `- **${version}**`));
if (pendingD) edit('docs/DECISIONS.md', t => t.replace(/^## 0NEXT:(.*)\(vNEXT\)$/m, `## ${decision}:$1(${version})`).replace(/^## 0NEXT:/m, `## ${decision}:`));
const files = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n')
  .filter(f => /\.(md|py|mjs|json|ts|tsx|yml|cff)$/.test(f) && !f.startsWith('scripts/stamp-next') && f !== 'CONTRIBUTING.md' && f !== 'core/check/context_check.py' && !f.startsWith('core/canonical/') && !f.startsWith('core/dist/'));
if (pendingD) for (const f of files) edit(f, t => t.replace(/(decisions? |DECISIONS\.md )0NEXT\b/g, `$1${decision}`));

for (const [p, t] of edits) { console.log(`${dry ? 'would stamp' : 'stamped'} ${p}`); if (!dry) writeFileSync(join(ROOT, p), t); }
console.log(`stamp-next: ${pendingV ? version : 'no version'}, ${pendingD ? 'decision ' + decision : 'no decision'}${dry ? ' (dry run)' : ''}. Commit the result; run npm run all if you like.`);
