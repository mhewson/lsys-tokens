// Plant-modelling: one L-Py (OpenAlea) grammar file per species, from the `parameter` records.
// Syntax follows the L-Py docs (https://lpy.readthedocs.io): user/filesyntax (module, Axiom:,
// derivation length:, production:, endlsystem, `pattern --> successor`, and a rule body of Python
// with `produce` for conditions) and user/turtleBasic (F(length), +(angle) / -(angle) turn left /
// right around U, [ ] push / pop, ~l leaf).
//
// Translation of our symbols (see docs/DECISIONS.md 0010, 0020):
//   turn symbols  -> +(ANGLE) or -(ANGLE) by the binding's sign; ANGLE is a constant holding the
//                    resolved value of the angle token, named after it.
//   '             -> L-Py has no length-shrink primitive, so length is carried as a module parameter:
//                    every rewritten module X becomes X(l, ...its own parameters), and ' multiplies the
//                    length of what follows (scoped by brackets) by SHRINK. Same lengths as the viewer.
//   F             -> F(length);  L -> ~l(length) (the predefined leaf);  iterations -> derivation length.
//   parameters    -> L-Py's native module parameters, after l (#28, docs/GRAMMAR.md).
//   expressions   -> Python: the expression language is a subset of Python's expression syntax except
//                    `^` (-> **) and {token} (-> a constant holding the token's value, named after it);
//                    clamp() is defined at the top of the file when used.
//   conditions    -> `X(l, t) :` then `if cond: produce ...` / `elif` / `else`; no case holds -> no
//                    produce, which L-Py treats as the rule not applying (the module stays), as ours.
// check/grammar_conformance.py expands the shared conformance grammar from this translation.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { refId } from '../lib.mjs';

const constName = s => s.replace(/^angle\./, '').replace(/[^A-Za-z0-9]+/g, '_').toUpperCase();
const TOKEN = /\{([a-z0-9_-]+(?:\.[a-z0-9_-]+)*)\}/g;

/** Canonical rules value -> {sym: {params, cases}}; the old {"A": "F[+P]A"} form has no parameters. */
export const normalizeRules = rules => Object.fromEntries(Object.entries(rules).map(([s, r]) =>
  [s, typeof r === 'string' ? { params: [], cases: [{ successor: r }] } : { params: r.params ?? [], cases: r.cases }]));

/** Successor or axiom text -> [{sym, args: [expression text]}]. Symbols are one character; spaces ignored. */
function words(text) {
  const out = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (/\s/.test(c)) continue;
    const w = { sym: c, args: [] };
    if (text[i + 1] === '(') {
      let depth = 0, j = i + 1, cur = '';
      for (; j < text.length; j++) {
        const d = text[j];
        if (d === '(' && depth++ === 0) continue;
        if (d === ')' && --depth === 0) break;
        if (d === ',' && depth === 1) { w.args.push(cur); cur = ''; } else cur += d;
      }
      w.args.push(cur); i = j;
    }
    out.push(w);
  }
  return out;
}

/** Translate one string. `base` is the length expression at its start ('l' in a rule, '1' in the axiom). */
function translate(str, { base, turns, rewritten, expr }) {
  const len = k => (k === 0 ? base : `${base === '1' ? '' : `${base}*`}SHRINK${k > 1 ? `**${k}` : ''}`);
  const stack = []; let k = 0, out = '';
  for (const { sym: c, args } of words(str)) {
    if (args.length && !rewritten.has(c)) throw new Error(`plant-modelling: '${c}' takes no parameters in "${str}"`);
    if (c === '[') { stack.push(k); out += '['; }
    else if (c === ']') { k = stack.pop(); out += ']'; }
    else if (c === "'") k++;
    else if (c === 'F') out += `F(${len(k)})`;
    else if (c === 'L') out += `~l(${len(k)})`;
    else if (turns[c]) out += `${turns[c].sign > 0 ? '+' : '-'}(${turns[c].name})`;
    else if (rewritten.has(c)) out += `${c}(${[len(k), ...args.map(expr)].join(', ')})`;
    else throw new Error(`plant-modelling: no L-Py translation for symbol '${c}' in "${str}"`);
  }
  if (stack.length) throw new Error(`plant-modelling: unbalanced brackets in "${str}"`);
  return out;
}

/**
 * L-Py file body for one grammar (no header comments). turns: sym -> {name, sign}; consts: [[NAME, value, comment]];
 * tokenName: token id -> constant name. Exported so check/grammar_conformance.py can expand the conformance grammar.
 */
