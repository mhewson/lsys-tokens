"""Run the plant-modelling output in real L-Py (#43). npm run check:lpy (root), or python3 -m check.lpy_run (core/).

Needs openalea.lpy, which is not on PyPI; install it from conda-forge into its own environment, then run this
script with that environment's python from core/ (python3 -m check.lpy_run needs core/ as the working directory):
  conda create -n lpy -c conda-forge openalea.lpy        (or mamba / micromamba, same arguments)
  cd core && conda run -n lpy python -m check.lpy_run
It is not part of npm run all or CI (a large install); without L-Py it says so and exits 2.

What it runs, headless (no plotting):
  1. the shared grammar conformance case (check/grammar/conformance.json, exported by check/grammar/lpy_emit.mjs),
     derived 1..4 steps: L-Py's module string must equal `expected`, the same strings the reference evaluator,
     the small L-Py reader in grammar_conformance.py and the viewer are held to;
  2. every core/dist/plant-modelling/*.lpy, derived to its own derivation length: L-Py's modules must equal the
     small reader's, symbol by symbol, with every parameter (lengths, turn angles, rule parameters) equal to 1e-9.
     The reader is what npm run all already compares with the reference evaluator, so this ties real L-Py to it.
Prints the L-Py version, one line per case and the first difference; exit 1 on any difference."""
import json, re, subprocess, sys, tempfile
from pathlib import Path
from check.grammar_conformance import HERE, N, lpy_derive, lpy_show

DIST = Path(__file__).resolve().parent.parent / "dist" / "plant-modelling"
TOL = 1e-9


def lpy_version():
    try:
        from importlib.metadata import version
        return version("openalea.lpy")
    except Exception:
        import openalea.lpy as lpy
        return getattr(lpy, "__version__", "unknown")


def lpy_modules(path, n):
    """Real L-Py: derive the file n steps -> [(symbol, args)]. ~l keeps its L-Py name, as in the reader."""
    from openalea.lpy import Lsystem
    ls = Lsystem(str(path))
    ls.derivationLength = n
    out = []
    for m in ls.derive():
        args = list(m.args) if hasattr(m, "args") else [m[i] for i in range(len(m))]
        out.append((m.name, [float(a) if isinstance(a, (int, float)) else a for a in args]))
    return out


def first_difference(got, want):
    for i, ((s, a), (t, b)) in enumerate(zip(got, want)):
        if s != t or len(a) != len(b) or any(abs(x - y) > TOL for x, y in zip(a, b)):
            return f"module {i}: L-Py {s}{tuple(a)} vs reader {t}{tuple(b)}"
    if len(got) != len(want): return f"L-Py has {len(got)} modules, reader {len(want)}"
    return None


def main():
    try:
        import openalea.lpy  # noqa: F401
    except ImportError:
        print("lpy-run: openalea.lpy is not installed; skipped. See the top of core/check/lpy_run.py to install it.")
        return 2
    print(f"lpy-run: openalea.lpy {lpy_version()}")
    bad = 0
    g = json.load(open(HERE / "conformance.json", encoding="utf-8"))
    src = subprocess.run(["node", str(HERE / "lpy_emit.mjs")], capture_output=True, text=True, check=True).stdout
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "conformance.lpy"
        path.write_text(src, encoding="utf-8")
        for n in N:
            got, want = lpy_show(lpy_modules(path, n)), g["expected"][str(n)]
            print(f"  conformance n={n}: " + ("ok" if got == want else f"DIFFERS: {got} != expected {want}"))
            bad += got != want
    for f in sorted(DIST.glob("*.lpy")):
        text = f.read_text(encoding="utf-8")
        n = int(re.search(r"^derivation length: (\d+)", text, re.M)[1])
        got, want = lpy_modules(f, n), lpy_derive(text, n)
        diff = first_difference(got, want)
        print(f"  {f.name} n={n}: " + (f"ok ({len(got)} modules, {sum(s == 'F' for s, _ in got)} F)" if not diff else f"DIFFERS: {diff}"))
        bad += bool(diff)
    print(f"lpy-run: {len(N)} conformance steps and {len(list(DIST.glob('*.lpy')))} plants; {bad} differences")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
