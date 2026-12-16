"""Reference parser and evaluator for parametric L-system grammars (docs/GRAMMAR.md, #28).

Standard library only, no eval: an expression can read its rule's parameters and {token} values,
nothing else. Every other evaluator (the viewer's, the L-Py export) must reproduce what this one
expands; check/grammar_conformance.py holds them to the shared conformance grammar.

    rules = normalize_rules(record["value"])      # old {"A": "F[+P]A"} form is a rule with no parameters
    word  = expand(axiom, rules, n, tokens)        # [(symbol, (args...)), ...]
    module_string(word)                            # "F[+P(0.5)]A(1)"
"""
import math, re

KEYWORDS = {"and", "or", "not"}
PROFILE_FUNCS = ("profile", "sampled")  # first argument is a {token} holding a profile (docs/PROFILES.md, #24)
FUNCS = {"min": (2, None), "max": (2, None), "clamp": (3, 3), "profile": (2, 2), "sampled": (2, 2)}  # name: (min args, max args)
NAME = re.compile(r"[a-z_][a-z0-9_]*")
TOKEN = re.compile(r"\{([a-z0-9_-]+(?:\.[a-z0-9_-]+)*)\}|(\d+(?:\.\d+)?)|([a-z_][a-z0-9_]*)|(<=|>=|==|!=|[-+*/^(),<>])|(\S)")
PROBABILITY = re.compile(r"\{([a-z0-9_-]+(?:\.[a-z0-9_-]+)*)\}")
CONTEXT = re.compile(r"(\S)(?:\(\s*([a-z_][a-z0-9_]*(?:\s*,\s*[a-z_][a-z0-9_]*)*)\s*\))?")
NUMERIC_SYMBOLS = set()  # symbols that may take arguments without a rule (none yet: F, turns and L come with #25/#26)


class GrammarError(ValueError):
    pass


def is_ignored(sym):
    """Symbols context matching steps over (#30, docs/GRAMMAR.md): drawing symbols F, L and ' and every turn symbol.
    Brackets are not ignored: they are the branch structure the matcher follows."""
    return sym in "FL'" or (not sym.isalnum() and sym not in "[]")


# --- expressions -------------------------------------------------------------------------------

def tokenize(text):
    out = []
    for m in TOKEN.finditer(text):
        ref, num, name, op, bad = m.groups()
        if bad: raise GrammarError(f"unexpected character {bad!r} in {text!r}")
        out.append(("ref", ref) if ref else ("num", num) if num else ("name", name) if name else ("op", op))
    return out


