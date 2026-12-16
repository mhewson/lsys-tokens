"""Conformance of every grammar evaluator to the shared grammar (#28). python3 -m check.grammar_conformance (from core/)

check/grammar/conformance.json holds one parametric grammar and its expected module strings at n = 1..4.
  1. reference: intake/grammar.py must expand it to `expected` (--write regenerates `expected` from it).
  2. L-Py: the plant-modelling target's translation (check/grammar/lpy_emit.mjs) is expanded by `lpy_expand`
     below, a deliberately small reader of the L-Py subset that target writes, evaluating its Python
     expressions as L-Py would. Module strings drop what is interpretation, not grammar: the length L-Py
     carries as each module's first parameter, F's length, and the turn angle (+(RATE) -> +); ~l -> L.
  3. viewer: apps/viewer runs the same file through its own evaluator (npm run test -w apps/viewer).
Exit 1 on any difference.
"""
import json, re, subprocess, sys
from pathlib import Path
from intake.grammar import expand, fmt, module_string

HERE = Path(__file__).parent / "grammar"
N = range(1, 5)
SEEDS = (1, 2, 3)


def lpy_words(text, env):
    """L-Py successor -> [(symbol, args)], evaluating each argument with env (generated code, our own output)."""
    out, i = [], 0
    while i < len(text):
        c = text[i]
        if c.isspace(): i += 1; continue
        sym = "~l" if text.startswith("~l", i) else c
        i += len(sym)
        args = []
        if i < len(text) and text[i] == "(":
            depth, j, cur, parts = 0, i, "", []
            for j in range(i, len(text)):
                d = text[j]
                if d == "(":
                    depth += 1
                    if depth == 1: continue
                if d == ")":
                    depth -= 1
                    if depth == 0: break
                if d == "," and depth == 1: parts.append(cur); cur = ""
                else: cur += d
            parts.append(cur); i = j + 1
            args = [eval(p, {"__builtins__": {}}, env) for p in parts]
        out.append((sym, args))
    return out


def lpy_expand(src, n):
    return lpy_show(lpy_derive(src, n))


def lpy_show(word):
    """[(symbol, args)] -> module string without lengths and turn angles (see the docstring at the top)."""
    show = lambda s, a: "L" if s == "~l" else s if s in "F+-[]" else s + (f"({','.join(fmt(v) for v in a[1:])})" if a[1:] else "")
    return "".join(show(s, a) for s, a in word)


def lpy_derive(src, n, seed=None):
    """The reader's derivation of L-Py source src, n steps -> [(symbol, args)]. Also used by check.lpy_run.
    Context productions (`left < X > right`) are matched as the file's `ignore:` line and docs/GRAMMAR.md say."""
    env = {"min": min, "max": max}
    lines = src.splitlines()
    draws = set()  # symbols whose rule starts with `_u = _draw()` (#29)
    helpers = "\n".join(re.findall(r"# --- seeded draws.*?# --- end seeded draws|# --- profiles.*?# --- end profiles", src, re.S))
    rules = {}  # sym -> [(param names, left, right, condition or None, successor)] in file order
    ignore = set()
    head = re.compile(r"(?:(\w)\(([^)]*)\) < )?(\w)\(([^)]*)\)(?: > (\w)\(([^)]*)\))?")
    names = lambda t: t.split(", ")
    k = 0
    while k < len(lines):
        ln = lines[k].split("#")[0].rstrip()
        if m := re.fullmatch(r"([A-Z_][A-Z0-9_]*) = (.+)", ln): env[m[1]] = eval(m[2], {"__builtins__": {}})
        elif ln.startswith("def clamp"): env["clamp"] = lambda x, lo, hi: min(max(x, lo), hi)
        elif ln.startswith("Axiom:"): axiom = ln[6:].strip()
        elif ln.startswith("ignore:"): ignore = set(ln[7:].split())
        elif (m := re.fullmatch(r"(.+?) (-->|:)(?: (.+))?", ln)) and (h := head.fullmatch(m[1])):
            base = (names(h[4]), (h[1], names(h[2])) if h[1] else None, (h[5], names(h[6])) if h[5] else None)
            out = rules.setdefault(h[3], [])
            if m[2] == "-->": out.append((*base, None, m[3]))
            else:
                cond = None
                k += 1
                while k < len(lines) and lines[k].startswith("  "):
                    s = lines[k].strip()
                    if s == "_u = _draw()": draws.add(h[3])
                    elif s == "produce" or s.startswith("produce "): out.append((*base, cond, s[8:]))
                    elif c := re.fullmatch(r"(?:if|elif) (.+):", s): cond = c[1]
                    elif s == "else:": cond = None
                    k += 1
                continue
        k += 1
    word = lpy_words(axiom, env)
    ns = {"SEED": env.get("SEED", 1) if seed is None else seed}
    if helpers: exec(helpers, ns)  # the file's own generator and profile functions, as L-Py would run it
    env |= {k: ns[k] for k in ("_median", "_sample") if k in ns}
    for _ in range(n):
        if helpers: ns["StartEach"]()
        match, stack = {}, []
        for i, (sym, _a) in enumerate(word):
            if sym == "[": stack.append(i)
            elif sym == "]" and stack: j = stack.pop(); match[i], match[j] = j, i
        near = lambda i: lpy_neighbours(word, i, match, ignore)
        nxt = []
        for i, (sym, args) in enumerate(word):
            u = ns["_draw"]() if sym in draws else None
            for ps, left, right, cond, succ in rules.get(sym, []):
                local = env | dict(zip(ps, args)) | ({"_u": u} if u is not None else {})
                nb = near(i) if left or right else (None, None)
                ok = True
                for spec, idx in ((left, nb[0]), (right, nb[1])):
                    if not spec: continue
                    if idx is None or word[idx][0] != spec[0] or len(word[idx][1]) != len(spec[1]): ok = False; break
                    local |= dict(zip(spec[1], word[idx][1]))
                if ok and (cond is None or eval(cond, {"__builtins__": {}}, local)):
                    nxt += lpy_words(succ, local); break
            else: nxt.append((sym, args))
        word = nxt
    return word


