"""Hand-authored source: values we set ourselves. Always status=unverified."""
import json
from .common import SOURCES, record, ref
from . import models, parts as partsrc

NAME = "hand"
OBO = "http://purl.obolibrary.org/obo/"


def load():
    d = SOURCES / NAME
    return {f.stem: json.load(open(f, encoding="utf-8")) for f in sorted(d.glob("*.json")) if f.stem != "source"}


def term_sources(terms):
    """Ontology terms -> canonical sources; each keeps its own SKOS match."""
    return [{"system": t["id"].split(":")[0], "id": t["id"], "iri": OBO + t["id"].replace(":", "_"),
             "label": t["label"], "match": t["match"]} for t in terms]


def unit_term(u):
    """A `units` entry (NERC P06 id, label; match defaults to exact) -> the quality's or environment record's `unitTerm`."""
    return {"system": "NERC-P06", "id": u["id"], "iri": f"http://vocab.nerc.ac.uk/collection/P06/current/{u['id']}/", "label": u["label"], "match": u.get("match", "skos:exactMatch")}


def semantic(Q):
    """qualities.json -> quality records and state records (the shared values)."""
    meta = dict(iss=Q["iss"], iat=Q["authored"], status="unverified")
    out = []
    for qid, q in Q["qualities"].items():
        terms = q["terms"]
        out.append(record(f"quality.{qid}", q["label"], "quality", value=terms[0]["id"] if terms else None,
            vtype="ontology-term" if terms else None, definition=q["definition"], sources=term_sources(terms),
            context={"unit": q["unit"], "scale": q["scale"]} | ({"unitTerm": unit_term(Q["units"][q["unit"]])} if q["unit"] in Q.get("units", {}) else {}) | ({"note": q["note"]} if q.get("note") else {}), **meta))
    for qid, scale in Q["states"].items():
        if qid == "about": continue
        if qid not in Q["qualities"]: raise SystemExit(f"hand: states for unknown quality {qid}")
        for sid, s in scale["states"].items():
            ctx = {"quality": ref(f"quality.{qid}"), "scale": scale["scale"]}
            if s.get("minimum"): ctx["minimum"] = True
            if scale.get("note"): ctx["note"] = scale["note"]
            if s.get("cite"): ctx["citation"] = s["cite"]  # literature, not a SKOS match
            out.append(record(f"state.{qid}.{sid}", s["label"], "state", value=s["value"],
                vtype="number" if isinstance(s["value"], (int, float)) and not isinstance(s["value"], bool) else "boolean",
                definition=s["definition"], sources=term_sources(s["terms"]), context=ctx, **meta))
    return out


def angle_definitions(claims):
    """An angle a part prop takes is defined once, by that prop's `meaning` (#186); a plant states a definition only for an
    angle no part prop fills."""
    api = {n: f.get("api", {}).get("props", {}) for n, f in partsrc.load().items()}
    out = {}
    for f in claims.get("fills", []):
        _, part, prop = f["prop"].split(".")
        if f["token"].startswith("angle.") and prop in api.get(part, {}):
            out[f["token"].removeprefix("angle.")] = api[part][prop]["meaning"]
    for name, a in claims["angles"].items():
        if "definition" in a and name in out: raise SystemExit(f"hand: angle {name!r} is defined by its part prop and by the plant: state it once")
        if "definition" not in a and name not in out: raise SystemExit(f"hand: angle {name!r} has no definition: no part prop fills it and the plant states none")
    return out


