"""Conformance suite for the validator (#65). python3 -m check.conformance (from core/)

Each fixture in check/fixtures/<rule>/{pass,fail}/*.json is a small patch to the committed canonical
records. The patch is applied in memory and intake.validate.check runs on the result:
  pass/ fixtures must give no errors; fail/ fixtures must give an error containing "error".
Every rule folder needs at least one of each. Exit 1 on any surprise, so breaking a rule turns CI red.

Patch ops (applied in order; a path is dot-separated keys, or list indexes as numbers):
  {"op": "set",   "id": ID, "path": "context.note", "value": ...}
  {"op": "unset", "id": ID, "path": "context.drawnAs"}           removes a key or list item
  {"op": "copy",  "id": ID, "as": NEW_ID, "set": {path: value}}   adds a copy of a record under a new id
"""
import copy, json, sys
from pathlib import Path
from intake.validate import check, load

FIXTURES = Path(__file__).parent / "fixtures"


def walk(rec, path):
    *head, last = [int(k) if k.isdigit() else k for k in path.split(".")]
    for k in head: rec = rec[k]
    return rec, last


def apply(records, patch):
    out = copy.deepcopy(records)
    by_id = {r["id"]: r for r in out}
    for op in patch:
        r = by_id.get(op["id"])
        if r is None: raise KeyError(f"patch names missing record {op['id']!r}")
        if op["op"] == "set":
            parent, k = walk(r, op["path"]); parent[k] = op["value"]
        elif op["op"] == "unset":
            parent, k = walk(r, op["path"]); del parent[k]
        elif op["op"] == "copy":
            new = copy.deepcopy(r); new["id"] = op["as"]
            for p, v in op.get("set", {}).items():
                parent, k = walk(new, p); parent[k] = v
            out.append(new)
        else: raise ValueError(f"unknown op {op['op']!r}")
    return out


def main():
    records, problems, counts = load(), [], {"pass": 0, "fail": 0}
    base = check(records)
    if base: problems.append(f"committed canonical is not clean ({len(base)} errors): {base[0]}")
    rules = sorted(d for d in FIXTURES.iterdir() if d.is_dir())
    for rule in rules:
        for want in ("pass", "fail"):
            files = sorted((rule / want).glob("*.json"))
            if not files: problems.append(f"{rule.name}: no {want} fixture")
            for f in files:
                name = f"{rule.name}/{want}/{f.stem}"
                fx = json.load(open(f, encoding="utf-8"))
                try: errs = check(apply(records, fx["patch"]))
                except Exception as e: problems.append(f"{name}: crashed: {type(e).__name__}: {e}"); continue
                counts[want] += 1
                if want == "pass" and errs: problems.append(f"{name}: should pass, got: {errs[0]}")
                if want == "fail" and not any(fx["error"] in e for e in errs):
                    problems.append(f"{name}: should fail with '{fx['error']}', got: {errs[:2] or 'no errors'}")
    print(f"conformance: {len(rules)} rules, {counts['pass']} pass + {counts['fail']} fail fixtures; {len(problems)} problems")
    for p in problems: print("  " + p)
    if problems: sys.exit(1)


if __name__ == "__main__":
    main()
