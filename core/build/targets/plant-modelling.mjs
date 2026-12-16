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
// After writing each file, drawnCheck() derives it and the canonical grammar (viewer semantics) and
// compares every drawn command (F and leaf lengths, turn angles); a mismatch fails the build (#45).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { refId } from '../lib.mjs';

const constName = s => s.replace(/^angle\./, '').replace(/[^A-Za-z0-9]+/g, '_').toUpperCase();
const TOKEN = /\{([a-z0-9_-]+(?:\.[a-z0-9_-]+)*)\}/g;

/** Canonical rules value -> {sym: {params, cases}}; the old {"A": "F[+P]A"} form has no parameters. */
export const normalizeRules = rules => Object.fromEntries(Object.entries(rules).map(([s, r]) =>
  [s, typeof r === 'string' ? { params: [], cases: [{ successor: r }] } : { params: r.params ?? [], cases: r.cases }]));

/** A context pattern 'B' or 'B(x, y)' -> {sym, names}. */
export function contextModule(text, rule) {
  const m = /^(\S)(?:\(\s*([a-z_][a-z0-9_]*(?:\s*,\s*[a-z_][a-z0-9_]*)*)\s*\))?$/.exec(text.trim());
  if (!m) throw new Error(`plant-modelling: context "${text}" of rule ${rule} must be one module like B or B(x, y)`);
  return { sym: m[1], names: m[2] ? m[2].split(',').map(n => n.trim()) : [] };
}