class Parser:
    """Recursive descent over docs/GRAMMAR.md. Each node is (type, ...) and every node is typed: num or bool."""

    def __init__(self, text, params):
        self.text, self.toks, self.i, self.params = text, tokenize(text), 0, params

    def peek(self, kind=None, val=None):
        t = self.toks[self.i] if self.i < len(self.toks) else (None, None)
        return t if (kind is None or t[0] == kind) and (val is None or t[1] == val) else None

    def take(self, kind=None, val=None):
        t = self.peek(kind, val)
        if t: self.i += 1
        return t

    def need(self, kind, val):
        if not self.take(kind, val): raise GrammarError(f"expected {val!r} in {self.text!r}")

    def full(self, want):
        node = self.expr()
        if self.i < len(self.toks): raise GrammarError(f"unexpected {self.toks[self.i][1]!r} in {self.text!r}")
        if typeof(node) != want: raise GrammarError(f"{self.text!r} is a {'number' if typeof(node) == 'num' else 'condition'}, expected a {'number' if want == 'num' else 'condition'}")
        return node

    def expr(self):
        node = self.and_()
        while self.take("name", "or"): node = ("or", self.want(node, "bool"), self.want(self.and_(), "bool"))
        return node

    def and_(self):
        node = self.not_()
        while self.take("name", "and"): node = ("and", self.want(node, "bool"), self.want(self.not_(), "bool"))
        return node

    def not_(self):
        if self.take("name", "not"): return ("not", self.want(self.not_(), "bool"))
        return self.cmp()

    def cmp(self):
        node = self.sum()
        for op in ("<", "<=", ">", ">=", "==", "!="):
            if self.take("op", op):
                node = ("cmp", op, self.want(node, "num"), self.want(self.sum(), "num"))
                if any(self.peek("op", o) for o in ("<", "<=", ">", ">=", "==", "!=")):
                    raise GrammarError(f"comparisons do not chain in {self.text!r}; use and")
                break
        return node

    def sum(self):
        node = self.prod()
        while True:
            t = self.take("op", "+") or self.take("op", "-")
            if not t: return node
            node = ("bin", t[1], self.want(node, "num"), self.want(self.prod(), "num"))

    def prod(self):
        node = self.unary()
        while True:
            t = self.take("op", "*") or self.take("op", "/")
            if not t: return node
            node = ("bin", t[1], self.want(node, "num"), self.want(self.unary(), "num"))

    def unary(self):
        if self.take("op", "-"): return ("neg", self.want(self.unary(), "num"))
        return self.pow()

    def pow(self):
        node = self.atom()
        if self.take("op", "^"): node = ("bin", "^", self.want(node, "num"), self.want(self.unary(), "num"))
        return node

    def atom(self):
        if t := self.take("num"): return ("num", float(t[1]) if "." in t[1] else int(t[1]))
        if t := self.take("ref"): return ("ref", t[1])
        if self.take("op", "("):
            node = self.expr(); self.need("op", ")"); return node
        if t := self.take("name"):
            name = t[1]
            if name in FUNCS:
                self.need("op", "(")
                args = [self.expr()]
                while self.take("op", ","): args.append(self.expr())
                self.need("op", ")")
                lo, hi = FUNCS[name]
                if len(args) < lo or (hi and len(args) > hi):
                    raise GrammarError(f"{name}() takes {lo}{'' if hi == lo else '+' if not hi else f'-{hi}'} arguments in {self.text!r}")
                if name in PROFILE_FUNCS and args[0][0] != "ref": raise GrammarError(f"{name}() needs a {{token}} first in {self.text!r}")
                return ("call", name, [a if name in PROFILE_FUNCS and k == 0 else self.want(a, "num") for k, a in enumerate(args)])
            if name in KEYWORDS: raise GrammarError(f"unexpected {name!r} in {self.text!r}")
            if name not in self.params: raise GrammarError(f"unbound name {name!r} in {self.text!r}")
            return ("name", name)
        got = self.peek()
        raise GrammarError(f"unexpected {got[1]!r} in {self.text!r}" if got[0] else f"{self.text!r} ends too early")

    def want(self, node, kind):
        if typeof(node) != kind: raise GrammarError(f"expected a {'number' if kind == 'num' else 'condition'} in {self.text!r}")
        return node


def typeof(node):
    return "bool" if node[0] in ("or", "and", "not", "cmp") else "num"


def parse_expr(text, params=(), want="num"):
    return Parser(text, set(params)).full(want)


def walk(node):
    """Every node of an expression tree, depth first."""
    yield node
    for part in node[1:]:
        if isinstance(part, tuple): yield from walk(part)
        if isinstance(part, list):
            for p in part: yield from walk(p)