def normalize(hand, plants, binding):
    """lsystem.json (values) + sources/plants (claims) + sources/bindings (turns) -> parameter records, ids unchanged
    except where a plant renames an angle (0064)."""
    L, Q, out = hand["lsystem"], hand["qualities"], []
    meta = dict(iss=L["iss"], iat=L["authored"], status="unverified")
    quality_of = {pid: ref(f"quality.{qid}") for qid, q in Q["qualities"].items() for pid in q.get("usedBy", [])}
    for sp, p in L["species"].items():
        tx = {"taxon": ref("taxon." + sp)}
        q = lambda rid: {"quality": quality_of[rid]} if rid in quality_of else {}
        for k in ("axiom", "rules", "iterations", "shrink", "widthRatio"):
            rid = f"lsystem.{sp}.{k}"
            grammar = k in ("axiom", "rules")
            note = {"note": p["grammarNote"]} if grammar and "grammarNote" in p else {}
            m = meta | ({"iat": p["grammarAuthored"]} if grammar and "grammarAuthored" in p else {})
            out.append(record(rid, k, "parameter", value=p[k],
                vtype="grammar" if grammar else "number",
                definition=p["note"], context=tx | q(rid) | note, **m))
        claims = plants[sp]
        said = angle_definitions(claims)
        for name, deg in p["angles"].items():
            if name not in claims["angles"]: raise SystemExit(f"hand: plants/{sp}/plant.json defines no angle {name!r}")
            a = claims["angles"][name]
            rid = f"lsystem.{sp}.angle.{name}"
            out.append(record(rid, f"angle.{name}", "parameter", value=deg,
                vtype="number", definition=a.get("definition") or said[name],
                context=tx | q(rid) | {"unit": "deg", "structure": ref(a["structure"])} | ({"aliases": a["aliases"]} if a.get("aliases") else {}), **meta))
        for name, (prob, why) in p.get("probabilities", {}).items():
            rid = f"lsystem.{sp}.probability.{name}"
            out.append(record(rid, f"probability.{name}", "parameter", value=prob, vtype="number",
                definition=why, context=tx | q(rid) | {"unit": "probability"}, **meta))
        turns = {}
        for left, name in binding["plants"][sp]["turns"].items():
            a = ref(f"lsystem.{sp}.angle.{name}")
            turns[left], turns[binding["turnPairs"][left]] = {"angle": a, "sign": 1}, {"angle": a, "sign": -1}
        out.append(record(f"lsystem.{sp}.turns", "turns", "parameter", value=turns, vtype="grammar",
            definition="Turn symbol -> angle token it rotates by (sign +1 left, -1 right)", context=tx, **meta))
        for name, d in claims.get("descriptors", {}).items():
            qid = d["state"].split(".")[0]
            ctx = tx | {"quality": ref(f"quality.{qid}")}
            ctx |= {k: d[k] for k in ("rule", "rules", "lateral", "note") if k in d}
            if "structure" in d: ctx["structure"] = ref(d["structure"])
            if "drawnAs" in d: ctx["drawnAs"] = ref("state." + d["drawnAs"])
            if "divergence" in d: ctx["divergence"] = ref("state.divergence-angle." + d["divergence"])
            out.append(record(f"lsystem.{sp}.descriptor.{name}", f"descriptor.{name}", "parameter",
                value=ref("state." + d["state"]), vtype="state",
                definition=f"{Q['qualities'][qid]['label']} claimed for this plant, as a named state",
                context=ctx, iss=L["iss"], iat="2026-12-11", status="unverified"))
    missing = set(quality_of) - {r["id"] for r in out}
    if missing: raise SystemExit(f"hand: qualities.json usedBy names unknown parameters {sorted(missing)}")
    return out + semantic(Q) + predictions(hand["models"])


def predictions(M):
    """models.json -> prediction records: a published model's output for cited inputs, beside the parameter it
    concerns. Always unverified; never read by a parameter (docs/DECISIONS.md 0036)."""
    out = []
    for pid, p in M["predictions"].items():
        m = M["models"][p["model"]]
        vals = {k: v["value"] for k, v in p["inputs"].items()}
        out.append(record(f"prediction.{pid}", f"predicted {m['output']['quantity']}, {pid.split('.')[0].replace('-', ' ')}",
            "prediction", value=models.predict(p["model"], vals), vtype="number",
            definition=f"What {m['label']} gives for the inputs below. A published model's output, not a measurement and not an L-system value.",
            sources=[{"system": "literature", "id": p["model"], "iri": m["iri"], "label": m["citation"]}],
            context={"model": {"id": p["model"], "citation": m["citation"], "equation": m["equation"], "fit": m["fit"],
                               "scope": m["scope"]},
                     "inputs": p["inputs"], "unit": m["output"]["unit"], "parameter": ref(p["parameter"]), "note": p["note"]},
            iss=M["iss"], iat=M["authored"], status="unverified"))
    return out