/** Successor or axiom text -> [{sym, args: [expression text]}]. Symbols are one character; spaces ignored. */
function words(text) {
  const out = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (/\s/.test(c)) continue;
    const w = { sym: c === '~' ? c + text[++i] : c, args: [] }; // ~l: L-Py's leaf, read back by drawnCheck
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
  let context = false;
  for (const [sym, { params, cases }] of Object.entries(R)) {
    if (params.includes('l')) throw new Error(`plant-modelling: rule ${sym} uses 'l', which carries length in L-Py`);
    const head = `${sym}(${['l', ...params].join(', ')})`;
    if (cases.some(c => c.left || c.right)) {
      // context (#30): one production per case, in order, each with its own pattern `left < X > right`; L-Py tries a
      // module's productions in order and a production that does not produce is not applied, as our first-match rule
      context = true;
      for (const c of cases) {
        const ctx = [c.left, c.right].map(t => (t ? contextModule(t, sym) : null));
        for (const k of ctx) if (k && !rewritten.has(k.sym)) throw new Error(`plant-modelling: context ${k.sym} of rule ${sym} is not a module with a rule`);
        if ([...params, ...ctx.flatMap(k => k?.names ?? [])].some(n => n === 'l_left' || n === 'l_right'))
          throw new Error(`plant-modelling: rule ${sym} uses l_left or l_right, which carry length in L-Py`);
        const mod = (k, name) => `${k.sym}(${[name, ...k.names].join(', ')})`;
        const lhs = `${ctx[0] ? `${mod(ctx[0], 'l_left')} < ` : ''}${head}${ctx[1] ? ` > ${mod(ctx[1], 'l_right')}` : ''}`;
        prods.push(c.condition ? `${lhs} :\n  if ${expr(c.condition)}:\n    produce ${tr(c.successor, 'l')}`
          : `${lhs} --> ${tr(c.successor, 'l')}`);
      }
      continue;
    }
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
  L.push('', `module ${[...rewritten].join(', ')}`, '', `Axiom: ${ax}`, '');
  if (context) L.push(`ignore: ${['F', '~l', ...Object.keys(turns)].join(' ')}`, '');
  L.push(`derivation length: ${iterations}${iterationsNote ? `  # ${iterationsNote}` : ''}`, 'production:', '', ...prods, '', 'endlsystem');
  return L.join('\n') + '\n';
}

// ---- drawn-lengths check (#45): canonical grammar (viewer semantics) vs the generated L-Py file ----

/** Evaluate an expression of docs/GRAMMAR.md's language, or its L-Py form (`**`, named constants). No eval. */
function evaluate(text, scope) {
  const toks = text.match(/\d+(?:\.\d+)?|\{[^}]+\}|[A-Za-z_][A-Za-z0-9_]*|\*\*|[<>=!]=|\S/g) ?? [];
  let i = 0;
  const peek = () => toks[i], eat = t => (toks[i] === t ? (i++, true) : false);
  const need = t => { if (!eat(t)) throw new Error(`plant-modelling: expected '${t}' in "${text}"`); };
  const FN = { min: Math.min, max: Math.max, clamp: (x, lo, hi) => Math.min(Math.max(x, lo), hi) };
  const or = () => { let v = and(); while (eat('or')) { const r = and(); v = v || r; } return v; };
  const and = () => { let v = not(); while (eat('and')) { const r = not(); v = v && r; } return v; };
  const not = () => (eat('not') ? !not() : cmp());
  const cmp = () => {
    const a = sum(), op = peek();
    if (!['<', '<=', '>', '>=', '==', '!='].includes(op)) return a;
    i++; const b = sum();
    return { '<': a < b, '<=': a <= b, '>': a > b, '>=': a >= b, '==': a === b, '!=': a !== b }[op];
  };
  const sum = () => { let v = prod(); for (;;) { if (eat('+')) v += prod(); else if (eat('-')) v -= prod(); else return v; } };
  const prod = () => { let v = unary(); for (;;) { if (eat('*')) v *= unary(); else if (eat('/')) v /= unary(); else return v; } };
  const unary = () => (eat('-') ? -unary() : pow());
  const pow = () => { const b = atom(); return eat('^') || eat('**') ? b ** unary() : b; };
  const atom = () => {
    const t = toks[i++];
    if (t === '(') { const v = or(); need(')'); return v; }
    if (/^\d/.test(t)) return Number(t);
    if (FN[t]) { need('('); const a = [or()]; while (eat(',')) a.push(or()); need(')'); return FN[t](...a); }
    const v = scope(t);
    if (typeof v !== 'number') throw new Error(`plant-modelling: unknown name '${t}' in "${text}"`);
    return v;
  };
  const v = or();
  if (i !== toks.length || (typeof v === 'number' && !Number.isFinite(v))) throw new Error(`plant-modelling: cannot evaluate "${text}"`);
  return v;
}

/** {index of [ or ]: index of its partner}. */
function brackets(word) {
  const out = new Map(), stack = [];
  word.forEach(({ sym }, i) => {
    if (sym === '[') stack.push(i);
    else if (sym === ']' && stack.length) { const j = stack.pop(); out.set(i, j); out.set(j, i); }
  });
  return out;
}

/** Indices of word[i]'s left and right context modules, or null (docs/GRAMMAR.md, #30): both step over ignored symbols
 *  and whole branches; going left the [ that opens i's own branch is left behind; going right a ] ends the axis. */
function neighbours(word, i, match, ignored) {
  let left = null, right = null;
  for (let j = i - 1; j >= 0;) {
    const s = word[j].sym;
    if (s === ']' && match.has(j)) j = match.get(j) - 1;
    else if (s === '[' || s === ']' || ignored(s)) j--;
    else { left = j; break; }
  }
  for (let j = i + 1; j < word.length;) {
    const s = word[j].sym;
    if (s === '[' && match.has(j)) j = match.get(j) + 1;
    else if (s === ']') break;
    else if (s === '[' || ignored(s)) j++;
    else { right = j; break; }
  }
  return [left, right];
}

/** Rewrite a word list `steps` times, each module from the previous word (context included). rules: sym -> {params,
 *  cases: [{test(scope), successor(scope), params?, left?, right?}]}; a case's params override the rule's, and left /
 *  right are {sym, names} context modules whose arguments bind to names. */
function derive(word, rules, steps, ignored) {
  for (let n = 0; n < steps; n++) {
    const match = brackets(word);
    word = word.flatMap((m, i) => {
      const r = rules[m.sym];
      if (!r) return [m];
      let nb = null;
      for (const c of r.cases) {
        const env = Object.fromEntries((c.params ?? r.params).map((p, j) => [p, m.args[j]]));
        let ok = true;
        for (const [side, k] of [[c.left, 0], [c.right, 1]]) {
          if (!side || !ok) continue;
          nb ??= neighbours(word, i, match, ignored);
          const o = nb[k] === null ? null : word[nb[k]];
          if (!o || o.sym !== side.sym || o.args.length !== side.names.length) ok = false;
          else side.names.forEach((nm, j) => { env[nm] = o.args[j]; });
        }
        if (ok && c.test(env)) return c.successor(env);
      }
      return [m];
    });
  }
  return word;
}

/** Canonical grammar -> drawn commands, as the web viewer draws them: ' multiplies length by shrink, [ ] scope it. */
function canonicalDrawn({ axiom, rules, shrink, turns }, steps, tokens) {
  const R = normalizeRules(rules);
  const ev = (e, env) => evaluate(e.replace(TOKEN, (_, id) => `T${Object.keys(tokens).indexOf(id)}`),
    n => (n in env ? env[n] : /^T\d+$/.test(n) ? Object.values(tokens)[+n.slice(1)] : undefined));
  const mods = (s, env) => words(s).map(w => ({ sym: w.sym, args: w.args.map(a => ev(a, env)) }));
  const ctx = (t, sym) => (t ? contextModule(t, sym) : undefined);
  const compiled = Object.fromEntries(Object.entries(R).map(([sym, { params, cases }]) => [sym, {
    params, cases: cases.map(c => ({
      test: env => !c.condition || ev(c.condition, env) === true, successor: env => mods(c.successor, env),
      left: ctx(c.left, sym), right: ctx(c.right, sym),
    })),
  }]));
  const out = []; const stack = []; let len = 1;
  for (const { sym } of derive(mods(axiom, {}), compiled, steps, sym => "FL'".includes(sym) || !/^[A-Za-z0-9]$/.test(sym))) {
    if (sym === '[') stack.push(len); else if (sym === ']') len = stack.pop();
    else if (sym === "'") len *= shrink;
    else if (sym === 'F' || sym === 'L') out.push([sym, len]);
    else if (turns[sym]) out.push(['turn', turns[sym].sign * turns[sym].value]);
  }
  return out;
}

/** Generated L-Py text -> drawn commands, read back from the file (its constants, axiom and productions). */
function lpyDrawn(text, steps) {
  const consts = Object.fromEntries([...text.matchAll(/^([A-Z][A-Z0-9_]*) = (-?[\d.]+)/gm)].map(([, n, v]) => [n, Number(v)]));
  const ev = (e, env) => evaluate(e, n => (n in env ? env[n] : consts[n]));
  const mods = (s, env) => words(s).map(w => ({ sym: w.sym, args: w.sym === '+' || w.sym === '-' ? w.args : w.args.map(a => ev(a, env)) }));
  const lines = text.split('\n');
  const prod = lines.slice(lines.indexOf('production:') + 1, lines.indexOf('endlsystem'));
  const rules = {};
  const head = /^(?:(\S)\(([^)]*)\) < )?(\S)\(([^)]*)\)(?: > (\S)\(([^)]*)\))?\s*(-->\s*(.*)|:)$/;
  const names = t => t.split(',').map(p => p.trim());
  for (let i = 0; i < prod.length; i++) {
    const m = prod[i].match(head);
    if (!m) continue;
    const r = rules[m[3]] ??= { params: [], cases: [] };
    const base = { params: names(m[4]), left: m[1] ? { sym: m[1], names: names(m[2]) } : undefined, right: m[5] ? { sym: m[5], names: names(m[6]) } : undefined };
    if (m[8] !== undefined) { const s = m[8]; r.cases.push({ ...base, test: () => true, successor: env => mods(s, env) }); continue; }
    for (let cond = null; i + 1 < prod.length && /^\s/.test(prod[i + 1]); i++) {
      const l = prod[i + 1].trim(); let k;
      if ((k = l.match(/^(?:if|elif) (.*):$/))) cond = k[1];
      else if (l === 'else:') cond = null;
      else if ((k = l.match(/^produce (.*)$/))) {
        const c = cond, s = k[1];
        r.cases.push({ ...base, test: env => c === null || ev(c, env) === true, successor: env => mods(s, env) });
      }
    }
  }
  const ignore = new Set((text.match(/^ignore: (.*)$/m)?.[1] ?? '').split(' ').filter(Boolean));
  const axiom = mods(text.match(/^Axiom: (.*)$/m)[1], {});
  const out = [];
  for (const { sym, args } of derive(axiom, rules, steps, sym => ignore.has(sym))) {
    if (sym === 'F' || sym === '~l') out.push([sym === 'F' ? 'F' : 'L', args[0]]);
    else if (sym === '+' || sym === '-') out.push(['turn', (sym === '+' ? 1 : -1) * consts[args[0]]]);
  }
  return out;
}

