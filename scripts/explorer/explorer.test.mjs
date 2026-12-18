// Checks the explorer's inputs (#188): the built graph is self-consistent and every record the illustration points at exists.
// Run: node --test scripts/explorer/explorer.test.mjs   (also part of `npm run all`, via `npm run check:explorer`)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const G = JSON.parse(readFileSync(join(HERE, '../../core/dist/graph/graph.json'), 'utf8'));
const C = JSON.parse(readFileSync(join(HERE, 'chains.json'), 'utf8'));
const ids = new Set(G.nodes.map(n => n.id));

test('every edge joins two nodes, and node ids are unique', () => {
  assert.equal(ids.size, G.nodes.length);
  for (const e of G.edges) { assert.ok(ids.has(e.from), `edge from ${e.from}`); assert.ok(ids.has(e.to), `edge to ${e.to}`); assert.ok(e.relation); }
});
test('every node sits in a declared layer, and the layer counts add up', () => {
  const declared = new Set(G.layers.map(l => l.id));
  for (const n of G.nodes) assert.ok(declared.has(n.layer), `${n.id} layer ${n.layer}`);
  for (const l of G.layers) assert.equal(l.count, G.nodes.filter(n => n.layer === l.id).length);
});
test('the drivers layer is shown as a gap while no driver record kind exists', () => {
  const d = G.layers.find(l => l.id === 'driver');
  assert.equal(d.count, 0); assert.ok(d.gap); assert.ok(d.planned.length > 0);
});
test('a measured basis is never given to an unverified parameter', () => {
  for (const n of G.nodes.filter(n => n.kind === 'parameter')) assert.equal(n.basis === 'measured', n.status === 'active', n.id);
});
test('groupings list real parts only, each in at least one group', () => {
  const parts = G.nodes.filter(n => n.kind === 'part').map(n => n.id);
  for (const g of G.groupings) {
    for (const p of parts) assert.ok(g.groups.some(x => x.members.includes(p)), `${p} missing from ${g.id}`);
    for (const x of g.groups) for (const m of x.members) assert.ok(parts.includes(m), `${m} in ${g.id} is not a part`);
  }
});
test('every record the illustration points at exists; a step with no ref is a proposal and says so', () => {
  for (const ch of C.chains) {
    assert.equal(ch.links.length, ch.steps.length - 1, `${ch.id}: one link between each pair of steps`);
    for (const s of ch.steps) { if (s.ref) assert.ok(ids.has(s.ref), `${ch.id}: ${s.ref} is not in graph.json`); assert.ok(s.note, `${ch.id}: every step carries a note`); }
  }
});
