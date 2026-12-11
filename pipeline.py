"""lsys-tokens v0.2 — intake -> canonical -> exports.

Intake:  Plant Ontology (OBO), Darwin Core term list (CSV), GBIF API (JSON)
Canonical: out/canonical.json  (one record shape for everything)
Exports: out/tokens.dtcg.json (DTCG design tokens), out/occurrences.dwc.csv (Darwin Core),
         out/viewer.html (L-system viewer that reads the DTCG tokens)
"""
import csv, json, datetime, pathlib, subprocess, urllib.parse

ROOT = pathlib.Path(__file__).parent
RAW, OUT = ROOT / "raw", ROOT / "out"
OUT.mkdir(exist_ok=True)
NOW = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

def record(rid, label, kind, value=None, vtype=None, definition="", sources=(), iss="", iat="",
           status="active", context=None):
    """The one canonical shape. Provenance fields borrowed from JWT (iss/iat);
    context borrowed from OpenFeature's evaluation context."""
    return {"id": rid, "label": label, "kind": kind, "value": value, "type": vtype,
            "definition": definition, "sources": list(sources),
            "provenance": {"iss": iss, "iat": iat, "retrieved": NOW},
            "status": status, "context": context or {}}

# ---------- intake: Plant Ontology ----------
def read_obo(path):
    terms, cur, version = {}, None, ""
    for line in open(path, encoding="utf-8"):
        line = line.rstrip("\n")
        if line.startswith("data-version:"): version = line.split(":", 1)[1].strip()
        if line == "[Term]": cur = {}
        elif line.startswith("[") : cur = None
        elif cur is not None and ": " in line:
            k, v = line.split(": ", 1)
            if k == "id": terms[v] = cur; cur["id"] = v
            elif k == "name": cur["name"] = v
            elif k == "def": cur["def"] = v.split('"')[1] if '"' in v else v
            elif k == "is_obsolete": cur["obsolete"] = v == "true"
            elif k == "synonym" and '"' in v:  # e.g. "leaf rhachis (exact)" EXACT [...]
                txt, rest = v.split('"')[1], v.split('"')[2].split()
                cur.setdefault("synonyms", []).append(
                    {"text": txt.rsplit(" (", 1)[0], "scope": rest[0] if rest else ""})
    return terms, version

PO_WANTED = {  # L-system symbol -> OUR name for the structure (may differ from the PO name)
    "F": "stem internode", "N": "stem node", "A": "shoot axis", "[": "branch",
    "L": "leaf", "P": "leaflet", "C": "compound leaf", "R": "rachis", "S": "strobilus"}

# ---------- alias layer: our name -> source term ----------
# Used only when our name is neither a PO term name nor a PO EXACT synonym.
# Hand mappings are judgement calls, so they stay status=unverified.
HAND_ALIASES = {
    "rachis": {"target": "leaf rachis", "match": "skos:closeMatch",
               "note": "In lsys-tokens 'rachis' always means the axis of a frond or other compound "
                       "leaf. PO has no bare 'rachis'; it splits leaf rachis (PO:0020055) from "
                       "inflorescence rachis (a synonym on other terms), so our name is broader than "
                       "the PO term and only matches it in our context."}}

po, po_version = read_obo(RAW / "po.obo")
live = [t for t in po.values() if not t.get("obsolete")]
by_name = {t.get("name"): t for t in live}
by_exact_syn = {s["text"]: t for t in live for s in t.get("synonyms", []) if s["scope"] == "EXACT"}

def po_source(t):
    return {"system": "PO", "id": t["id"], "iri": "http://purl.obolibrary.org/obo/" + t["id"].replace(":", "_")}

def resolve(name):
    """our name -> (PO term, alias info or None). Order: PO name, PO exact synonym, hand alias."""
    if name in by_name: return by_name[name], None
    if name in by_exact_syn:
        return by_exact_syn[name], {"match": "skos:exactMatch", "via": "PO EXACT synonym",
                                    "iss": "Planteome/plant-ontology", "status": "active",
                                    "note": f"'{name}' is an EXACT synonym in PO"}
    h = HAND_ALIASES.get(name)
    if h and h["target"] in by_name:
        return by_name[h["target"]], {"match": h["match"], "via": "hand mapping",
                                      "iss": "hand-mapping (v0.2)", "status": "unverified", "note": h["note"]}
    return None, None

