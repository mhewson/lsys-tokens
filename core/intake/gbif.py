"""GBIF adapter: REST API -> saved JSON responses -> taxon and occurrence records."""
import json, urllib.parse
from .common import SOURCES, http_get, manifest, now, record, ref, write_manifest
from .dwc import USED as DWC_USED

NAME, API, ISS = "gbif", "https://api.gbif.org/v1/", "GBIF"
SPECIES = ["Polystichum munitum", "Pteridium aquilinum", "Pseudotsuga menziesii"]
STATE, SAMPLE = "Washington", 5
NON_OPEN = "by-nc"  # a licence containing this (CC BY-NC) is not compatible with the CC BY 4.0 claim (decision 0042)


def open_licence(o):
    return NON_OPEN not in (o.get("license") or "").lower()


def slug(name):
    return name.replace(" ", "_")


def fetch():
    d, files = SOURCES / NAME, []
    for s in SPECIES:
        match = json.loads(http_get(API + "species/match?" + urllib.parse.urlencode({"name": s})))
        key = match["usageKey"]
        count = json.loads(http_get(API + f"occurrence/search?taxonKey={key}&stateProvince={STATE}&limit=0"))
        q = urllib.parse.urlencode({"taxonKey": key, "stateProvince": STATE,
                                    "basisOfRecord": "PRESERVED_SPECIMEN", "limit": SAMPLE})
        occ = json.loads(http_get(API + "occurrence/search?" + q))
        for kind, data in (("match", match), ("count", {"count": count["count"]}), ("occurrences", occ)):
            f = f"{kind}_{slug(s)}.json"
            (d / f).write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
            files.append(f)
    write_manifest(NAME, url=API, iss=ISS, version="GBIF Backbone Taxonomy + occurrence index",
                   retrieved=now(), files=files, query={"stateProvince": STATE, "sample": SAMPLE})


def normalize():
    m, d, out = manifest(NAME), SOURCES / NAME, []
    for s in SPECIES:
        load = lambda kind: json.load(open(d / f"{kind}_{slug(s)}.json", encoding="utf-8"))
        match, count, occ = load("match"), load("count"), load("occurrences")
        key, tid = match["usageKey"], "taxon." + s.lower().replace(" ", "-")
        out.append(record(tid, match["scientificName"], "taxon", value=str(key), vtype="gbif-taxon-key",
            sources=[{"system": "GBIF", "id": str(key), "iri": f"https://www.gbif.org/species/{key}"}],
            iss="GBIF Backbone Taxonomy", iat=m["retrieved"][:10], retrieved=m["retrieved"],
            context={"family": match.get("family"), "rank": match.get("rank"),
                     "occurrencesInWashington": count["count"]}))
        out += [occurrence(o, tid, match["canonicalName"], key, m["retrieved"]) for o in occ["results"] if open_licence(o)]
    return out


def occurrence(o, tid, name, taxon_key, retrieved):
    """One GBIF occurrence-search result -> an occurrence record. Also used by measurements.py for measured images."""
    # Values as GBIF serves them, licence and rights included (#36); a missing term is "".
    dwc = {k: o.get(k) or "" for k in DWC_USED} | {"taxonID": str(taxon_key)}
    return record(f"occurrence.gbif-{o['key']}", f"{name} {o.get('eventDate', '')[:10]}".strip(),
        "occurrence", value=dwc["occurrenceID"] or str(o["key"]), vtype="dwc-occurrence",
        sources=[{"system": "GBIF", "id": str(o["key"]), "iri": f"https://www.gbif.org/occurrence/{o['key']}"}],
        iss=o.get("institutionCode") or "GBIF", iat=(o.get("lastInterpreted") or retrieved)[:10],
        retrieved=retrieved, context={"taxon": ref(tid), "dwc": dwc})
