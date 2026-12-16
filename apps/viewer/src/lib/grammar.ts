// Parametric L-system evaluator for the viewer (docs/GRAMMAR.md, #28). A second implementation of
// core's reference (core/intake/grammar.py), held to it by the shared conformance grammar:
// `npm run test -w apps/viewer` expands @lsys-tokens/core/grammar-conformance.json and must match.
// No eval: expressions read only their rule's parameters and token values.
// Erasable TypeScript only, so Node can run this file directly for the conformance test.

export type Case = { condition?: string; successor: string; left?: string; right?: string; probability?: string };
export type RuleValue = string | { params?: string[]; cases: Case[] };
export type Rules = Record<string, RuleValue>;
export type Module = [symbol: string, args: number[]];
type Node =
  | ['num', number] | ['name', string] | ['ref', string] | ['neg', Node] | ['not', Node]
  | ['and' | 'or', Node, Node] | ['cmp' | 'bin', string, Node, Node] | ['call', string, Node[]];

const FUNCS: Record<string, [number, number]> = { min: [2, Infinity], max: [2, Infinity], clamp: [3, 3], profile: [2, 2], sampled: [2, 2] };
const KEYWORDS = new Set(['and', 'or', 'not']);
const CMP = ['<=', '>=', '==', '!=', '<', '>'];
const TOKEN = /\{([a-z0-9_-]+(?:\.[a-z0-9_-]+)*)\}|(\d+(?:\.\d+)?)|([a-z_][a-z0-9_]*)|(<=|>=|==|!=|[-+*/^(),<>])|(\S)/g;
const isBool = (n: Node) => n[0] === 'or' || n[0] === 'and' || n[0] === 'not' || n[0] === 'cmp';

function parseExpr(text: string, params: string[], want: 'num' | 'bool'): Node {
  const toks: [string, string][] = [];
  for (const m of text.matchAll(TOKEN)) {
    if (m[5]) throw new Error(`unexpected character '${m[5]}' in "${text}"`);
    toks.push(m[1] ? ['ref', m[1]] : m[2] ? ['num', m[2]] : m[3] ? ['name', m[3]] : ['op', m[4]]);
  }
  let i = 0;
  const peek = (k: string, v?: string) => i < toks.length && toks[i][0] === k && (v === undefined || toks[i][1] === v);
  const take = (k: string, v?: string) => (peek(k, v) ? toks[i++] : null);
  const need = (v: string) => { if (!take('op', v)) throw new Error(`expected '${v}' in "${text}"`); };
  const typed = (n: Node, bool: boolean) => {
    if (isBool(n) !== bool) throw new Error(`expected a ${bool ? 'condition' : 'number'} in "${text}"`);
    return n;
  };
  const expr = (): Node => { let n = and(); while (take('name', 'or')) n = ['or', typed(n, true), typed(and(), true)]; return n; };
  const and = (): Node => { let n = not(); while (take('name', 'and')) n = ['and', typed(n, true), typed(not(), true)]; return n; };
  const not = (): Node => (take('name', 'not') ? ['not', typed(not(), true)] : cmp());
  const cmp = (): Node => {
    const n = sum();
    const op = CMP.find(o => peek('op', o));
    if (!op) return n;
    i++;
    const out: Node = ['cmp', op, typed(n, false), typed(sum(), false)];
    if (CMP.some(o => peek('op', o))) throw new Error(`comparisons do not chain in "${text}"; use and`);
    return out;
  };
  const sum = (): Node => {
    let n = prod();
    for (let t; (t = take('op', '+') ?? take('op', '-'));) n = ['bin', t[1], typed(n, false), typed(prod(), false)];
    return n;
  };
  const prod = (): Node => {
    let n = unary();
    for (let t; (t = take('op', '*') ?? take('op', '/'));) n = ['bin', t[1], typed(n, false), typed(unary(), false)];
    return n;
  };
  const unary = (): Node => (take('op', '-') ? ['neg', typed(unary(), false)] : pow());
  const pow = (): Node => { const n = atom(); return take('op', '^') ? ['bin', '^', typed(n, false), typed(unary(), false)] : n; };
  const atom = (): Node => {
    let t;
    if ((t = take('num'))) return ['num', Number(t[1])];
    if ((t = take('ref'))) return ['ref', t[1]];
    if (take('op', '(')) { const n = expr(); need(')'); return n; }
    if ((t = take('name'))) {
      const name = t[1];
      if (name in FUNCS) {
        need('(');
        const args = [expr()];
        while (take('op', ',')) args.push(expr());
        need(')');
        const [lo, hi] = FUNCS[name];
        if (args.length < lo || args.length > hi) throw new Error(`${name}() takes ${lo}-${hi} arguments in "${text}"`);
        return ['call', name, args.map((a, k) => ((name === 'profile' || name === 'sampled') && k === 0 ? a : typed(a, false)))];
      }
      if (KEYWORDS.has(name)) throw new Error(`unexpected '${name}' in "${text}"`);
      if (!params.includes(name)) throw new Error(`unbound name '${name}' in "${text}"`);
      return ['name', name];
    }
    throw new Error(i < toks.length ? `unexpected '${toks[i][1]}' in "${text}"` : `"${text}" ends too early`);
  };
  const n = expr();
  if (i < toks.length) throw new Error(`unexpected '${toks[i][1]}' in "${text}"`);
  return typed(n, want === 'bool');
}

