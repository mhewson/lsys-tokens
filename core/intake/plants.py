"""sources/plants/<taxon>/plant.json and sources/bindings/<target>.json -> `plant` and `binding` records (#181, docs/PART-FIRST.md 4 and 8).
A plant is a layer over parts: it says which parts a taxon uses and which token fills each part prop. It holds no number
(values stay in sources/hand/lsystem.json as parameter records). A binding holds what exists only for one target (L-system
turn symbols and the module that draws a part). Hand-authored, always unverified. hand.py also reads both: angle definitions,
descriptors and turns used to sit in lsystem.json."""
import json, re
from .common import SOURCES, record, ref

REF = re.compile(r"\{([A-Za-z0-9.\-_]+)\}")  # camelCase tokens such as widthRatio (#190)


def load():
    d = SOURCES / "plants"
    return {p.name: json.load(open(p / "plant.json", encoding="utf-8")) for p in sorted(x for x in d.iterdir() if x.is_dir())}


def load_binding(name="lsystem"):
    return json.load(open(SOURCES / "bindings" / f"{name}.json", encoding="utf-8"))


def normalize(plants, binding):
    out = []
    for sp, p in plants.items():
        if p["id"] != f"plant.{sp}": raise SystemExit(f"plants: {sp}/plant.json id must be plant.{sp}")
        tok = lambda t: ref(f"lsystem.{sp}.{t}")
        claims = [tok(f"angle.{a}") for a in sorted(p["angles"])] + [tok(f"descriptor.{d}") for d in sorted(p["descriptors"])]
        ctx = {"taxon": ref("taxon." + sp), "root": ref(p["root"]) if p["root"] else None,
               "parts": [ref(x) for x in p["parts"]],
               "fills": [{"part": ref(".".join(f["prop"].split(".")[:2])), "prop": f["prop"].split(".")[2], "token": tok(f["token"])} for f in p["fills"]],
               "claims": claims}
        out.append(record(p["id"], p["label"], "plant", definition=p["note"], context=ctx,
                          iss=p["iss"], iat=p["authored"], status="unverified"))
    ctx = {"target": binding["binding"], "turnPairs": binding["turnPairs"], "plants": []}
    for sp, b in binding["plants"].items():
        ctx["plants"].append({"plant": ref(f"plant.{sp}"), "turns": ref(f"lsystem.{sp}.turns"),
                              "symbols": [{"part": ref(k), "symbol": v} for k, v in sorted(b.get("symbols", {}).items())]})
    out.append(record(f"binding.{binding['binding']}", f"{binding['binding']} binding", "binding", definition=binding["about"],
                      context=ctx, iss=binding["iss"], iat=binding["authored"], status="unverified"))
    return out


# --- validator rules for plants and bindings (#181). Staged: shape, then parts, then fills, then bindings. ---

def one(v):
    m = REF.findall(v) if isinstance(v, str) else []
    return m[0] if len(m) == 1 else None


