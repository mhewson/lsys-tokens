// Writes the conformance grammar as L-Py through the plant-modelling target's own translation (stdout).
// Used by check/grammar_conformance.py. Usage: node check/grammar/lpy_emit.mjs [stochastic]
import { readFileSync } from 'node:fs';
import { lpyBody } from '../../build/targets/plant-modelling.mjs';

const all = JSON.parse(readFileSync(new URL('./conformance.json', import.meta.url), 'utf8'));
// `stochastic` as the first argument writes the stochastic section (#29), with the shared turns and tokens
const g = process.argv[2] === 'stochastic' ? { ...all, ...all.stochastic, tokens: { ...all.tokens, ...all.stochastic.tokens } } : all;
const name = id => id.split('.').pop().replace(/[^A-Za-z0-9]+/g, '_').toUpperCase();
const turns = Object.fromEntries(Object.entries(g.turns).map(([s, t]) => [s, { name: name(t.angle.slice(1, -1)), sign: t.sign }]));
process.stdout.write(lpyBody({
  axiom: g.axiom, rules: g.rules, iterations: 4, shrink: 1, turns, tokenName: name,
  consts: Object.entries(g.tokens).map(([id, v]) => [name(id), v, id]),
}));
