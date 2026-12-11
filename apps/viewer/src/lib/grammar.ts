// Parametric L-system evaluator for the viewer (docs/GRAMMAR.md, #28). A second implementation of
// core's reference (core/intake/grammar.py), held to it by the shared conformance grammar:
// `npm run test -w apps/viewer` expands @lsys-tokens/core/grammar-conformance.json and must match.
// No eval: expressions read only their rule's parameters and token values.
// Erasable TypeScript only, so Node can run this file directly for the conformance test.

export type RuleValue = string | { params?: string[]; cases: { condition?: string; successor: string }[] };
export type Rules = Record<string, RuleValue>;
export type Module = [symbol: string, args: number[]];
type Node =
  | ['num', number] | ['name', string] | ['ref', string] | ['neg', Node] | ['not', Node]
  | ['and' | 'or', Node, Node] | ['cmp' | 'bin', string, Node, Node] | ['call', string, Node[]];

const FUNCS: Record<string, [number, number]> = { min: [2, Infinity], max: [2, Infinity], clamp: [3, 3], profile: [2, 2] };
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
        return ['call', name, args.map((a, k) => (name === 'profile' && k === 0 ? a : typed(a, false)))];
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

function evaluate(n: Node, env: Record<string, number>, tokens: (id: string) => number): number | boolean {
  const num = (x: Node) => evaluate(x, env, tokens) as number;
  const bool = (x: Node) => evaluate(x, env, tokens) as boolean;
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
      if (n[1] === 'profile') throw new Error('profile() needs profile tokens, which arrive with #24');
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

type Compiled = Record<string, { params: string[]; cases: { cond: Node | null; succ: [string, Node[]][] }[] }>;

export function compile(rules: Rules): Compiled {
  const out: Compiled = {};
  for (const [sym, r] of Object.entries(rules)) {
    const rule = typeof r === 'string' ? { params: [], cases: [{ successor: r }] } : r;
    const params = rule.params ?? [];
    out[sym] = {
      params,
      cases: rule.cases.map(c => ({
        cond: c.condition === undefined ? null : parseExpr(c.condition, params, 'bool'),
        succ: parseWord(c.successor, params),
      })),
    };
  }
  return out;
}

/** Rewrite n times in parallel; in each rule the first case whose condition holds applies; none -> unchanged. */
export function expand(axiom: string, rules: Rules, n: number, tokens: (id: string) => number, limit = 400000): Module[] {
  const R = compile(rules);
  const ev = (a: Node, env: Record<string, number>) => evaluate(a, env, tokens) as number;
  let word: Module[] = parseWord(axiom, []).map(([s, args]) => [s, args.map(a => ev(a, {}))]);
  for (let k = 0; k < n && word.length < limit; k++) {
    const next: Module[] = [];
    for (const m of word) {
      const rule = R[m[0]];
      if (!rule) { next.push(m); continue; }
      if (m[1].length !== rule.params.length) throw new Error(`module ${m[0]} takes ${rule.params.length} parameter(s), given ${m[1].length}`);
      const env = Object.fromEntries(rule.params.map((p, i) => [p, m[1][i]]));
      const hit = rule.cases.find(c => c.cond === null || evaluate(c.cond, env, tokens));
      if (!hit) next.push(m);
      else for (const [s, args] of hit.succ) next.push([s, args.map(a => ev(a, env))]);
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
  return r.cases.map(c => `${head}${c.condition ? ` : ${c.condition}` : ''} → ${c.successor}`);
}