/** Profile points as canonical stores them (docs/PROFILES.md, #24). q1 and q3 come together. */
export type ProfilePoint = { position: number; median: number; min: number; max: number; q1?: number; q3?: number };
/** What profile() and sampled() read: the profile of a token, and the next random number of the step. */
type Ex = { profiles: (id: string) => ProfilePoint[] | undefined; u: () => number };

const lerp = (x: number, y: number, w: number) => x + (y - x) * w;
function segment(pts: ProfilePoint[], t: number): [ProfilePoint, ProfilePoint, number] {
  if (t <= pts[0].position) return [pts[0], pts[0], 0];
  if (t >= pts[pts.length - 1].position) return [pts[pts.length - 1], pts[pts.length - 1], 0];
  for (let k = 0; k + 1 < pts.length; k++) {
    if (t <= pts[k + 1].position) return [pts[k], pts[k + 1], (t - pts[k].position) / (pts[k + 1].position - pts[k].position)];
  }
  throw new Error('unreachable');
}
/** profile(token, t): the median at position t, linear between points; the end points hold outside the measured range. */
export function profileMedian(pts: ProfilePoint[], t: number): number {
  const [a, b, w] = segment(pts, t);
  return lerp(a.median, b.median, w);
}
/** sampled(token, t) for a draw u in [0, 1): the quantile function at t, piecewise linear through min, q1, median, q3, max
 *  (levels 0, .25, .5, .75, 1; only min, median, max where a neighbouring point has no quartiles). Stays in the measured range. */
export function profileSample(pts: ProfilePoint[], t: number, u: number): number {
  const [a, b, w] = segment(pts, t);
  const quart = a.q1 !== undefined && a.q3 !== undefined && b.q1 !== undefined && b.q3 !== undefined;
  const levels: [number, keyof ProfilePoint][] = quart
    ? [[0, 'min'], [0.25, 'q1'], [0.5, 'median'], [0.75, 'q3'], [1, 'max']] : [[0, 'min'], [0.5, 'median'], [1, 'max']];
  const vals = levels.map(([l, k]) => [l, lerp(a[k] as number, b[k] as number, w)] as const);
  for (let k = 0; k + 1 < vals.length; k++) {
    if (u < vals[k + 1][0]) return lerp(vals[k][1], vals[k + 1][1], (u - vals[k][0]) / (vals[k + 1][0] - vals[k][0]));
  }
  return vals[vals.length - 1][1];
}

