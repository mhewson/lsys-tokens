"""lsys-tokens v0.1 — intake -> canonical -> exports.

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
    return terms, version

PO_WANTED = {  # L-system symbol -> Plant Ontology term name
    "F": "stem internode", "N": "stem node", "A": "shoot axis", "[": "branch",
    "L": "leaf", "P": "leaflet", "C": "compound leaf", "R": "rachis", "S": "strobilus"}

po, po_version = read_obo(RAW / "po.obo")
by_name = {t.get("name"): t for t in po.values() if not t.get("obsolete")}
canon, missing = [], []
for sym, name in PO_WANTED.items():
    t = by_name.get(name)
    if not t: missing.append(name); continue
    canon.append(record(f"structure.{name.replace(' ', '-')}", name, "structure",
        value=t["id"], vtype="ontology-term", definition=t.get("def", ""),
        sources=[{"system": "PO", "id": t["id"],
                  "iri": "http://purl.obolibrary.org/obo/" + t["id"].replace(":", "_")}],
        iss="Planteome/plant-ontology", iat=po_version, context={"lsystemSymbol": sym}))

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
LSYS = {  # NOT measured data: author estimates, status=unverified until checked against specimens
    "polystichum-munitum": {"axiom": "[++++A][++A][A][--A][----A]", "rules": {"A": "F[+P]F[-P]'A", "P": "FFL"},
                            "angle": 14, "iterations": 14, "shrink": 0.93,
                            "note": "Sword fern: clump of once-pinnate fronds"},
    "pteridium-aquilinum": {"axiom": "A", "rules": {"A": "F[+B]F[-B]'A", "B": "F[+P][-P]'B", "P": "FL"},
                            "angle": 55, "iterations": 9, "shrink": 0.85,
                            "note": "Bracken: single tall, repeatedly divided frond"},
    "pseudotsuga-menziesii": {"axiom": "FFFA", "rules": {"A": "F[+B][-B]'A", "B": "F[+L][-L]'B"},
                              "angle": 72, "iterations": 16, "shrink": 0.9,
                              "note": "Douglas fir: central leader, near-horizontal whorled branches"}}
for sp, p in LSYS.items():
    for k in ("axiom", "rules", "angle", "iterations", "shrink"):
        canon.append(record(f"lsystem.{sp}.{k}", k, "parameter", value=p[k],
            vtype={"angle": "number", "iterations": "number", "shrink": "number"}.get(k, "grammar"),
            definition=p["note"], iss="hand-estimate (v0.1)", iat=NOW[:10],
            status="unverified", context={"taxon": sp}))

json.dump({"schemaVersion": "0.1", "generated": NOW, "missingSourceTerms": missing,
           "records": canon}, open(OUT / "canonical.json", "w"), indent=1)

# ---------- export: DTCG ----------
def put(tree, path, leaf):
    for p in path[:-1]: tree = tree.setdefault(p, {})
    tree[path[-1]] = leaf
DTCG_TYPE = {"number": "number"}  # everything else is a non-standard type, declared in $extensions
dtcg = {"$description": "lsys-tokens v0.1, generated from canonical.json"}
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

print(f"records: {len(canon)}  missing PO terms: {missing}")
print(f"occurrence rows: {len(occ_rows)}  DwC round-trip identical: {ok}")
print({r['label']: r['context'].get('occurrencesInWashington') for r in canon if r['kind'] == 'taxon'})