export function lpyBody({ axiom, rules, iterations, shrink, turns, consts, tokenName, iterationsNote = '', shrinkNote = '' }) {
  const R = normalizeRules(rules);
  const rewritten = new Set(Object.keys(R));
  let clamp = false;
  const expr = e => e.trim().replace(TOKEN, (_, id) => tokenName(id)).replace(/\^/g, '**')
    .replace(/\bclamp\b/g, () => { clamp = true; return 'clamp'; }).replace(/\s+/g, ' ');
  const tr = (s, base) => translate(s, { base, turns, rewritten, expr });
  const ax = tr(axiom, '1');
  const prods = [];
  for (const [sym, { params, cases }] of Object.entries(R)) {
    if (params.includes('l')) throw new Error(`plant-modelling: rule ${sym} uses 'l', which carries length in L-Py`);
    const head = `${sym}(${['l', ...params].join(', ')})`;
    if (cases.length === 1 && !cases[0].condition) { prods.push(`${head} --> ${tr(cases[0].successor, 'l')}`); continue; }
    prods.push(`${head} :`);
    cases.forEach((c, i) => {
      const kw = !c.condition ? 'else' : i === 0 ? 'if' : 'elif';
      prods.push(kw === 'else' && i === 0 ? `  produce ${tr(c.successor, 'l')}`
        : `  ${kw}${c.condition ? ` ${expr(c.condition)}` : ''}:\n    produce ${tr(c.successor, 'l')}`);
    });
  }
  const L = [];
  for (const [name, value, note] of consts) L.push(`${name} = ${value}${note ? `  # ${note}` : ''}`);
  L.push(`SHRINK = ${shrink}${shrinkNote ? `  # ${shrinkNote}` : ''}`);
  if (clamp) L.push('', 'def clamp(x, lo, hi): return min(max(x, lo), hi)');
  L.push('', `module ${[...rewritten].join(', ')}`, '', `Axiom: ${ax}`, '',
    `derivation length: ${iterations}${iterationsNote ? `  # ${iterationsNote}` : ''}`, 'production:', '', ...prods, '', 'endlsystem');
  return L.join('\n') + '\n';
}

function grammarFile(species, p, byId) {
  const get = name => p.get(`lsystem.${species}.${name}`);
  const [axiom, rules, iterations, shrink, turnsRec] = ['axiom', 'rules', 'iterations', 'shrink', 'turns'].map(get);
  const turns = {}; const consts = new Map(); const names = new Map();
  const tokenName = id => {
    const rec = byId.get(id);
    if (!rec || typeof rec.value !== 'number') throw new Error(`plant-modelling: {${id}} is not a number token`);
    const name = constName(rec.label);
    if (names.has(name) && names.get(name) !== id) throw new Error(`plant-modelling: constant ${name} names two tokens`);
    names.set(name, id); consts.set(name, rec);
    return name;
  };
  for (const [sym, { angle, sign }] of Object.entries(turnsRec.value)) turns[sym] = { name: tokenName(refId(angle)), sign };
  const body = lpyBody({
    axiom: axiom.value, rules: rules.value, iterations: iterations.value, shrink: shrink.value, turns, tokenName,
    consts: [], iterationsNote: iterations.id, shrinkNote: shrink.id,
  });
  // constants are known only after translation; angles first (as before #28), then other tokens
  const ordered = [...consts].sort(([, a], [, b]) => (b.context.unit === 'deg') - (a.context.unit === 'deg'));
  const constLines = ordered.map(([n, r]) => `${n} = ${r.value}  # ${r.context.unit === 'deg' ? 'deg, ' : ''}${r.id}`);
  const used = [...new Set([axiom, rules, iterations, shrink, turnsRec, ...consts.values()])];
  const prov = r => `${r.provenance.iss}, ${r.provenance.iat}`;
  // measured spread (#40): a median of 2 images must not read like a median of 200
  const spread = ({ context: c }) => c.n == null ? '' : `; measured n=${c.n}, min ${c.min}, max ${c.max}` +
    (c.iqr == null ? '' : `, IQR ${c.q1}-${c.q3}`) + (c.measuredMedian == null ? '' : `, measured median ${c.measuredMedian}`);
  const L = [];
  L.push(`# ${species}: ${axiom.definition}`);
  L.push('# Generated by lsys-tokens (core/build/targets/plant-modelling.mjs) from canonical/. Do not edit.');
  L.push(used.every(r => r.status === 'unverified') ? '# Every value below is status: unverified (hand estimate, not measured).'
    : '# Values are hand estimates (unverified) unless marked active (median of measurements; see core/canonical/measurement.json).');
  L.push('# Tokens used (id = value; status; provenance):');
  for (const r of used.sort((a, b) => a.id.localeCompare(b.id)))
    L.push(`#   ${r.id} = ${JSON.stringify(r.value)}; ${r.status}; ${prov(r)}${spread(r)}`);
  if (used.some(r => r.context?.measurements))
    L.push('# Measured values credit the images they come from: dist/credits/CREDITS.md (CC BY 4.0 asks for attribution).');
  L.push('# Notes: turns are in one plane (around U), as in the web viewer; branch width is not exported.');
  L.push('');
  return L.join('\n') + '\n' + constLines.join('\n') + '\n' + body;
}

export default {
  id: 'plant-modelling',
  audience: 'Plant modellers and botanists using L-system tools (L-Py / OpenAlea)',
  formats: ['<species>.lpy per species (L-Py grammar; angles and other tokens resolved into named constants, length carried as the first module parameter, rule parameters and conditions in L-Py\'s native syntax)'],
  run({ ofKind, byId, out }) {
    const params = ofKind('parameter').filter(r => r.id.startsWith('lsystem.'));
    const p = new Map(params.map(r => [r.id, r]));
    const species = [...new Set(params.map(r => r.id.split('.')[1]))].sort();
    for (const s of species) writeFileSync(join(out, `${s}.lpy`), grammarFile(s, p, byId));
    return species.map(s => `${s}.lpy`);
  },
};