function evaluate(n: Node, env: Record<string, number>, tokens: (id: string) => number, x: Ex): number | boolean {
  const num = (m: Node) => evaluate(m, env, tokens, x) as number;
  const bool = (m: Node) => evaluate(m, env, tokens, x) as boolean;
  switch (n[0]) {
    case 'num': return n[1];
    case 'name': return env[n[1]];
    case 'ref': return tokens(n[1]);
    case 'neg': return -num(n[1]);
    case 'not': return !bool(n[1]);
    case 'and': return bool(n[1]) && bool(n[2]);
    case 'or': return bool(n[1]) || bool(n[2]);
    case 'cmp': {
      const a = num(n[2]), b = num(n[3]);
      return { '<': a < b, '<=': a <= b, '>': a > b, '>=': a >= b, '==': a === b, '!=': a !== b }[n[1]]!;
    }
    case 'bin': {
      const a = num(n[2]), b = num(n[3]);
      if (n[1] === '/' && b === 0) throw new Error('division by zero');
      if (n[1] === '^' && a < 0 && !Number.isInteger(b)) throw new Error('negative number to a fractional power');
      const v = n[1] === '+' ? a + b : n[1] === '-' ? a - b : n[1] === '*' ? a * b : n[1] === '/' ? a / b : a ** b;
      if (!Number.isFinite(v)) throw new Error('result is not a finite number');
      return v;
    }
    case 'call': {
      if (n[1] === 'profile' || n[1] === 'sampled') {
        const id = (n[2][0] as ['ref', string])[1], pts = x.profiles(id);
        if (!pts) throw new Error(`${n[1]}(): {${id}} has no profile`);
        const t = num(n[2][1]);
        return n[1] === 'profile' ? profileMedian(pts, t) : profileSample(pts, t, x.u());
      }
      const args = n[2].map(num);
      return n[1] === 'clamp' ? Math.min(Math.max(args[0], args[1]), args[2]) : n[1] === 'min' ? Math.min(...args) : Math.max(...args);
    }
  }
}

/** Successor or axiom -> [symbol, argument trees][]. One-character symbols; whitespace ignored. */
function parseWord(text: string, params: string[]): [string, Node[]][] {
  const out: [string, Node[]][] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (/\s/.test(c)) continue;
    if ('(),{}'.includes(c)) throw new Error(`unexpected '${c}' in "${text}"`);
    const args: Node[] = [];
    if (text[i + 1] === '(') {
      let depth = 0, j = i + 1, cur = '';
      const parts: string[] = [];
      for (; j < text.length; j++) {
        const d = text[j];
        if (d === '(' && depth++ === 0) continue;
        if (d === ')' && --depth === 0) break;
        if (d === ',' && depth === 1) { parts.push(cur); cur = ''; } else cur += d;
      }
      if (depth) throw new Error(`unclosed '(' after ${c} in "${text}"`);
      parts.push(cur);
      for (const p of parts) args.push(parseExpr(p, params, 'num'));
      i = j;
    }
    out.push([c, args]);
  }
  return out;
}

type Ctx = { sym: string; names: string[] } | null;
type Compiled = Record<string, { params: string[]; cases: { cond: Node | null; succ: [string, Node[]][]; left: Ctx; right: Ctx; prob: string | null }[] }>;

/** Seeded draws (docs/GRAMMAR-STOCHASTIC.md, #29): the j-th number of derivation step `step` for `seed`, in [0, 1). Counter-based,
 * identical to core/intake/grammar.py and the generator written into each L-Py file. */
const fmix = (h: number) => {
  h ^= h >>> 16; h = Math.imul(h, 0x85EBCA6B); h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35);
  return (h ^ (h >>> 16)) >>> 0;
};
export function draw(seed: number, step: number, j: number): number {
  let h = fmix((seed + 0x9E3779B9) >>> 0);
  h = fmix((h ^ (step + 1)) >>> 0);
  h = fmix((h ^ (j + 1)) >>> 0);
  return h / 4294967296;
}