def plant_errors(records, ids):
    errs = []
    parts = {r["id"]: r for r in records if r["kind"] == "part"}
    slots = [r for r in records if r["kind"] == "slot"]
    for r in records:
        if r["kind"] not in ("plant", "binding"): continue
        if r["status"] != "unverified": errs.append(f"{r['id']}: hand-set plant or binding must be unverified")
    for r in (x for x in records if x["kind"] == "plant"):
        rid, c = r["id"], r["context"]
        tx = ids.get(one(c.get("taxon")))
        if not tx or tx["kind"] != "taxon" or rid != "plant." + one(c["taxon"]).removeprefix("taxon."):
            errs.append(f"{rid}: a plant is plant.<name> and its taxon is the taxon.<name> record"); continue  # plant-shape
        sel = [one(x) for x in c.get("parts", [])]
        root = one(c.get("root")) if c.get("root") else None
        if sel and root not in sel: errs.append(f"{rid}: root must be one of the plant's parts")
        if not sel and (root or c.get("fills")): errs.append(f"{rid}: a plant with no parts has no root and fills nothing")
        for t in sel:
            if t not in parts: errs.append(f"{rid}: selects {t}, which is not a part")
        sel = [t for t in sel if t in parts]
        # plant-parts: everything selected is reachable from the root; every required sub-part of a selected part is selected
        seen, todo = set(), [root] if root in parts else []
        while todo:
            t = todo.pop()
            if t in seen: continue
            seen.add(t)
            inc = parts[t]["context"].get("includes", {})
            todo += [one(x) for k in ("required", "optional") for x in inc.get(k, []) if one(x) in parts]
            todo += [one(a) for s in slots if one(s["context"].get("part")) == t for a in s["context"].get("accepts", []) if one(a) in parts]
        for t in sel:
            if t not in seen: errs.append(f"{rid}: {t} is selected but not reachable from {root} through includes or slots")
            for x in parts[t]["context"].get("includes", {}).get("required", []):
                if one(x) not in sel: errs.append(f"{rid}: {t} requires {one(x)}, which the plant does not select")
        # plant-fills: a prop of a selected part takes a token of this taxon, once; a token fills one prop
        filled, used = set(), {}
        for f in c.get("fills", []):
            pt, name, t = one(f.get("part")), f.get("prop"), ids.get(one(f.get("token")))
            props = parts[pt]["context"].get("props", {}) if pt in parts else {}
            if pt not in sel or name not in props:
                errs.append(f"{rid}: fills {pt}.{name}, which is not a prop of a selected part"); continue
            if (pt, name) in filled: errs.append(f"{rid}: {pt}.{name} is filled twice")
            filled.add((pt, name))
            if not t or t["kind"] != "parameter" or t["context"].get("taxon") != c["taxon"]:
                errs.append(f"{rid}: {pt}.{name} must be filled by a parameter record of its own taxon"); continue
            if t["id"] in used: errs.append(f"{rid}: {t['id']} fills both {used[t['id']]} and {pt}.{name}: a value is stated once")
            used[t["id"]] = f"{pt}.{name}"
            pq, tq = props[name].get("quality"), t["context"].get("quality")
            if pq and tq and one(pq) != one(tq): errs.append(f"{rid}: {pt}.{name} is a {one(pq)} prop but {t['id']} is a {one(tq)}")
            pu, tu = props[name].get("unit"), t["context"].get("unit")
            if pu and tu and pu != tu: errs.append(f"{rid}: {pt}.{name} takes {pu} but {t['id']} is in {tu}")
        for t in sel:  # plant-complete: every prop is filled or has a default
            for name, p in parts[t]["context"].get("props", {}).items():
                if (t, name) not in filled and "default" not in p: errs.append(f"{rid}: {t}.{name} is neither filled nor defaulted")
    for r in records:  # aliases: an old name never collides with a live one
        for a in r["context"].get("aliases", []) if r["kind"] == "parameter" else []:
            twin = r["id"].rsplit(".", 1)[0] + "." + a
            if twin in ids: errs.append(f"{r['id']}: alias {a} is also a live record ({twin})")
    for b in (x for x in records if x["kind"] == "binding"):  # binding: turns resolve; symbols name selected parts and appear in the grammar
        for e in b["context"].get("plants", []):
            pl, tn = ids.get(one(e.get("plant"))), ids.get(one(e.get("turns")))
            if not pl or pl["kind"] != "plant" or not tn or tn["context"].get("taxon") != pl["context"]["taxon"]:
                errs.append(f"{b['id']}: each entry points at a plant and that plant's turns record"); continue
            sp = one(pl["context"]["taxon"]).removeprefix("taxon.")
            text = json.dumps([ids.get(f"lsystem.{sp}.axiom", {}).get("value"), ids.get(f"lsystem.{sp}.rules", {}).get("value")])
            for s in e.get("symbols", []):
                if one(s["part"]) not in [one(x) for x in pl["context"]["parts"]]: errs.append(f"{b['id']}: symbol {s['symbol']} is bound to {one(s['part'])}, which {pl['id']} does not select")
                if not re.fullmatch(r"[A-Z]", s["symbol"]) or s["symbol"] not in text: errs.append(f"{b['id']}: symbol {s['symbol']} does not appear in the {sp} grammar")
    return errs