canon, missing, aliases = [], [], []
for sym, name in PO_WANTED.items():
    t, alias = resolve(name)
    if not t: missing.append(name); continue
    sid = f"structure.{t['name'].replace(' ', '-')}"
    canon.append(record(sid, t["name"], "structure",
        value=t["id"], vtype="ontology-term", definition=t.get("def", ""), sources=[po_source(t)],
        iss="Planteome/plant-ontology", iat=po_version,
        context={"lsystemSymbol": sym} | ({"aliases": [name]} if alias else {})))
    if alias:
        aliases.append(name)
        canon.append(record(f"alias.{name.replace(' ', '-')}", name, "alias",
            value="{" + sid + "}", vtype="alias", definition=alias["note"], sources=[po_source(t)],
            iss=alias["iss"], iat=NOW[:10] if alias["via"] == "hand mapping" else po_version,
            status=alias["status"],
            context={"target": sid, "targetLabel": t["name"], "match": alias["match"], "via": alias["via"]}))

# ---------- intake: Darwin Core terms (only the ones our records use) ----------
DWC_USED = ["occurrenceID", "basisOfRecord", "scientificName", "taxonID", "taxonRank", "kingdom",
            "family", "genus", "countryCode", "stateProvince", "decimalLatitude",
            "decimalLongitude", "eventDate", "institutionCode"]
dwc = {r["term_localName"]: r for r in csv.DictReader(open(RAW / "dwc_terms.csv", encoding="utf-8"))
       if r["status"] == "recommended"}
for name in DWC_USED:
    r = dwc[name]
    canon.append(record(f"field.dwc.{name}", r["label"], "field", value=r["term_iri"], vtype="iri",
        definition=r["definition"], sources=[{"system": "DwC", "id": name, "iri": r["term_iri"]}],
        iss="tdwg/dwc", iat=r["issued"]))

# ---------- intake: GBIF (taxa + a small occurrence sample) ----------
def gbif(path):
    out = subprocess.run(["curl", "-s", "--max-time", "30", "https://api.gbif.org/v1/" + path],
                         capture_output=True, text=True).stdout
    return json.loads(out)

SPECIES = ["Polystichum munitum", "Pteridium aquilinum", "Pseudotsuga menziesii"]
occ_rows = []
for s in SPECIES:
    m = json.load(open(RAW / f"gbif_{s.replace(' ', '_')}.json"))
    key = m["usageKey"]
    wa = gbif(f"occurrence/search?taxonKey={key}&stateProvince=Washington&limit=0")["count"]
    canon.append(record(f"taxon.{s.split()[0].lower()}-{s.split()[1]}", m["scientificName"], "taxon",
        value=str(key), vtype="gbif-taxon-key",
        sources=[{"system": "GBIF", "id": str(key), "iri": f"https://www.gbif.org/species/{key}"}],
        iss="GBIF Backbone Taxonomy", iat=NOW[:10],
        context={"family": m.get("family"), "rank": m.get("rank"), "occurrencesInWashington": wa}))
    q = urllib.parse.urlencode({"taxonKey": key, "stateProvince": "Washington",
                                "basisOfRecord": "PRESERVED_SPECIMEN", "limit": 5})
    for o in gbif("occurrence/search?" + q)["results"]:
        occ_rows.append({k: o.get(k, "") for k in DWC_USED} | {"taxonID": str(key)})

# ---------- hand-set L-system parameters (honestly labelled) ----------
# Semantic angle tokens: each turn symbol pair is bound to ONE per-structure angle token,
# the way a design system binds a component property to a semantic token, not a raw value.
ANGLE_DEFS = {
    "frond-spread": ("Angle between neighbouring fronds as they fan out from the rhizome", "structure.leaf"),
    "pinna-divergence": ("Angle between a pinna and the rachis it grows from", "structure.leaf-rachis"),
    "pinnule-divergence": ("Angle between a pinnule and the pinna axis it grows from", "structure.leaflet"),
    "branch-divergence": ("Angle between a lateral branch and the main stem", "structure.branch"),
    "needle-divergence": ("Angle between a needle and the branch it grows from", "structure.leaf")}
LSYS = {  # NOT measured data: author estimates, status=unverified until checked against specimens.
          # v0.2 split the single v0.1 `angle` per structure; values are unchanged from v0.1.
    "polystichum-munitum": {"axiom": "[<<<<A][<<A][A][>>A][>>>>A]", "rules": {"A": "F[+P]F[-P]'A", "P": "FFL"},
                            "angles": {"frond-spread": 14, "pinna-divergence": 14},
                            "turns": {"<": "frond-spread", "+": "pinna-divergence"},
                            "iterations": 14, "shrink": 0.93,
                            "note": "Sword fern: clump of once-pinnate fronds"},
    "pteridium-aquilinum": {"axiom": "A", "rules": {"A": "F[+B]F[-B]'A", "B": "F[<P][>P]'B", "P": "FL"},
                            "angles": {"pinna-divergence": 55, "pinnule-divergence": 55},
                            "turns": {"+": "pinna-divergence", "<": "pinnule-divergence"},
                            "iterations": 9, "shrink": 0.85,
                            "note": "Bracken: single tall, repeatedly divided frond"},
    "pseudotsuga-menziesii": {"axiom": "FFFA", "rules": {"A": "F[+B][-B]'A", "B": "F[<L][>L]'B"},
                              "angles": {"branch-divergence": 72, "needle-divergence": 72},
                              "turns": {"+": "branch-divergence", "<": "needle-divergence"},
                              "iterations": 16, "shrink": 0.9,
                              "note": "Douglas fir: central leader, near-horizontal whorled branches"}}