def lpy_neighbours(word, i, match, ignore):
    """Left and right context of word[i] in L-Py's word: skip ignored symbols and whole branches (docs/GRAMMAR.md, #30)."""
    left = right = None
    j = i - 1
    while j >= 0:
        s = word[j][0]
        if s == "]" and j in match: j = match[j] - 1
        elif s in "[]" or s in ignore: j -= 1
        else: left = j; break
    j = i + 1
    while j < len(word):
        s = word[j][0]
        if s == "[" and j in match: j = match[j] + 1
        elif s == "]": break
        elif s == "[" or s in ignore: j += 1
        else: right = j; break
    return left, right


def stochastic(g):
    """The stochastic section as a grammar of its own: shared turns, the shared and its own tokens."""
    s = g["stochastic"]
    return {"tokens": g["tokens"] | s["tokens"], "turns": g["turns"], "axiom": s["axiom"], "rules": s["rules"]}


def profiles(g):
    """The profiles section (#24) as a grammar of its own, and its profile tokens in the form the evaluators read."""
    s = g["profiles"]
    return {"tokens": g["tokens"] | s["tokens"], "turns": g["turns"], "axiom": s["axiom"], "rules": s["rules"]}, s["profiles"]


def main():
    path = HERE / "conformance.json"
    g = json.load(open(path, encoding="utf-8"))
    ref = {str(n): module_string(expand(g["axiom"], g["rules"], n, g["tokens"])) for n in N}
    if "--write" in sys.argv:
        g["expected"] = ref
        sg = stochastic(g)
        g["stochastic"]["expected"] = {str(k): {str(n): module_string(expand(sg["axiom"], sg["rules"], n, sg["tokens"], seed=k)) for n in N} for k in SEEDS}
        pg, pp = profiles(g)
        g["profiles"]["expected"] = {str(k): {str(n): module_string(expand(pg["axiom"], pg["rules"], n, pg["tokens"], seed=k, profiles=pp)) for n in N} for k in SEEDS}
        path.write_text(json.dumps(g, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
        print("grammar-conformance: wrote expected"); return
    src = subprocess.run(["node", str(HERE / "lpy_emit.mjs")], capture_output=True, text=True, check=True).stdout
    bad = []
    for n in N:
        want = g["expected"].get(str(n))
        lpy = lpy_expand(src, n)
        if ref[str(n)] != want: bad.append(f"reference n={n}: {ref[str(n)]} != expected {want}")
        if lpy != want: bad.append(f"L-Py n={n}: {lpy} != expected {want}")
    sg = stochastic(g)
    src = subprocess.run(["node", str(HERE / "lpy_emit.mjs"), "stochastic"], capture_output=True, text=True, check=True).stdout
    for k in SEEDS:
        for n in N:
            want = g["stochastic"]["expected"].get(str(k), {}).get(str(n))
            ref = module_string(expand(sg["axiom"], sg["rules"], n, sg["tokens"], seed=k))
            lpy = lpy_show(lpy_derive(src, n, k))
            if ref != want: bad.append(f"stochastic reference seed={k} n={n}: {ref} != expected {want}")
            if lpy != want: bad.append(f"stochastic L-Py seed={k} n={n}: {lpy} != expected {want}")
    pg, pp = profiles(g)
    src = subprocess.run(["node", str(HERE / "lpy_emit.mjs"), "profiles"], capture_output=True, text=True, check=True).stdout
    for k in SEEDS:
        for n in N:
            want = g["profiles"]["expected"].get(str(k), {}).get(str(n))
            ref = module_string(expand(pg["axiom"], pg["rules"], n, pg["tokens"], seed=k, profiles=pp))
            lpy = lpy_show(lpy_derive(src, n, k))
            if ref != want: bad.append(f"profiles reference seed={k} n={n}: {ref} != expected {want}")
            if lpy != want: bad.append(f"profiles L-Py seed={k} n={n}: {lpy} != expected {want}")
    print(f"grammar-conformance: reference and L-Py export at n=1..{max(N)}, stochastic and profiles sections at seeds {SEEDS}; {len(bad)} differences")
    for b in bad: print("  " + b)
    if bad: sys.exit(1)


if __name__ == "__main__":
    main()
