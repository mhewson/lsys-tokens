"""Check canonical/ against canonical/schema.json plus cross-record rules. Exit 1 on any error."""
import json, re, sys
from .common import CANON

REF = re.compile(r"\{([a-z0-9.\-_]+)\}")
GRAMMAR_SAFE = set("[]'")  # non-letter symbols that are not turns


def load():
    return [r for f in sorted(CANON.glob("*.json")) if f.stem not in ("manifest", "schema")
            for r in json.load(open(f, encoding="utf-8"))["records"]]


def run():
    rec = json.load(open(CANON / "schema.json", encoding="utf-8"))["$defs"]["record"]
    kinds, statuses = rec["properties"]["kind"]["enum"], rec["properties"]["status"]["enum"]
    records, errs = load(), []
    ids = {}
    for r in records:
        rid = r.get("id", "?")
        if rid in ids: errs.append(f"{rid}: duplicate id")
        ids[rid] = r
        errs += [f"{rid}: missing '{k}'" for k in rec["required"] if k not in r]
        if r.get("kind") not in kinds: errs.append(f"{rid}: unknown kind {r.get('kind')!r}")
        if r.get("status") not in statuses: errs.append(f"{rid}: unknown status {r.get('status')!r}")
        p = r.get("provenance", {})
        if not p.get("iss") or not p.get("iat"): errs.append(f"{rid}: provenance needs iss and iat")
        if r.get("status") == "active" and p.get("iss", "").startswith("hand"):
            errs.append(f"{rid}: hand-set values cannot be active")
    for r in records:  # every {reference} in value/context must point at a record
        for target in REF.findall(json.dumps([r["value"], r["context"]])):
            if target not in ids: errs.append(f"{r['id']}: reference to missing {{{target}}}")
    for r in records:  # every turn symbol in a grammar must be bound in that species' turns
        if r["kind"] == "parameter" and r["id"].endswith((".axiom", ".rules")):
            sp = r["id"].rsplit(".", 1)[0]
            text = r["value"] if isinstance(r["value"], str) else "".join(r["value"].values())
            bound = set((ids.get(sp + ".turns") or {"value": {}})["value"])
            loose = {c for c in text if not c.isalnum() and c not in GRAMMAR_SAFE} - bound
            if loose: errs.append(f"{r['id']}: turn symbols {sorted(loose)} not bound in {sp}.turns")
    by_kind = {}
    for r in records: by_kind[r["kind"]] = by_kind.get(r["kind"], 0) + 1
    print(f"validate: {len(records)} records {by_kind}; {len(errs)} errors")
    for e in errs: print("  " + e)
    if errs: sys.exit(1)