/** Symbols context matching steps over: F, L, ' and every turn symbol (brackets are the branch structure). */
const isIgnored = (s: string) => "FL'".includes(s) || !(/^[A-Za-z0-9]$/.test(s) || s === '[' || s === ']');

/** 'B(x, y)' -> {sym: 'B', names: ['x', 'y']}: one module whose parameters are fresh names (docs/GRAMMAR.md, #30). */
function parseContext(text: string, where: string): Ctx {
  const m = /^(\S)(?:\(\s*([a-z_][a-z0-9_]*(?:\s*,\s*[a-z_][a-z0-9_]*)*)\s*\))?$/.exec(text.trim());
  if (!m || '()[],{}'.includes(m[1]) || isIgnored(m[1])) throw new Error(`${where}: context "${text}" must be one module of the form B or B(x, y), not a bracket, turn or drawing symbol`);
  return { sym: m[1], names: m[2] ? m[2].split(',').map(n => n.trim()) : [] };
}

/** {index of [ or ]: index of its partner}. */
function brackets(word: Module[]): Map<number, number> {
  const out = new Map<number, number>(), stack: number[] = [];
  word.forEach(([s], i) => {
    if (s === '[') stack.push(i);
    else if (s === ']' && stack.length) { const j = stack.pop()!; out.set(i, j); out.set(j, i); }
  });
  return out;
}

/** Indices of the modules that are word[i]'s left and right context, or null (docs/GRAMMAR.md, #30): both steps over
 * ignored symbols and whole branches; going left, the [ that opens i's own branch is left behind; going right, a ] ends the axis. */
function neighbours(word: Module[], i: number, match: Map<number, number>): [number | null, number | null] {
  let left: number | null = null, right: number | null = null;
  for (let j = i - 1; j >= 0;) {
    const s = word[j][0];
    if (s === ']' && match.has(j)) j = match.get(j)! - 1;
    else if (s === '[' || s === ']' || isIgnored(s)) j--;
    else { left = j; break; }
  }
  for (let j = i + 1; j < word.length;) {
    const s = word[j][0];
    if (s === '[' && match.has(j)) j = match.get(j)! + 1;
    else if (s === ']') break;
    else if (s === '[' || isIgnored(s)) j++;
    else { right = j; break; }
  }
  return [left, right];
}

/** The names a context module binds, or null when it is absent or not the module the case names. */
function bindContext(ctx: Ctx, idx: number | null, word: Module[]): Record<string, number> | null {
  if (!ctx || idx === null || word[idx][0] !== ctx.sym || word[idx][1].length !== ctx.names.length) return null;
  return Object.fromEntries(ctx.names.map((n, k) => [n, word[idx][1][k]]));
}

export function compile(rules: Rules): Compiled {
  const out: Compiled = {};
  for (const [sym, r] of Object.entries(rules)) {
    const rule = typeof r === 'string' ? { params: [], cases: [{ successor: r }] } : r;
    const params = rule.params ?? [];
    out[sym] = {
      params,
      cases: rule.cases.map(c => {
        const left = c.left === undefined ? null : parseContext(c.left, `rule ${sym}`);
        const right = c.right === undefined ? null : parseContext(c.right, `rule ${sym}`);
        const names = [...params, ...(left?.names ?? []), ...(right?.names ?? [])];
        if (new Set(names).size !== names.length) throw new Error(`rule ${sym}: a context parameter repeats another parameter's name`);
        let prob: string | null = null;
        if (c.probability !== undefined) {
          const m = /^\{([a-z0-9_-]+(?:\.[a-z0-9_-]+)*)\}$/.exec(c.probability);
          if (!m) throw new Error(`rule ${sym}: probability "${c.probability}" must be one {token}`);
          prob = m[1];
        }
        return {
          prob,
          cond: c.condition === undefined ? null : parseExpr(c.condition, names, 'bool'),
          succ: parseWord(c.successor, names), left, right,
        };
      }),
    };
  }
  return out;
}

