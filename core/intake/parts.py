"""sources/parts/<part>/ -> `part` and `slot` records (#54 part 2a, docs/PART-FIRST.md). Hand-authored, always unverified.
A part is a view over shared records: its props point at qualities and states, never restate a number."""
import json
from .common import SOURCES, record, ref

NAME = "parts"
OBO = "http://purl.obolibrary.org/obo/"
WRAP = ("quality", "state", "structure")  # a string starting with one of these ids is a reference


def load():
    d = SOURCES / NAME
    out = {}
    for p in sorted(x for x in d.iterdir() if x.is_dir() and not x.name.startswith("_")):
        out[p.name] = {f.stem: json.load(open(f, encoding="utf-8")) for f in sorted(p.glob("*.json"))}
    return out


def refs(v):
    """Wrap the strings that name quality, state, structure or part records as {id} references."""
    if isinstance(v, str) and v.split(".")[0] in WRAP + ("part",) and "." in v and " " not in v: return ref(v)
    if isinstance(v, list): return [refs(x) for x in v]
    if isinstance(v, dict): return {k: refs(x) for k, x in v.items()}
    return v


def props(api):
    out = {}
    for name, p in sorted(api.items()):
        out[name] = {k: refs(v) if k in ("quality", "enum", "default") else v for k, v in p.items()}
    return out


def normalize(records):
    structures = {r["id"]: r for r in records if r["kind"] == "structure"}
    out = []
    for name, f in load().items():
        p = f["part"]
        if p["id"] != f"part.{name}": raise SystemExit(f"parts: {name}/part.json id must be part.{name}")
        meta = dict(iss=p["iss"], iat=p["iat"], status="unverified")
        o, ctx, sources, value = p["ontology"], {"role": p["role"], "partVersion": p["partVersion"]}, [], None
        if o.get("structure"):
            s = structures.get(o["structure"])
            if not s: raise SystemExit(f"parts: {p['id']} maps to missing {o['structure']}")
            value = s["value"]
            sources = [{"system": "PO", "id": value, "iri": OBO + value.replace(":", "_"), "label": s["label"], "match": o["match"]}]
            ctx["structure"] = ref(o["structure"])
        if o.get("alias"): ctx["alias"] = o["alias"]
        if o.get("note"): ctx["ontologyNote"] = o["note"]
        if "includes" in p:
            inc = p["includes"]
            ctx["includes"] = {k: refs(inc.get(k, [])) for k in ("required", "optional")} | {"excluded": inc.get("excluded", [])}
        if p.get("excludedNote"): ctx["excludedNote"] = p["excludedNote"]
        if "api" in f: ctx["props"] = props(f["api"]["props"])
        if "variants" in f:
            ctx["variants"] = [{"configuration": refs(v["configuration"]), "set": {k: x for k, x in v["set"].items()}} |
                               ({"note": v["note"]} if v.get("note") else {}) for v in f["variants"]["variants"]]
        out.append(record(p["id"], p["label"], "part", value=value, vtype="ontology-term" if value else None,
                          definition=p["definition"], sources=sources, context=ctx, **meta))
        for sid, s in sorted(f.get("slots", {}).get("slots", {}).items()):
            c = {"part": ref(p["id"])} | {k: v for k, v in refs(s).items()}
            out.append(record(f"{p['id']}.slot.{sid}", f"{p['label']}: {sid}", "slot",
                              definition=s.get("note") or f"A place in {p['label']} that holds {', '.join(s['accepts'])}.", context=c, **meta))
    return out


# --- validator rules for parts and slots (#54 part 2a). Staged: shape, then references, then cross-part rules. ---
import re
REF = re.compile(r"\{([a-z0-9.\-_]+)\}")
SKOS = {"skos:exactMatch", "skos:closeMatch", "skos:broadMatch", "skos:narrowMatch", "skos:relatedMatch"}
PROP_TYPES = {"number", "integer", "state", "boolean"}


def one(v):
    m = REF.findall(v) if isinstance(v, str) else []
    return m[0] if len(m) == 1 else None


