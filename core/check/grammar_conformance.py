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


def lpy_derive(src, n):
    """The reader's derivation of L-Py source src, n steps -> [(symbol, args)]. Also used by check.lpy_run."""
    env = {"min": min, "max": max}
    lines = src.splitlines()
    rules = {}  # sym -> (param names, [(condition or None, successor)])
    k = 0
    while k < len(lines):
        ln = lines[k].split("#")[0].rstrip()
        if m := re.fullmatch(r"([A-Z_][A-Z0-9_]*) = (.+)", ln): env[m[1]] = eval(m[2], {"__builtins__": {}})
        elif ln.startswith("def clamp"): env["clamp"] = lambda x, lo, hi: min(max(x, lo), hi)
        elif ln.startswith("Axiom:"): axiom = ln[6:].strip()
        elif m := re.fullmatch(r"(\w)\(([^)]*)\) --> (.+)", ln): rules[m[1]] = (m[2].split(", "), [(None, m[3])])
        elif m := re.fullmatch(r"(\w)\(([^)]*)\) :", ln):
            cases = []
            k += 1
            while k < len(lines) and lines[k].startswith("  "):
                s = lines[k].strip()
                if s.startswith("produce "): cases.append((None, s[8:]))
                elif c := re.fullmatch(r"(?:if|elif) (.+):", s): k += 1; cases.append((c[1], lines[k].strip()[8:]))
                elif s == "else:": k += 1; cases.append((None, lines[k].strip()[8:]))
                k += 1
            rules[m[1]] = (m[2].split(", "), cases); continue
        k += 1
    word = lpy_words(axiom, env)
    for _ in range(n):
        nxt = []
        for sym, args in word:
            if sym not in rules: nxt.append((sym, args)); continue
            ps, cases = rules[sym]
            local = env | dict(zip(ps, args))
            for cond, succ in cases:
                if cond is None or eval(cond, {"__builtins__": {}}, local):
                    nxt += lpy_words(succ, local); break
            else: nxt.append((sym, args))
        word = nxt
    return word


def main():
    path = HERE / "conformance.json"
    g = json.load(open(path, encoding="utf-8"))
    ref = {str(n): module_string(expand(g["axiom"], g["rules"], n, g["tokens"])) for n in N}
    if "--write" in sys.argv:
        g["expected"] = ref
        path.write_text(json.dumps(g, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
        print("grammar-conformance: wrote expected"); return
    src = subprocess.run(["node", str(HERE / "lpy_emit.mjs")], capture_output=True, text=True, check=True).stdout
    bad = []
    for n in N:
        want = g["expected"].get(str(n))
        lpy = lpy_expand(src, n)
        if ref[str(n)] != want: bad.append(f"reference n={n}: {ref[str(n)]} != expected {want}")
        if lpy != want: bad.append(f"L-Py n={n}: {lpy} != expected {want}")
    print(f"grammar-conformance: reference and L-Py export at n=1..{max(N)}; {len(bad)} differences")
    for b in bad: print("  " + b)
    if bad: sys.exit(1)


if __name__ == "__main__":
    main()