def evaluate(node, env, tokens):
    k = node[0]
    if k == "num": return node[1]
    if k == "name": return env[node[1]]
    if k == "ref":
        if node[1] not in tokens: raise GrammarError(f"unknown token {{{node[1]}}}")
        return tokens[node[1]]
    if k == "neg": return -evaluate(node[1], env, tokens)
    if k == "not": return not evaluate(node[1], env, tokens)
    if k == "and": return evaluate(node[1], env, tokens) and evaluate(node[2], env, tokens)
    if k == "or": return evaluate(node[1], env, tokens) or evaluate(node[2], env, tokens)
    if k == "cmp":
        a, b = evaluate(node[2], env, tokens), evaluate(node[3], env, tokens)
        return {"<": a < b, "<=": a <= b, ">": a > b, ">=": a >= b, "==": a == b, "!=": a != b}[node[1]]
    if k == "bin":
        a, b = evaluate(node[2], env, tokens), evaluate(node[3], env, tokens)
        if node[1] == "/" and b == 0: raise GrammarError("division by zero")
        if node[1] == "^" and a < 0 and b != int(b): raise GrammarError("negative number to a fractional power")
        try:
            v = {"+": lambda: a + b, "-": lambda: a - b, "*": lambda: a * b, "/": lambda: a / b, "^": lambda: float(a) ** b}[node[1]]()
        except OverflowError:
            v = float("inf")
        if not math.isfinite(v): raise GrammarError("result is not a finite number")
        return v
    if k == "call":
        if node[1] in PROFILE_FUNCS:
            pts = env.get("#p", {}).get(node[2][0][1])
            if pts is None: raise GrammarError(f"{node[1]}(): {{{node[2][0][1]}}} has no profile")
            t = evaluate(node[2][1], env, tokens)
            if node[1] == "profile": return profile_median(pts, t)
            if "#u" not in env: raise GrammarError("sampled() draws a random number, so it cannot be used in the axiom")
            return profile_sample(pts, t, env["#u"]())
        args = [evaluate(a, env, tokens) for a in node[2]]
        if node[1] == "clamp": return min(max(args[0], args[1]), args[2])
        return min(args) if node[1] == "min" else max(args)
    raise GrammarError(f"bad node {k}")


# --- profiles (docs/PROFILES.md, #24) ------------------------------------------------------------

def lerp(x, y, w):
    return x + (y - x) * w


def profile_segment(points, t):
    """(a, b, w): the two points around relative position t and the weight of b. Outside the measured positions the
    nearest end point holds (no extrapolation)."""
    if t <= points[0]["position"]: return points[0], points[0], 0.0
    if t >= points[-1]["position"]: return points[-1], points[-1], 0.0
    for a, b in zip(points, points[1:]):
        if t <= b["position"]: return a, b, (t - a["position"]) / (b["position"] - a["position"])


def profile_median(points, t):
    """profile(token, t): the median at position t, linear between points."""
    a, b, w = profile_segment(points, t)
    return lerp(a["median"], b["median"], w)


def profile_sample(points, t, u):
    """sampled(token, t) with draw u in [0, 1): the quantile function at position t, piecewise linear through min (0), q1
    (0.25), median (0.5), q3 (0.75) and max (1), each interpolated linearly in position. Where either neighbouring point
    has no quartiles (fewer than 5 images) the levels are min, median and max only. Never leaves the measured range."""
    a, b, w = profile_segment(points, t)
    quart = all(k in p for p in (a, b) for k in ("q1", "q3"))
    keys = [(0.0, "min"), (0.25, "q1"), (0.5, "median"), (0.75, "q3"), (1.0, "max")] if quart else [(0.0, "min"), (0.5, "median"), (1.0, "max")]
    vals = [(lv, lerp(a[k], b[k], w)) for lv, k in keys]
    for (l0, v0), (l1, v1) in zip(vals, vals[1:]):
        if u < l1: return lerp(v0, v1, (u - l0) / (l1 - l0))
    return vals[-1][1]


# --- module strings ----------------------------------------------------------------------------

def split_args(text):
    """Split 'a, min(b, c)' at top-level commas."""
    out, depth, cur = [], 0, ""
    for c in text:
        depth += (c == "(") - (c == ")")
        if c == "," and depth == 0: out.append(cur); cur = ""
        else: cur += c
    return out + [cur]


