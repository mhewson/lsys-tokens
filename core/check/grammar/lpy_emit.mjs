// Writes the conformance grammar as L-Py through the plant-modelling target's own translation (stdout).
// Used by check/grammar_conformance.py. Usage: node check/grammar/lpy_emit.mjs [stochastic]
import { readFileSync } from 'node:fs';
import { lpyBody, profileRows } from '../../build/targets/plant-modelling.mjs';

const all = JSON.parse(readFileSync(new URL('./conformance.json', import.meta.url), 'utf8'));
// `stochastic` as the first argument writes the stochastic section (#29), `profiles` the profiles section (#24), each with the shared turns and tokens
const section = { stochastic: all.stochastic, profiles: all.profiles }[process.argv[2]];
const g = section ? { ...all, ...section, tokens: { ...all.tokens, ...section.tokens } } : all;
const name = id => id.split('.').pop().replace(/[^A-Za-z0-9]+/g, '_').toUpperCase();
const turns = Object.fromEntries(Object.entries(g.turns).map(([s, t]) => [s, { name: name(t.angle.slice(1, -1)), sign: t.sign }]));
// profiles (#24): the `profiles` section's tokens are written as NAME_PROFILE lists, as the target does
const profiles = process.argv[2] === 'profiles' ? all.profiles.profiles : {};
const profileName = id => `${name(id)}_PROFILE`;
process.stdout.write(lpyBody({
  axiom: g.axiom, rules: g.rules, iterations: 4, shrink: 1, turns, tokenName: name, profileName,
  consts: [...Object.entries(g.tokens).map(([id, v]) => [name(id), v, id]),
    ...Object.entries(profiles).map(([id, pts]) => [profileName(id), JSON.stringify(profileRows(pts)).replace(/null/g, 'None'), id])],
}));
