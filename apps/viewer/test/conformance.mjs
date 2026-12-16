// The viewer's grammar evaluator against the shared conformance grammar (#28, docs/GRAMMAR.md).
// Reads the grammar through the core contract and must reproduce its expected module strings exactly.
// Usage: npm run test -w apps/viewer (Node 22.18+ runs the .ts file directly).
import g from '@lsys-tokens/core/grammar-conformance.json' with { type: 'json' };
import { expand, moduleString } from '../src/lib/grammar.ts';

const tokens = id => { if (!(id in g.tokens)) throw new Error(`unknown token {${id}}`); return g.tokens[id]; };
const bad = Object.entries(g.expected).filter(([n, want]) => moduleString(expand(g.axiom, g.rules, +n, tokens)) !== want);
for (const [n, want] of bad) console.log(`  n=${n}: ${moduleString(expand(g.axiom, g.rules, +n, tokens))} != expected ${want}`);
console.log(`viewer grammar-conformance: n=${Object.keys(g.expected).join(',')}; ${bad.length} differences`);
if (bad.length || !Object.keys(g.expected).length) process.exit(1);

// Stochastic section (#29): the same grammar at seeds 1-3, with the shared turns and tokens.
const sg = g.stochastic, st = id => { const v = id in sg.tokens ? sg.tokens[id] : g.tokens[id]; if (v === undefined) throw new Error(`unknown token {${id}}`); return v; };
let badSeeded = 0;
for (const [seed, byN] of Object.entries(sg.expected)) {
  for (const [n, want] of Object.entries(byN)) {
    const got = moduleString(expand(sg.axiom, sg.rules, +n, st, undefined, +seed));
    if (got !== want) { badSeeded++; console.log(`  seed ${seed} n=${n}: ${got} != expected ${want}`); }
  }
}
console.log(`viewer stochastic conformance: seeds ${Object.keys(sg.expected).join(',')}; ${badSeeded} differences`);
if (badSeeded || !Object.keys(sg.expected).length) process.exit(1);

// Profiles section (#24): profile() and sampled() at seeds 1-3, reading the section's own profile tokens.
const pg = g.profiles, pt = id => id in pg.tokens ? pg.tokens[id] : tokens(id), pp = id => pg.profiles[id];
let badProfiles = 0;
for (const [seed, byN] of Object.entries(pg.expected)) {
  for (const [n, want] of Object.entries(byN)) {
    const got = moduleString(expand(pg.axiom, pg.rules, +n, pt, undefined, +seed, pp));
    if (got !== want) { badProfiles++; console.log(`  seed ${seed} n=${n}: ${got} != expected ${want}`); }
  }
}
console.log(`viewer profiles conformance: seeds ${Object.keys(pg.expected).join(',')}; ${badProfiles} differences`);
if (badProfiles || !Object.keys(pg.expected).length) process.exit(1);