def parse_word(text, params=()):
    """A successor or axiom: [(symbol, [arg trees])]. A symbol is one character; whitespace is ignored."""
    out, i = [], 0
    while i < len(text):
        c = text[i]
        if c.isspace(): i += 1; continue
        if c in "(),{}": raise GrammarError(f"unexpected {c!r} at {i} in {text!r}")
        i += 1
        args = []
        if i < len(text) and text[i] == "(":
            depth, j = 0, i
            while j < len(text):
                depth += (text[j] == "(") - (text[j] == ")")
                if depth == 0: break
                j += 1
            if depth: raise GrammarError(f"unclosed '(' after {c!r} in {text!r}")
            inner = text[i + 1:j]
            if not inner.strip(): raise GrammarError(f"empty argument list after {c!r} in {text!r}")
            args = [parse_expr(a, params, "num") for a in split_args(inner)]
            i = j + 1
        out.append((c, args))
    depth = 0
    for c, _ in out:
        depth += (c == "[") - (c == "]")
        if depth < 0: break
    if depth: raise GrammarError(f"unbalanced brackets in {text!r}")
    return out


def skeleton(text):
    """The bare symbol string, parameters stripped: 'F[+P(t)]A(t+1)' -> 'F[+P]A'. Descriptor checks read this."""
    out, depth = "", 0
    for c in text:
        if c == "(": depth += 1
        elif c == ")": depth -= 1
        elif depth == 0 and not c.isspace(): out += c
    return out


def parse_context(text, where):
    """'B(x, y)' -> ('B', ['x', 'y']); a context is one module whose parameters are fresh names."""
    m = CONTEXT.fullmatch(text.strip()) if isinstance(text, str) else None
    if not m or m[1] in "()[],{}" or is_ignored(m[1]): raise GrammarError(f"{where}: context {text!r} must be one module of the form B or B(x, y), not a bracket, turn or drawing symbol")
    return m[1], [n.strip() for n in m[2].split(",")] if m[2] else []


def normalize_rules(value):
    """Canonical rules value -> {symbol: {"params": [...], "cases": [{"condition"?, "successor"}]}}."""
    out = {}
    for sym, r in value.items():
        if isinstance(r, str): r = {"params": [], "cases": [{"successor": r}]}
        extra = set(r) - {"params", "cases"}
        if extra: raise GrammarError(f"rule {sym}: unknown field(s) {sorted(extra)}")
        out[sym] = {"params": list(r.get("params", [])), "cases": list(r["cases"])}
    return out


def compile_rules(rules):
    """Parse every rule; raises GrammarError on the first problem (validate.py reports them all).
    -> {symbol: (params, [(condition tree | None, successor word, left, right, probability token id | None)])}; left / right are (symbol, names) or None."""
    out = {}
    for sym, r in normalize_rules(rules).items():
        ps = r["params"]
        for c in r["cases"]:
            extra = set(c) - {"condition", "successor", "left", "right", "probability"}
            if extra: raise GrammarError(f"rule {sym}: unknown case field(s) {sorted(extra)}")
        weighted = ["probability" in c for c in r["cases"]]
        if any(weighted):
            if not all(weighted): raise GrammarError(f"rule {sym}: either every case has a probability or none does")
            if len(weighted) < 2: raise GrammarError(f"rule {sym}: a stochastic rule needs at least two alternatives")
            if any(k in c for c in r["cases"] for k in ("condition", "left", "right")):
                raise GrammarError(f"rule {sym}: a stochastic case cannot also have a condition or context (docs/GRAMMAR-STOCHASTIC.md)")
        for p in ps:
            if not NAME.fullmatch(p) or p in KEYWORDS or p in FUNCS: raise GrammarError(f"rule {sym}: bad parameter name {p!r}")
        if len(set(ps)) != len(ps): raise GrammarError(f"rule {sym}: repeated parameter")
        cases = []
        for c in r["cases"]:
            left = parse_context(c["left"], f"rule {sym}") if "left" in c else None
            right = parse_context(c["right"], f"rule {sym}") if "right" in c else None
            names = ps + (left[1] if left else []) + (right[1] if right else [])
            for n in names[len(ps):]:
                if n in KEYWORDS or n in FUNCS: raise GrammarError(f"rule {sym}: bad context parameter name {n!r}")
            if len(set(names)) != len(names): raise GrammarError(f"rule {sym}: a context parameter repeats another parameter's name")
            prob = None
            if "probability" in c:
                m = PROBABILITY.fullmatch(c["probability"]) if isinstance(c["probability"], str) else None
                if not m: raise GrammarError(f"rule {sym}: probability {c['probability']!r} must be one {{token}} reference, not a number")
                prob = m[1]
            cases.append((parse_expr(c["condition"], names, "bool") if "condition" in c else None, parse_word(c["successor"], names), left, right, prob))
        out[sym] = (ps, cases)
    return out


