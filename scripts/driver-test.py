#!/usr/bin/env python3
"""Exploratory driver test (#190 bundle, docs/DRIVER-TEST.md): sword fern pinna insertion angle (measurement records) against the
environment records held for the same GBIF occurrence. Read-only on core/canonical/; stdlib only; deterministic (exact permutation p).
Usage: python3 scripts/driver-test.py [--min-n 10]   (the minimum n is DRIVERS.md section 8 question 1, default taken 2026-12-19)"""
import json, itertools, statistics as st, sys
from pathlib import Path

C = Path(__file__).resolve().parent.parent / "core" / "canonical"
MIN_N = int(sys.argv[sys.argv.index("--min-n") + 1]) if "--min-n" in sys.argv else 10


def recs(k):
    d = json.load(open(C / f"{k}.json", encoding="utf-8")); return d.get("records", d) if isinstance(d, dict) else d


gbif = lambda r: next(s["id"] for s in r["sources"] if s["system"] == "GBIF")


def ranks(v):
    o = sorted(range(len(v)), key=lambda i: v[i]); r = [0.0] * len(v); i = 0
    while i < len(o):
        j = i
        while j + 1 < len(o) and v[o[j + 1]] == v[o[i]]: j += 1
        for k in range(i, j + 1): r[o[k]] = (i + j) / 2 + 1
        i = j + 1
    return r


def pearson(x, y):
    mx, my = st.fmean(x), st.fmean(y)
    sx = sum((a - mx) ** 2 for a in x); sy = sum((b - my) ** 2 for b in y)
    return sum((a - mx) * (b - my) for a, b in zip(x, y)) / (sx * sy) ** 0.5


def perm_p(x, y, stat):
    obs, n, hits = abs(stat(x, y)), len(x), 0
    perms = list(itertools.permutations(y)) if n <= 8 else None
    for p in perms: hits += abs(stat(x, list(p))) >= obs - 1e-12
    return hits / len(perms)


M = [m for m in recs("measurement") if m["context"]["quantity"] == "pinna-insertion"]
angle = {}
for m in M: angle.setdefault(gbif(m), []).append(m["value"])
env = {}
for e in recs("environment"): env.setdefault(e["context"]["variable"], {})[gbif(e)] = e["value"]
print(f"pinna-insertion: {len(M)} images, {len(angle)} occurrences; angle mean {st.fmean(sum(angle.values(), [])):.1f} deg, sd {st.stdev(sum(angle.values(), [])):.1f}")
spear = lambda a, b: pearson(ranks(a), ranks(b))
for var, d in sorted(env.items()):
    ids = sorted(set(d) & set(angle)); n = len(ids)
    x = [d[i] for i in ids]; y = [st.fmean(angle[i]) for i in ids]
    print(f"\n{var}: environment records {len(d)}, with a pinna measurement n={n} of {len(angle)} occurrences")
    if n < 3: print("  no association tested (n < 3)"); continue
    r, rho = pearson(x, y), spear(x, y)
    tag = "exploratory, below the minimum n of %d: reported as a count, not as an association" % MIN_N if n < MIN_N else "exploratory"
    print(f"  x {min(x):g} to {max(x):g}; angle {min(y):.1f} to {max(y):.1f} deg; pearson r {r:.2f} (exact permutation p {perm_p(x, y, pearson):.2f}); spearman rho {rho:.2f} (p {perm_p(x, y, spear):.2f})  [{tag}]")
