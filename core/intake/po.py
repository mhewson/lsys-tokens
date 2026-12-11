"""Plant Ontology adapter: OBO file -> structure and alias records."""
from .common import SOURCES, http_get, manifest, now, record, ref, write_manifest

NAME, URL = "po", "http://purl.obolibrary.org/obo/po.obo"
ISS = "Planteome/plant-ontology"


def iri(tid):
    return "http://purl.obolibrary.org/obo/" + tid.replace(":", "_")


def read(path):
    terms, cur, version = {}, None, ""
    for line in open(path, encoding="utf-8"):
        line = line.rstrip("\n")
        if line.startswith("data-version:"): version = line.split(":", 1)[1].strip()
        if line == "[Term]": cur = {}
        elif line.startswith("["): cur = None
        elif cur is not None and ": " in line:
            k, v = line.split(": ", 1)
            if k == "id": terms[v] = cur; cur["id"] = v
            elif k == "name": cur["name"] = v
            elif k == "def": cur["def"] = v.split('"')[1] if '"' in v else v
            elif k == "is_obsolete": cur["obsolete"] = v == "true"
            elif k == "synonym" and '"' in v:  # "leaf rhachis (exact)" EXACT [...]
                txt, rest = v.split('"')[1], v.split('"')[2].split()
                cur.setdefault("synonyms", []).append(
                    {"text": txt.rsplit(" (", 1)[0], "scope": rest[0] if rest else ""})
    return terms, version


def fetch():
    dest = SOURCES / NAME / "po.obo"
    http_get(URL, dest)
    _, version = read(dest)
    write_manifest(NAME, url=URL, iss=ISS, version=version, retrieved=now(), files=["po.obo"])


def normalize(hand):
    """Our structure names (hand/structures.json) -> PO terms, via the alias layer:
    PO term name, then PO EXACT synonym (active), then hand mapping (unverified)."""
    m = manifest(NAME)
    po, version = read(SOURCES / NAME / m["files"][0])
    live = [t for t in po.values() if not t.get("obsolete")]
    by_name = {t.get("name"): t for t in live}
    by_syn = {s["text"]: t for t in live for s in t.get("synonyms", []) if s["scope"] == "EXACT"}
    hand_aliases = hand["aliases"]
    src = lambda t: {"system": "PO", "id": t["id"], "iri": iri(t["id"])}

    out, missing = [], []
    for sym, name in hand["structures"]["symbols"].items():
        alias = None
        if name in by_name:
            t = by_name[name]
        elif name in by_syn:
            t = by_syn[name]
            alias = dict(match="skos:exactMatch", via="PO EXACT synonym", iss=ISS, iat=version,
                         retrieved=m["retrieved"], status="active", note=f"'{name}' is an EXACT synonym in PO")
        elif name in hand_aliases["aliases"] and hand_aliases["aliases"][name]["target"] in by_name:
            h = hand_aliases["aliases"][name]
            t = by_name[h["target"]]
            alias = dict(match=h["match"], via="hand mapping", iss=h["iss"], iat=h["authored"],
                         retrieved=None, status="unverified", note=h["note"])
        else:
            missing.append(name); continue
        sid = "structure." + t["name"].replace(" ", "-")
        out.append(record(sid, t["name"], "structure", value=t["id"], vtype="ontology-term",
            definition=t.get("def", ""), sources=[src(t)], iss=ISS, iat=version, retrieved=m["retrieved"],
            context={"lsystemSymbol": sym} | ({"aliases": [name]} if alias else {})))
        if alias:
            out.append(record("alias." + name.replace(" ", "-"), name, "alias", value=ref(sid), vtype="alias",
                definition=alias["note"], sources=[src(t)], iss=alias["iss"], iat=alias["iat"],
                retrieved=alias["retrieved"], status=alias["status"],
                context={"target": sid, "targetLabel": t["name"], "match": alias["match"], "via": alias["via"]}))
    # Hand aliases for names that have no L-system symbol of their own (frond, pinna, needle…):
    # names we use in angle definitions and docs. They must point at a structure we already have.
    done = {r["label"] for r in out if r["kind"] == "alias"}
    by_label = {r["label"]: r for r in out if r["kind"] == "structure"}
    for name, h in sorted(hand_aliases["aliases"].items()):
        if name in done: continue
        s = by_label.get(h["target"])
        if s is None:
            missing.append(f"{name} -> {h['target']} (target is not a structure)"); continue
        s["context"].setdefault("aliases", []).append(name)
        out.append(record("alias." + name.replace(" ", "-"), name, "alias", value=ref(s["id"]), vtype="alias",
            definition=h["note"], sources=s["sources"], iss=h["iss"], iat=h["authored"], retrieved=None,
            status="unverified", context={"target": s["id"], "targetLabel": s["label"], "match": h["match"], "via": "hand mapping"}))
    if missing:
        raise SystemExit(f"po: no PO term or alias for {missing}; add one to sources/hand/aliases.json")
    return out