def is_turn(sym):
    return not sym.isalnum() and sym not in "[]'"


def arity_errors(word, compiled, where):
    """A module takes as many arguments as its rule has parameters; a turn symbol with no rule takes none (its bound
    angle) or one (the angle in degrees, #24); every other symbol without a rule takes none."""
    errs = []
    for sym, args in word:
        want = len(compiled[sym][0]) if sym in compiled else 0
        if sym not in compiled and is_turn(sym) and len(args) == 1: continue
        if len(args) != want and sym not in NUMERIC_SYMBOLS:
            errs.append(f"{where}: module {sym} takes {want} parameter(s), given {len(args)}")
    return errs


def brackets(word):
    """{index of [ or ]: index of its partner}; an unbalanced bracket has none."""
    out, stack = {}, []
    for i, (s, _) in enumerate(word):
        if s == "[": stack.append(i)
        elif s == "]" and stack: j = stack.pop(); out[i], out[j] = j, i
    return out


def neighbours(word, i, match):
    """(left, right) indices of the modules that are word[i]'s context, or None (docs/GRAMMAR.md, #30).
    Both steps over ignored symbols and over whole branches. Going left, a [ that opens the branch word[i] is in
    is left behind, so the parent is the left neighbour; going right, a ] ends the axis: no right neighbour."""
    j, left = i - 1, None
    while j >= 0:
        s = word[j][0]
        if s == "]" and j in match: j = match[j] - 1
        elif s == "[" or s == "]" or is_ignored(s): j -= 1
        else: left = j; break
    j, right, n = i + 1, None, len(word)
    while j < n:
        s = word[j][0]
        if s == "[" and j in match: j = match[j] + 1
        elif s == "]": break
        elif s == "[" or is_ignored(s): j += 1
        else: right = j; break
    return left, right


def context_env(spec, idx, word):
    """The names a context module binds, or None when it is absent or is not the module the case names."""
    if idx is None or word[idx][0] != spec[0] or len(word[idx][1]) != len(spec[1]): return None
    return dict(zip(spec[1], word[idx][1]))


def context_errors(compiled, words, rid):
    """Validator (#30): each context module must be one the grammar uses, with as many parameters as it is given.
    words: [(where, word, condition)] for every successor and the axiom."""
    arity, errs = {s: len(ps) for s, (ps, _) in compiled.items()}, []
    for _, w, _c in words:
        for s, args in w: arity.setdefault(s, len(args))
    for s, (_, cases) in compiled.items():
        for _c, _w, left, right, _p in cases:
            for side, ctx in (("left", left), ("right", right)):
                if not ctx: continue
                if ctx[0] not in arity: errs.append(f"{rid} rule {s}: {side} context {ctx[0]} is not a module of this grammar")
                elif arity[ctx[0]] != len(ctx[1]): errs.append(f"{rid} rule {s}: {side} context {ctx[0]} takes {arity[ctx[0]]} parameter(s), given {len(ctx[1])}")
    return errs


M32 = 0xFFFFFFFF


def fmix32(h):
    """MurmurHash3's 32-bit finalizer: a bijection on 32-bit integers."""
    h ^= h >> 16; h = (h * 0x85EBCA6B) & M32
    h ^= h >> 13; h = (h * 0xC2B2AE35) & M32
    return h ^ (h >> 16)


def draw(seed, step, j):
    """The j-th random number (0-based) of derivation step `step` (0-based) for `seed`, in [0, 1): a counter-based
    generator, so a draw depends only on these three integers (docs/GRAMMAR-STOCHASTIC.md). 32 bits, exact in a double."""
    h = fmix32((seed + 0x9E3779B9) & M32)
    h = fmix32(h ^ ((step + 1) & M32))
    h = fmix32(h ^ ((j + 1) & M32))
    return h / 4294967296