/** Rewrite n times in parallel; in each rule the first case whose context and condition hold applies; none -> unchanged.
 * Context is read from the word being rewritten, never from the one being built. */
export function expand(axiom: string, rules: Rules, n: number, tokens: (id: string) => number, limit = 400000, seed?: number, profiles: (id: string) => ProfilePoint[] | undefined = () => undefined): Module[] {
  const R = compile(rules);
  const usesContext = Object.values(R).some(r => r.cases.some(c => c.left || c.right));
  let ex: Ex = { profiles, u: () => { throw new Error('sampled() draws a random number, so it cannot be used in the axiom'); } };
  const ev = (a: Node, env: Record<string, number>) => evaluate(a, env, tokens, ex) as number;
  let word: Module[] = parseWord(axiom, []).map(([s, args]) => [s, args.map(a => ev(a, {}))]);
  const stochastic = new Set(Object.entries(R).filter(([, r]) => r.cases[0].prob !== null).map(([s]) => s));
  if (stochastic.size && seed === undefined) throw new Error(`rule(s) ${[...stochastic].join(', ')} are stochastic: expand needs a seed`);
  for (let k = 0; k < n && word.length < limit; k++) {
    const next: Module[] = [];
    let j = 0; // draws made in this step: one per module of a stochastic rule, then one per sampled() call, in word order
    ex = { profiles, u: () => { if (seed === undefined) throw new Error('sampled() needs a seed'); return draw(seed, k, j++); } };
    const match = usesContext ? brackets(word) : new Map<number, number>();
    for (const [i, m] of word.entries()) {
      const rule = R[m[0]];
      if (!rule) { next.push(m); continue; }
      if (m[1].length !== rule.params.length) throw new Error(`module ${m[0]} takes ${rule.params.length} parameter(s), given ${m[1].length}`);
      const own = Object.fromEntries(rule.params.map((p, q) => [p, m[1][q]]));
      if (stochastic.has(m[0])) {
        // the first alternative whose running total of probabilities exceeds the draw; the last one if none does
        const u = ex.u();
        let total = 0;
        const pick = rule.cases.find(c => (total += tokens(c.prob as string)) > u) ?? rule.cases[rule.cases.length - 1];
        for (const [s, args] of pick.succ) next.push([s, args.map(a => ev(a, own))]);
        continue;
      }
      const nb = rule.cases.some(c => c.left || c.right) ? neighbours(word, i, match) : [null, null];
      let done = false;
      for (const c of rule.cases) {
        const env = { ...own };
        if (c.left) { const got = bindContext(c.left, nb[0], word); if (!got) continue; Object.assign(env, got); }
        if (c.right) { const got = bindContext(c.right, nb[1], word); if (!got) continue; Object.assign(env, got); }
        if (c.cond !== null && !evaluate(c.cond, env, tokens, ex)) continue;
        for (const [s, args] of c.succ) next.push([s, args.map(a => ev(a, env))]);
        done = true; break;
      }
      if (!done) next.push(m);
    }
    word = next;
  }
  return word;
}

/** Numbers rounded to 6 decimals, trailing zeros dropped, -0 -> 0 (as core's fmt). */
export const fmt = (x: number) => { const s = x.toFixed(6).replace(/0+$/, '').replace(/\.$/, ''); return s === '-0' ? '0' : s; };
export const moduleString = (w: Module[]) => w.map(([s, a]) => s + (a.length ? `(${a.map(fmt).join(',')})` : '')).join('');

/** One rule for display: "A(i) : i < {…} → …". */
export function ruleLines(sym: string, r: RuleValue): string[] {
  if (typeof r === 'string') return [`${sym} → ${r}`];
  const head = r.params?.length ? `${sym}(${r.params.join(', ')})` : sym;
  return r.cases.map(c => `${c.left ? `${c.left} < ` : ''}${head}${c.right ? ` > ${c.right}` : ''}${c.condition ? ` : ${c.condition}` : ''}${c.probability ? ` : p = ${c.probability}` : ''} → ${c.successor || '(nothing)'}`);
}
