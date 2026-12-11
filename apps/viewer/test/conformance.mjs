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