/** Derive both forms the full derivation length and compare every drawn command; throws on a mismatch. */
export function drawnCheck(species, grammar, lpyText, tokens) {
  const a = canonicalDrawn(grammar, grammar.iterations, tokens), b = lpyDrawn(lpyText, grammar.iterations);
  const close = (x, y) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x));
  const bad = a.length !== b.length ? a.length : a.findIndex(([s, v], i) => s !== b[i][0] || !close(v, b[i][1]));
  if (bad !== -1) {
    throw new Error(`plant-modelling: ${species}.lpy draws differently from canonical at command ${bad} ` +
      `(canonical ${JSON.stringify(a[bad] ?? 'end')}, L-Py ${JSON.stringify(b[bad] ?? 'end')}; ${a.length} vs ${b.length} commands)`);
  }
  return a.length;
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
  const text = L.join('\n') + '\n' + constLines.join('\n') + '\n' + body;
  const grammar = {
    axiom: axiom.value, rules: rules.value, iterations: iterations.value, shrink: shrink.value,
    turns: Object.fromEntries(Object.entries(turnsRec.value).map(([s, { angle, sign }]) => [s, { sign, value: byId.get(refId(angle)).value }])),
  };
  const tokens = Object.fromEntries([...names].map(([, id]) => [id, byId.get(id).value]));
  return { text, grammar, tokens };
}

export default {
  id: 'plant-modelling',
  audience: 'Plant modellers and botanists using L-system tools (L-Py / OpenAlea)',
  formats: ['<species>.lpy per species (L-Py grammar; angles and other tokens resolved into named constants, length carried as the first module parameter, rule parameters and conditions in L-Py\'s native syntax)'],
  run({ ofKind, byId, out }) {
    const params = ofKind('parameter').filter(r => r.id.startsWith('lsystem.'));
    const p = new Map(params.map(r => [r.id, r]));
    const species = [...new Set(params.map(r => r.id.split('.')[1]))].sort();
    const checked = [];
    for (const s of species) {
      const { text, grammar, tokens } = grammarFile(s, p, byId);
      const file = join(out, `${s}.lpy`);
      writeFileSync(file, text);
      checked.push(`${s} ${drawnCheck(s, grammar, readFileSync(file, 'utf8'), tokens)} commands`);
    }
    return [...species.map(s => `${s}.lpy`), `drawn lengths and turns match canonical (${checked.join('; ')})`];
  },
};
