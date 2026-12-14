"""Validate the analysis Data Package with the Frictionless validator (#106).
npm run check:datapackage (root), or python3 -m check.datapackage (core/).

Needs the `frictionless` package (v5), which is not standard library; install it into a venv:
  python3 -m venv .venv-frictionless && .venv-frictionless/bin/pip install "frictionless>=5,<6"
  cd core && ../.venv-frictionless/bin/python -m check.datapackage
It is not part of npm run all (intake and checks stay standard-library Python); CI installs it in a separate step.
Without frictionless it says so and exits 2.

Two checks:
  1. dist/analysis/datapackage.json and observations.csv are a valid Data Package (and the package is not empty).
  2. A broken copy (a numeric column declared boolean) is reported invalid, so the validator is really looking at types.
"""
import json
import shutil
import sys
import tempfile
from pathlib import Path

ANALYSIS = Path(__file__).resolve().parent.parent / "dist" / "analysis"


def errors_of(report):
    out = []
    for task in report.tasks:
        for e in task.errors:
            out.append(f"{e.type}: {e.message}")
    return out


def main():
    try:
        from frictionless import validate
    except ImportError:
        print("frictionless is not installed; see the install line at the top of check/datapackage.py", file=sys.stderr)
        return 2

    pkg = ANALYSIS / "datapackage.json"
    report = validate(str(pkg))
    if not report.valid:
        print(f"FAIL {pkg}: not a valid Data Package")
        for line in errors_of(report)[:20]:
            print("  " + line)
        return 1
    if not any(t.stats.get("rows", 0) for t in report.tasks):
        print(f"FAIL {pkg}: validated, but no rows were read")
        return 1
    print("ok: dist/analysis is a valid Frictionless Data Package")

    with tempfile.TemporaryDirectory() as tmp:
        shutil.copy(ANALYSIS / "observations.csv", tmp)
        d = json.loads(pkg.read_text(encoding="utf-8"))
        field = next(f for f in d["resources"][0]["schema"]["fields"] if f["type"] == "number")
        field["type"] = "boolean"
        (Path(tmp) / "datapackage.json").write_text(json.dumps(d), encoding="utf-8")
        broken = validate(str(Path(tmp) / "datapackage.json"))
    if broken.valid:
        print(f"FAIL self-test: a package with column {field['name']} declared boolean was reported valid")
        return 1
    print(f"ok: a package with column {field['name']} declared boolean is rejected")
    return 0


if __name__ == "__main__":
    sys.exit(main())
