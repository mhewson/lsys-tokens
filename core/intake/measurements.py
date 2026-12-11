"""Measurements adapter: openly licensed GBIF images -> measured values -> measurement records,
and the canonical parameters derived from them.

Two files in sources/measurements/:
- candidates_<basis>.json: GBIF occurrence-search responses (media metadata only, no images),
  saved unchanged by fetch(). They say which images exist and under which licence.
- measurements.json: edited by people. One entry per measurement of one image.

A parameter becomes `active` only here, and only when measurements exist for it: its value is the
median of its measurements, and context.measurements lists them by reference. See docs/DECISIONS.md 0011."""
import json, statistics, urllib.parse
from .common import SOURCES, http_get, manifest, now, record, ref, write_manifest

NAME, API = "measurements", "https://api.gbif.org/v1/"
SPECIES, STATE = "Polystichum munitum", "Washington"
BASES, LICENCES, SAMPLE = ("PRESERVED_SPECIMEN", "HUMAN_OBSERVATION"), ("CC0_1_0", "CC_BY_4_0"), 10
OPEN = ("creativecommons.org/publicdomain/zero/1.0", "creativecommons.org/licenses/by/4.0")


def slug(s):
    return s.lower().replace(" ", "-")


def fetch():
    """Media metadata only. Images are downloaded by hand, with the owner's agreement, to measure them."""
    d, files = SOURCES / NAME, []
    key = json.loads(http_get(API + "species/match?" + urllib.parse.urlencode({"name": SPECIES})))["usageKey"]
    for basis in BASES:
        q = urllib.parse.urlencode([("taxonKey", key), ("mediaType", "StillImage"), ("stateProvince", STATE),
                                    ("basisOfRecord", basis), ("limit", SAMPLE)] + [("license", l) for l in LICENCES])
        f = f"candidates_{basis.lower()}.json"
        (d / f).write_text(json.dumps(json.loads(http_get(API + "occurrence/search?" + q)), indent=1,
                                      ensure_ascii=False) + "\n", encoding="utf-8")
        files.append(f)
    files.append("measurements.json")
    write_manifest(NAME, url=API, iss="GBIF (media metadata); measured by the people named in measurements.json",
                   version="GBIF occurrence index", retrieved=now(), files=files,
                   query={"species": SPECIES, "stateProvince": STATE, "mediaType": "StillImage",
                          "license": list(LICENCES), "basisOfRecord": list(BASES), "sample": SAMPLE})


def candidates():
    """GBIF occurrence key -> occurrence, from the saved candidate responses."""
    d, out = SOURCES / NAME, {}
    for f in manifest(NAME)["files"]:
        if f.startswith("candidates_"):
            out |= {str(o["key"]): o for o in json.load(open(d / f, encoding="utf-8"))["results"]}
    return out


def normalize():
    """-> measurement records, plus {parameter id: [measurement records]} for derive()."""
    m, occ = manifest(NAME), candidates()
    data = json.load(open(SOURCES / NAME / "measurements.json", encoding="utf-8"))
    out, by_param = [], {}
    for e in data["measurements"]:
        o = occ.get(str(e["occurrence"]))
        if o is None: raise SystemExit(f"measurements.json {e['id']}: occurrence {e['occurrence']} not in candidates")
        media = next((x for x in o.get("media", []) if x.get("identifier") == e["image"]), None)
        if media is None: raise SystemExit(f"measurements.json {e['id']}: image not in occurrence {e['occurrence']}'s media")
        sp, param = slug(SPECIES), f"lsystem.{slug(SPECIES)}.angle.{e['angle']}"
        r = record(f"measurement.{sp}.{e['angle']}.{e['id']}", f"{e['angle']} {e['id']}", "measurement",
            value=e["value"], vtype="number", definition=e["method"],
            sources=[{"system": "GBIF", "id": str(o["key"]), "iri": f"https://www.gbif.org/occurrence/{o['key']}"},
                     {"system": "image", "id": e["image"].rsplit("/", 1)[-1], "iri": e["image"]}],
            iss=e["measuredBy"], iat=e["measuredOn"], retrieved=m["retrieved"],
            context={"parameter": ref(param), "taxon": ref("taxon." + sp), "unit": "deg",
                     "licence": o.get("license", ""), "rightsHolder": media.get("rightsHolder") or media.get("creator") or "",
                     "basisOfRecord": o.get("basisOfRecord", ""), "points": e.get("points", {}),
                     "note": e.get("note", "")})
        out.append(r)
        by_param.setdefault(param, []).append(r)
    return out, by_param


def derive(params, by_param):
    """Replace each measured parameter's hand value with the median of its measurements."""
    for p in params:
        ms = by_param.get(p["id"])
        if not ms: continue
        hand = p["value"]
        p["value"] = round(statistics.median(r["value"] for r in ms), 1)
        p["status"] = "active"
        p["provenance"] = {"iss": "lsys-tokens measurements (median)",
                           "iat": max(r["provenance"]["iat"] for r in ms), "retrieved": ms[0]["provenance"]["retrieved"]}
        p["context"] = p["context"] | {"measurements": sorted(ref(r["id"]) for r in ms),
                                       "aggregate": "median", "n": len(ms), "handEstimate": hand}
    return params