PAIR = {"+": "-", "<": ">"}  # left-turn symbol -> right-turn symbol
hand = dict(iss="hand-estimate (v0.1)", status="unverified")
for sp, p in LSYS.items():
    for k in ("axiom", "rules", "iterations", "shrink"):
        canon.append(record(f"lsystem.{sp}.{k}", k, "parameter", value=p[k],
            vtype="number" if k in ("iterations", "shrink") else "grammar",
            definition=p["note"], iat=NOW[:10], context={"taxon": sp}, **hand))
    for name, deg in p["angles"].items():
        desc, structure = ANGLE_DEFS[name]
        canon.append(record(f"lsystem.{sp}.angle.{name}", f"angle.{name}", "parameter", value=deg,
            vtype="number", definition=desc, iat=NOW[:10],
            context={"taxon": sp, "unit": "deg", "structure": "{" + structure + "}",
                     "splitFrom": f"lsystem.{sp}.angle (v0.1)"}, **hand))
    turns = {}
    for left, name in p["turns"].items():
        ref = "{" + f"lsystem.{sp}.angle.{name}" + "}"
        turns[left], turns[PAIR[left]] = {"angle": ref, "sign": 1}, {"angle": ref, "sign": -1}
    canon.append(record(f"lsystem.{sp}.turns", "turns", "parameter", value=turns, vtype="grammar",
        definition="Turn symbol -> angle token it rotates by (sign +1 left, -1 right)",
        iat=NOW[:10], context={"taxon": sp}, iss="hand-estimate (v0.2)", status="unverified"))

# every turn symbol in every grammar must be bound to an angle token
for sp, p in LSYS.items():
    text = p["axiom"] + "".join(p["rules"].values())
    bound = set(p["turns"]) | {PAIR[s] for s in p["turns"]}
    unbound = {c for c in text if c in "+-<>"} - bound
    assert not unbound, f"{sp}: unbound turn symbols {unbound}"

json.dump({"schemaVersion": "0.2", "generated": NOW, "missingSourceTerms": missing,
           "aliasedTerms": aliases, "records": canon}, open(OUT / "canonical.json", "w"), indent=1)

# ---------- export: DTCG ----------
def put(tree, path, leaf):
    for p in path[:-1]: tree = tree.setdefault(p, {})
    tree[path[-1]] = leaf
DTCG_TYPE = {"number": "number"}  # everything else is a non-standard type, declared in $extensions
dtcg = {"$description": "lsys-tokens v0.2, generated from canonical.json"}
for r in canon:
    leaf = {"$value": r["value"], "$description": r["definition"][:300]}
    if r["type"] in DTCG_TYPE: leaf["$type"] = DTCG_TYPE[r["type"]]
    leaf["$extensions"] = {"org.lsys": {"type": r["type"], "sources": r["sources"],
                           "provenance": r["provenance"], "status": r["status"], "context": r["context"]}}
    put(dtcg, r["id"].split("."), leaf)
json.dump(dtcg, open(OUT / "tokens.dtcg.json", "w"), indent=1)

# ---------- export: Darwin Core (round-trip check) ----------
with open(OUT / "occurrences.dwc.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=DWC_USED); w.writeheader(); w.writerows(occ_rows)
back = list(csv.DictReader(open(OUT / "occurrences.dwc.csv")))
ok = all(str(a[k]) == b[k] for a, b in zip(occ_rows, back) for k in DWC_USED)

# ---------- export: viewer ----------
html = (ROOT / "viewer_template.html").read_text().replace("/*TOKENS*/null", json.dumps(dtcg))
(OUT / "viewer.html").write_text(html)

print(f"records: {len(canon)}  missing PO terms: {missing}  aliased: {aliases}")
print(f"occurrence rows: {len(occ_rows)}  DwC round-trip identical: {ok}")
print({r['label']: r['context'].get('occurrencesInWashington') for r in canon if r['kind'] == 'taxon'})
