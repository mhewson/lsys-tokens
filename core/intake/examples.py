"""sources/parts/<part>/examples/*.json and sources/views/*.json -> `example` and `view` records (#182, docs/PART-FIRST.md 6, 7, 9a).
An example states choices only (a seed, a state, what fills a slot) and expects facts of its plant; it carries no number.
A view is a set of selectors a target applies to canonical; it holds no value. Hand-authored, always unverified."""
import json, re
from .common import SOURCES, record, ref
from .parts import refs, one

VIEW_FIELDS = ("status", "aliasOf", "definition", "sourceDefinition", "aliases", "sources", "provenance", "usedBy", "notes")
VIEW_SECTIONS = ("gap-map", "terms")
KINDS = ("instance", "slotContent")


def load():
    out = []
    for f in sorted((SOURCES / "parts").glob("*/examples/*.json")):
        out.append(json.load(open(f, encoding="utf-8")))
    return out


def load_views():
    return [json.load(open(f, encoding="utf-8")) for f in sorted((SOURCES / "views").glob("*.json"))]


def normalize():
    out = []
    for e in load():
        c = {"exampleKind": e["exampleKind"], "part": ref(e["part"]), "plant": ref(e["plant"]) if e.get("plant") else None}
        if "seed" in e: c["seed"] = e["seed"]
        if e.get("configuration"): c["configuration"] = refs(e["configuration"])
        c["slotContent"] = [{"slot": ref(s["slot"]), "content": refs(s["content"])} for s in e.get("slotContent", [])]
        c["expect"] = [{"token": ref(x["token"]), "state": ref(x["state"])} for x in e.get("expect", [])]
        if e.get("note"): c["note"] = e["note"]
        out.append(record(e["id"], e["id"].removeprefix("example."), "example", definition=e["intent"], context=c,
                          iss=e["iss"], iat=e["iat"], status="unverified"))
    for v in load_views():
        c = {k: v[k] for k in ("consumer", "persona", "format", "kinds", "sections", "fields") if k in v}
        out.append(record(v["id"], v["label"], "view", definition=v["note"], context=c, iss=v["iss"], iat=v["iat"], status="unverified"))
    return out


# --- validator rules (#182). Staged: shape, then the part's API, then slots, then the plant (stale). ---

def example_errors(records, ids):
    errs = []
    parts = {r["id"]: r for r in records if r["kind"] == "part"}
    plants = {r["id"]: r for r in records if r["kind"] == "plant"}
    for r in (x for x in records if x["kind"] == "example"):
        rid, c = r["id"], r["context"]
        pt = one(c.get("part"))
        if r["status"] != "unverified": errs.append(f"{rid}: hand-written example must be unverified")
        if c.get("exampleKind") not in KINDS: errs.append(f"{rid}: exampleKind is one of {', '.join(KINDS)}")  # example-shape
        if pt not in parts: errs.append(f"{rid}: example of {pt}, which is not a part"); continue
        if not rid.startswith("example." + pt.removeprefix("part.") + "."): errs.append(f"{rid}: an example is named example.<part>.<name>")
        if "seed" in c and (not isinstance(c["seed"], int) or isinstance(c["seed"], bool)): errs.append(f"{rid}: seed must be an integer")
        props, slots = parts[pt]["context"].get("props", {}), {s["id"]: s for s in records if s["kind"] == "slot" and one(s["context"]["part"]) == pt}
        for k, v in c.get("configuration", {}).items():  # example-config: only choices the part's API takes
            p = props.get(k)
            if not p: errs.append(f"{rid}: sets {k}, which {pt} does not take")
            elif p["type"] != "state": errs.append(f"{rid}: sets {k}, a {p['type']} prop: a value belongs to the plant, an example chooses states")
            elif one(v) not in [one(e) for e in p["enum"]]: errs.append(f"{rid}: {k}={v} is not in the prop's enum")
        for s in c.get("slotContent", []):  # example-slots: a slot of this part, filled by a part it accepts or the plant's default
            sl, ct = slots.get(one(s.get("slot"))), s.get("content")
            if not sl: errs.append(f"{rid}: slotContent names {s.get('slot')}, which is not a slot of {pt}"); continue
            if ct != "plant-default" and one(ct) not in [one(a) for a in sl["context"]["accepts"]]:
                errs.append(f"{rid}: {sl['id']} does not accept {ct}")
        if c.get("exampleKind") == "instance" and not (c.get("configuration") or "seed" in c or c.get("slotContent")):
            errs.append(f"{rid}: an instance example states at least one choice")
        pl = one(c.get("plant")) if c.get("plant") else None  # example-stale: the plant still says what the example expects
        if not pl:
            if c.get("expect"): errs.append(f"{rid}: an example with no plant cannot expect anything of one")
            continue
        P = plants.get(pl)
        if not P: errs.append(f"{rid}: plant {pl} does not exist"); continue
        if pt not in [one(x) for x in P["context"].get("parts", [])]: errs.append(f"{rid}: {pl} does not select {pt}"); continue
        fills = {f["prop"]: ids.get(one(f["token"])) for f in P["context"].get("fills", []) if one(f["part"]) == pt}
        for k, v in c.get("configuration", {}).items():
            t = fills.get(k)
            if t and t["value"] != v: errs.append(f"{rid}: stale: sets {k}={v} but {pl} fills it with {t['value']}")
        for x in c.get("expect", []):
            t = ids.get(one(x.get("token")))
            if not t or t["context"].get("taxon") != P["context"]["taxon"]: errs.append(f"{rid}: expects {x.get('token')}, which is not a token of {pl}'s taxon")
            elif t["value"] != x.get("state"): errs.append(f"{rid}: stale: expects {x['token']} = {x['state']}, now {t['value']}")
    for r in (x for x in records if x["kind"] == "view"):  # view-fields: selectors resolve, and status and provenance are never dropped (0040)
        c, rid = r["context"], r["id"]
        if r["status"] != "unverified": errs.append(f"{rid}: hand-written view must be unverified")
        for k, allowed in (("fields", VIEW_FIELDS), ("sections", VIEW_SECTIONS)):
            for f in c.get(k, []):
                if f not in allowed: errs.append(f"{rid}: unknown {k[:-1]} {f!r}")
        for f in ("status", "provenance"):
            if f not in c.get("fields", []): errs.append(f"{rid}: a view may not drop {f} (decision 0040)")
        for k in c.get("kinds", []):
            if not any(x["kind"] == k for x in records): errs.append(f"{rid}: selects kind {k}, which has no records")
    return errs