def part_errors(records, ids):
    errs = []
    parts = {r["id"]: r for r in records if r["kind"] == "part"}
    for r in records:
        if r["kind"] not in ("part", "slot"): continue
        rid, c = r["id"], r["context"]
        if r["status"] != "unverified": errs.append(f"{rid}: hand-mapped part or slot must be unverified")
        if r["kind"] == "part" and not (c.get("role") and re.fullmatch(r"\d+\.\d+\.\d+", str(c.get("partVersion")))):
            errs.append(f"{rid}: part needs context.role and a partVersion like 0.1.0")  # part-shape
        if r["kind"] == "part" and not re.fullmatch(r"part\.[a-z0-9-]+", rid): errs.append(f"{rid}: a part id is part.<name>")
    for r in parts.values():  # ontology: one directly matched term, or none (decision 0063)
        c, rid = r["context"], r["id"]
        s = ids.get(one(c.get("structure")))
        if "structure" in c:
            if not s or s["kind"] != "structure" or r["value"] != s["value"]:
                errs.append(f"{rid}: ontology mapping must point at a structure record whose PO id is the part's value")
            m = [x.get("match") for x in r["sources"]]
            if len(r["sources"]) != 1 or m[0] not in SKOS: errs.append(f"{rid}: a mapped part has exactly one PO source with a SKOS match")
        elif r["value"] is not None or r["sources"]:
            errs.append(f"{rid}: a part with no structure mapping has no value and no ontology source")
        inc = c.get("includes", {})  # includes: parts, not both included and excluded
        have = [one(x) for k in ("required", "optional") for x in inc.get(k, [])]
        for t in have:
            if t not in parts: errs.append(f"{rid}: includes {t}, which is not a part")
        if set(have) & {x for x in inc.get("excluded", [])}: errs.append(f"{rid}: a sub-part cannot be both included and excluded")
        if rid in have: errs.append(f"{rid}: includes itself")
        for name, p in c.get("props", {}).items():  # props: typed by a shared quality, no value of their own
            q = ids.get(one(p.get("quality")))
            if p.get("quality") and (not q or q["kind"] != "quality"): errs.append(f"{rid}.{name}: quality must point at a quality record"); continue
            if p.get("type") not in PROP_TYPES: errs.append(f"{rid}.{name}: unknown prop type {p.get('type')!r}")
            if "value" in p: errs.append(f"{rid}.{name}: a prop takes its value from the plant, not from the part")
            if q and p.get("unit") and p["unit"] != q["context"].get("unit"): errs.append(f"{rid}.{name}: unit differs from its quality's")
            if p.get("type") == "state":
                en = [one(x) for x in p.get("enum", [])]
                for t in en:
                    if not ids.get(t) or ids[t]["kind"] != "state" or not q or one(ids[t]["context"].get("quality")) != q["id"]:
                        errs.append(f"{rid}.{name}: enum entry {t} is not a state of its quality")
                if p.get("default") and one(p["default"]) not in en: errs.append(f"{rid}.{name}: default is not in the enum")
        for i, v in enumerate(c.get("variants", [])):  # variants: keyed by props of this part, switching slots
            for k, x in v["configuration"].items():
                p = c.get("props", {}).get(k)
                if not p or one(x) not in [one(e) for e in p.get("enum", [])]: errs.append(f"{rid}: variant {i} keys on {k}={x}, not an enum value of a prop")
            for k in v["set"]:
                if k not in ids or ids[k]["kind"] != "slot": errs.append(f"{rid}: variant {i} sets {k}, which is not a slot")
    for r in records:  # slots: accept parts, a sane range, and an owner
        if r["kind"] != "slot": continue
        c, rid = r["context"], r["id"]
        if one(c.get("part")) not in parts or not rid.startswith(one(c.get("part")) + ".slot."):
            errs.append(f"{rid}: a slot belongs to a part and is named <part>.slot.<name>")
        for a in c.get("accepts", []):
            if one(a) not in parts: errs.append(f"{rid}: accepts {a}, which is not a part")
        if not c.get("accepts"): errs.append(f"{rid}: a slot accepts at least one part")
        lo, hi = c.get("min"), c.get("max")
        if not isinstance(lo, int) or lo < 0 or (hi is not None and (not isinstance(hi, int) or hi < max(lo, 1))):
            errs.append(f"{rid}: slot min must be a count and max a larger count or null")
    return errs