def choose(cases, tokens, u):
    """The first alternative whose running total of probabilities exceeds u; the last one if rounding leaves none."""
    total = 0.0
    for c in cases:
        total += tokens[c[4]]
        if u < total: return c
    return cases[-1]


def expand(axiom, rules, n, tokens, limit=400000, seed=None, profiles=None):
    """Rewrite n times in parallel. In each rule the first case whose context and condition hold applies; no case, no change.
    Context is read from the word being rewritten, never from the one being built."""
    compiled = compile_rules(rules)
    uses_context = any(c[2] or c[3] for _, cases in compiled.values() for c in cases)
    stochastic = {s for s, (_, cases) in compiled.items() if cases[0][4]}
    if stochastic and seed is None: raise GrammarError(f"rule(s) {sorted(stochastic)} are stochastic: expand needs a seed")
    prof = {"#p": profiles or {}}
    word = [(s, tuple(evaluate(a, dict(prof), tokens) for a in args)) for s, args in parse_word(axiom)]
    for step in range(n):
        if len(word) >= limit: break
        j = [0]  # draws made so far in this step: one per module of a stochastic rule, then one per sampled() call, in word order

        def nextu(step=step):
            if seed is None: raise GrammarError("sampled() needs a seed")
            j[0] += 1
            return draw(seed, step, j[0] - 1)
        base = prof | {"#u": nextu}
        match = brackets(word) if uses_context else {}
        nxt = []
        for i, (sym, vals) in enumerate(word):
            rule = compiled.get(sym)
            if rule is None: nxt.append((sym, vals)); continue
            ps, cases = rule
            if len(vals) != len(ps): raise GrammarError(f"module {sym} takes {len(ps)} parameter(s), given {len(vals)}")
            if sym in stochastic:
                pick = choose(cases, tokens, nextu())
                nxt += [(s, tuple(evaluate(a, base | dict(zip(ps, vals)), tokens) for a in args)) for s, args in pick[1]]
                continue
            nb = neighbours(word, i, match) if any(c[2] or c[3] for c in cases) else (None, None)
            for cond, succ, left, right, _p in cases:
                env = base | dict(zip(ps, vals))
                if left:
                    got = context_env(left, nb[0], word)
                    if got is None: continue
                    env |= got
                if right:
                    got = context_env(right, nb[1], word)
                    if got is None: continue
                    env |= got
                if cond is None or evaluate(cond, env, tokens):
                    nxt += [(s, tuple(evaluate(a, env, tokens) for a in args)) for s, args in succ]
                    break
            else:
                nxt.append((sym, vals))
        word = nxt
    return word


def probability_errors(compiled, tokens_by_id, rid):
    """Validator (#29): each stochastic rule's probabilities are number tokens in [0, 1] that sum to 1 (within 1e-9).
    tokens_by_id: token id -> canonical record."""
    errs = []
    for s, (_, cases) in compiled.items():
        if not cases[0][4]: continue
        vals = []
        for c in cases:
            t = tokens_by_id.get(c[4])
            if not t or t["kind"] != "parameter" or t["type"] != "number": errs.append(f"{rid} rule {s}: probability {{{c[4]}}} is not a number token"); continue
            if not 0 <= t["value"] <= 1: errs.append(f"{rid} rule {s}: probability {{{c[4]}}} = {t['value']} is outside [0, 1]")
            vals.append(t["value"])
        if len(vals) == len(cases) and abs(sum(vals) - 1) > 1e-9: errs.append(f"{rid} rule {s}: probabilities sum to {sum(vals):g}, not 1")
    return errs


def fmt(x):
    """Numbers in module strings: rounded to 6 decimals, trailing zeros dropped, -0 -> 0."""
    s = f"{x:.6f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def module_string(word):
    return "".join(s + (f"({','.join(fmt(v) for v in vals)})" if vals else "") for s, vals in word)
