"""Measurements adapter: openly licensed GBIF images -> landmarks -> computed angles -> measurement records,
and the canonical parameters derived from them (docs/MEASUREMENT.md, #22; docs/DECISIONS.md 0011, 0022).

Files in sources/measurements/:
- candidates_<basis>.json: GBIF occurrence-search responses (occurrence fields and media metadata, no images), saved by
  fetch(). A measured image's occurrence also becomes an occurrence record (#32).
- selection.json: edited by people. The seed, hosts that refuse downloads, the written exclusion criteria.
- rejections.json: edited by people. Every screening rejection, with the criterion it fails (#39).
- annotations.json: edited by people. One entry per landmark file: which image, quantity, annotator, rendition.
- landmarks/<quantity>/<image>.<annotator>.tps: raw landmarks only, in TPS. No angle is typed in anywhere.

Only landmark placement and screening are human (or model) work; select, compute and aggregate are code."""
import hashlib, json, statistics, urllib.parse
from . import angles, gbif, landmarks
from .common import SOURCES, http_get, manifest, now, record, ref, write_manifest

NAME, API = "measurements", "https://api.gbif.org/v1/"
SPECIES = "Polystichum munitum"
DOUGLAS_FIR = "Pseudotsuga menziesii"
BRACKEN = "Pteridium aquilinum"
BASES, LICENCES, SAMPLE = ("PRESERVED_SPECIMEN", "HUMAN_OBSERVATION"), ("CC0_1_0", "CC_BY_4_0"), 15
# The native range, sampled as a grid so no one region fills the pool (#39): the coast split into latitude bands,
# plus the inland (Idaho, Montana, interior BC wet belt) east of INLAND. Garden escapes elsewhere fall outside.
# (cell, decimalLatitude range, decimalLongitude range); GBIF ranges are inclusive.
INLAND = -119.5
CELLS = (("coast-30-40", "30,40", f"-170,{INLAND}"), ("coast-40-46", "40,46", f"-170,{INLAND}"),
         ("coast-46-49", "46,49", f"-170,{INLAND}"), ("coast-49-54", "49,54", f"-170,{INLAND}"),
         ("coast-54-62", "54,62", f"-170,{INLAND}"), ("inland", "30,62", f"{INLAND},-110"))
# The v0.6 pool (Washington only, 10 per basis, retrieved 2026-12-11) stays frozen: its screening and annotations
# still stand, and the seeded order lets the range-wide candidates slot in around them.
EARLIER = ("candidates_preserved_specimen.json", "candidates_human_observation.json")
OPEN = ("creativecommons.org/publicdomain/zero/1.0", "creativecommons.org/licenses/by/4.0")
# A protocol name that differs from the angle token it measures (0064: the token is named by its quality, crown-azimuth;
# the protocol keeps its published name, and the old token name stays an alias on the parameter).
ANGLE_OF = {"frond-spread": "crown-azimuth"}

# What is measured on which species (#51, #72): (species, quantity). A quantity is a protocol, so two species can share
# one (sword fern and bracken both measure pinna-insertion). An annotation names its quantity and image, and the
# species follows from the image's occurrence; the parameter id is lsystem.<species>.angle.<quantity>.
TARGETS = ((SPECIES, "frond-spread"), (SPECIES, "pinna-insertion"), (DOUGLAS_FIR, "branch-insertion"),
           (BRACKEN, "pinna-insertion"))
QUANTITIES = tuple(dict.fromkeys(q for _, q in TARGETS))
# Douglas-fir pool (#51): living trees only (a pressed branch is flattened and its angle is not the tree's), the native
# range split at the Cascade crest into two cells, newest-first order of GBIF's default listing, SAMPLE_FIR per cell.
FIR_CELLS = (("west", "30,62", "-170,-119.5"), ("east", "30,62", "-119.5,-105"))
SAMPLE_FIR = 30
# Bracken pool (#51): living plants and pressed specimens (a pinna on a sheet lies flat), the same two cells.
BRACKEN_CELLS = (("west", "30,62", "-170,-119.5"), ("east", "30,62", "-119.5,-105"))
SAMPLE_BRACKEN = 20
MIN_IMAGES = 5  # a measured parameter turns active only from this many counted images (owner's choice, #22)


def slug(s):
    return s.lower().replace(" ", "-")


def fetch(only=None):
    """Media metadata only. Images are downloaded by hand, with the owner's agreement, to annotate them.
    `only` (a tuple of species names) fetches just those pools, leaving the frozen snapshots of the others as they are."""
    d, files = SOURCES / NAME, list(manifest(NAME)["files"]) if only else list(EARLIER)
    q0 = manifest(NAME)["query"] if only else {}
    only = tuple(only) if only else None
    def pool_file(f, taxon, extra, basis, sample):
        q = urllib.parse.urlencode([("taxonKey", taxon), ("mediaType", "StillImage"), ("hasCoordinate", "true")] + extra +
                                   [("basisOfRecord", basis), ("limit", sample)] + [("license", l) for l in LICENCES])
        (d / f).write_text(json.dumps(json.loads(http_get(API + "occurrence/search?" + q)), indent=1,
                                      ensure_ascii=False) + "\n", encoding="utf-8")
        if f not in files: files.append(f)
    def key(name):
        return json.loads(http_get(API + "species/match?" + urllib.parse.urlencode({"name": name})))["usageKey"]
    if not only or SPECIES in only:
        k = key(SPECIES)
        for basis in BASES:
            for cell, lat, lon in CELLS:
                pool_file(f"candidates_{basis.lower()}_{cell}.json", k, [("decimalLatitude", lat), ("decimalLongitude", lon)], basis, SAMPLE)
    if not only or DOUGLAS_FIR in only:
        k = key(DOUGLAS_FIR)
        for cell, lat, lon in FIR_CELLS:
            pool_file(f"candidates_{slug(DOUGLAS_FIR)}_human_observation_{cell}.json", k,
                      [("decimalLatitude", lat), ("decimalLongitude", lon)], "HUMAN_OBSERVATION", SAMPLE_FIR)
    if not only or BRACKEN in only:
        k = key(BRACKEN)
        for basis in BASES:
            for cell, lat, lon in BRACKEN_CELLS:
                pool_file(f"candidates_{slug(BRACKEN)}_{basis.lower()}_{cell}.json", k,
                          [("decimalLatitude", lat), ("decimalLongitude", lon)], basis, SAMPLE_BRACKEN)
    files = [f for f in files if f.startswith("candidates_")] + ["selection.json", "rejections.json", "annotations.json"]
    q = {"species": SPECIES, "mediaType": "StillImage", "hasCoordinate": True,
         "license": list(LICENCES), "basisOfRecord": list(BASES), "sample": SAMPLE,
         "cells": [{"cell": c, "decimalLatitude": la, "decimalLongitude": lo} for c, la, lo in CELLS],
         "earlier": {"files": list(EARLIER), "stateProvince": "Washington", "sample": 10, "retrieved": "2026-12-11T01:29:32Z"},
         "douglasFir": {"species": DOUGLAS_FIR, "basisOfRecord": ["HUMAN_OBSERVATION"], "sample": SAMPLE_FIR,
                        "cells": [{"cell": c, "decimalLatitude": la, "decimalLongitude": lo} for c, la, lo in FIR_CELLS],
                        "retrieved": now()},
         "bracken": {"species": BRACKEN, "basisOfRecord": list(BASES), "sample": SAMPLE_BRACKEN,
                     "cells": [{"cell": c, "decimalLatitude": la, "decimalLongitude": lo} for c, la, lo in BRACKEN_CELLS],
                     "retrieved": now()}}
    if only:  # keep the frozen entries of the pools not fetched now
        q = {k: v for k, v in q0.items()} | {k: q[k] for k, sp in (("douglasFir", DOUGLAS_FIR), ("bracken", BRACKEN)) if sp in only} | (
            {k: q[k] for k in ("species", "mediaType", "hasCoordinate", "license", "basisOfRecord", "sample", "cells", "earlier")} if SPECIES in only else {})
    write_manifest(NAME, url=API, iss="GBIF (media metadata); landmarks placed by the annotators named in annotations.json",
                   version="GBIF occurrence index", retrieved=manifest(NAME)["retrieved"] if only and SPECIES not in only else now(),
                   files=files, query=q)


def load(f):
    return json.load(open(SOURCES / NAME / f, encoding="utf-8"))


def pool():
    """Every candidate image: IRI -> {occurrence, media, licence}. The media licence wins over the occurrence's."""
    out = {}
    for f in manifest(NAME)["files"]:
        if not f.startswith("candidates_"): continue
        for o in load(f)["results"]:
            for m in o.get("media", []):
                if m.get("type") == "StillImage" and m.get("identifier"):
                    out[m["identifier"]] = {"occurrence": o, "media": m, "licence": m.get("license") or o.get("license", "")}
    return out


def order(images, seed, quantity):
    """The seeded order in which images of one quantity are screened: by SHA-256 of seed/quantity/IRI. Same seed,
    same order; a later fetch that adds candidates slots them in without moving the images already screened."""
    return sorted(images, key=lambda i: hashlib.sha256(f"{seed}/{quantity}/{i}".encode()).hexdigest())


def auto_reason(img, c, quantity, refuses, used):
    """A written exclusion criterion that code can apply, or None."""
    if not any(o in c["licence"] for o in OPEN): return "licence is not CC0 or CC BY 4.0"
    if any(h in img for h in refuses): return "host refuses direct downloads (CLAUDE.md, Network)"
    if quantity == "frond-spread" and c["occurrence"].get("basisOfRecord") == "PRESERVED_SPECIMEN":
        return "pressed specimen: no crown to look down on"
    if str(c["occurrence"]["key"]) in used: return "another image of this occurrence is already counted"
    return None


def select():
    """Walk each quantity's seeded order -> {quantity: [(image, status, reason)]}. status: counted, rejected
    (by code or by a screener, with the reason), unscreened (the walk stops here: nothing after it may count)."""
    sel, imgs = load("selection.json"), pool()
    rejected = {(r["quantity"], r["image"]): r["reason"] for r in load("rejections.json")["rejected"]}
    annotated = {(a["quantity"], a["image"]) for a in load("annotations.json")["annotations"]}
    out = {}
    for sp, q in TARGETS:
        rows, used, stopped = [], set(), False
        mine = {i: c for i, c in imgs.items() if c["occurrence"].get("species") == sp}
        for img in order(mine, sel["seed"], q):
            why = auto_reason(img, mine[img], q, sel["refuses"], used)
            if why: rows.append((img, "rejected", why))
            elif (q, img) in rejected: rows.append((img, "rejected", rejected[(q, img)]))
            elif (q, img) in annotated and not stopped:
                rows.append((img, "counted", "")); used.add(str(mine[img]["occurrence"]["key"]))
            else:
                stopped = True; rows.append((img, "unscreened", "annotated, but an earlier image is unscreened" if (q, img) in annotated else ""))
        out[(sp, q)] = rows
    return out


def report():
    """python3 -m intake select: the screening queue, so an annotator knows which image is next."""
    for (sp, q), rows in select().items():
        print(f"{sp} {q}: {sum(s == 'counted' for _, s, _ in rows)} counted (need {MIN_IMAGES})")
        for i, (img, s, why) in enumerate(rows, 1):
            print(f"  {i:2} {s:10} {img}" + (f"  ({why})" if why else ""))


def normalize():
    """-> measurement records, plus {parameter id: [measurement records]} for derive().
    Every value is computed here from landmarks; a protocol error stops normalize."""
    m, imgs, sel = manifest(NAME), pool(), select()
    counted = {(q, img) for (_, q), rows in sel.items() for img, s, _ in rows if s == "counted"}
    out, by_param = [], {}
    for a in load("annotations.json")["annotations"]:
        c = imgs.get(a["image"])
        if c is None: raise SystemExit(f"annotations.json {a['file']}: image not in candidates")
        lm = landmarks.parse((SOURCES / NAME / a["file"]).read_text(encoding="utf-8"))
        try: got = angles.compute(a["quantity"], lm)
        except angles.ProtocolError as e: raise SystemExit(f"{a['file']}: {e}")
        o, media = c["occurrence"], c["media"]
        species = c["occurrence"].get("species") or ""
        if (species, a["quantity"]) not in TARGETS: raise SystemExit(f"annotations.json {a['file']}: {a['quantity']} is not measured on {species!r}")
        sp = slug(species)
        stem = a["file"].rsplit("/", 1)[-1].removesuffix(".tps")
        param = f"lsystem.{sp}.angle.{ANGLE_OF.get(a['quantity'], a['quantity'])}"
        r = record(f"measurement.{sp}.{a['quantity']}.{stem}", f"{a['quantity']} {stem}", "measurement",
            value=got["value"], vtype="number", definition=f"{a['quantity']}, docs/MEASUREMENT.md protocol {a['protocol']}",
            sources=[{"system": "GBIF", "id": str(o["key"]), "iri": f"https://www.gbif.org/occurrence/{o['key']}"},
                     {"system": "image", "id": a["image"].rsplit("/", 1)[-1], "iri": a["image"]}],
            iss=a["annotator"], iat=a["on"], retrieved=m["retrieved"],
            context={"parameter": ref(param), "taxon": ref("taxon." + sp), "unit": "deg", "quantity": a["quantity"],
                     "protocol": a["protocol"], "image": a["image"], "rendition": a["rendition"],
                     "landmarks": {"landmarks": [None if p is None else list(p) for p in lm["landmarks"]],
                                   "curves": [[list(p) for p in cv] for cv in lm["curves"]]},
                     "parts": got["parts"], "uncertainty": uncertainty(a, got["parts"]), "counted": (a["quantity"], a["image"]) in counted,
                     "licence": c["licence"], "rightsHolder": media.get("rightsHolder") or o.get("rightsHolder") or "", "creator": media.get("creator") or "",
                     "basisOfRecord": o.get("basisOfRecord", ""), "note": a.get("note", "")})
        out.append(r)
        if r["context"]["counted"]: by_param.setdefault(param, []).append(r)
        # the measured occurrence itself, from the same snapshot, so the Darwin Core MeasurementOrFact rows have a core row
        if not any(x["id"] == f"occurrence.gbif-{o['key']}" for x in out):
            out.append(gbif.occurrence(o, "taxon." + sp, species, o["speciesKey"], m["retrieved"]))
    return out, by_param


def uncertainty(a, parts):
    """context.uncertainty of a measurement: value, unit, method (angles.UNCERTAINTY), and for protocol 1, whose
    annotators recorded no uncertainty, a note that it was estimated afterwards from the stored landmarks."""
    u = {"value": angles.uncertainty(parts), "unit": "deg", "method": angles.UNCERTAINTY}
    if str(a["protocol"]) == "1":
        u["note"] = ("estimated after the fact (#40) from the stored landmarks: half the interquartile range of "
                     "context.parts; protocol 1 annotations recorded no uncertainty")
    return u


def summary(ms):
    """Counted measurement records of one parameter -> aggregate with spread, n and annotator agreement."""
    by_image = {}
    for r in ms: by_image.setdefault(r["context"]["image"], []).append(r["value"])
    agg = angles.aggregate(by_image)
    return agg | ({"agreement": g} if (g := angles.agreement(by_image)) else {})


def derive(params, by_param):
    """Each measured parameter gets its aggregate; with MIN_IMAGES or more counted images it turns active."""
    for p in params:
        ms = by_param.get(p["id"])
        if not ms: continue
        s = summary(ms)
        ctx = {"measurements": sorted(ref(r["id"]) for r in ms), "aggregate": "per-image median, then median across images",
               "minimumImages": MIN_IMAGES} | {k: s[k] for k in angles.SPREAD if k in s} | (
               {"agreement": s["agreement"]} if "agreement" in s else {})
        items = [(r["context"]["image"], r["context"]["parts"]) for r in ms if isinstance(r["context"].get("parts"), dict)]
        if items:  # a quantity measured at several positions along an axis keeps its profile (#24)
            ctx["profile"] = {"over": angles.PROFILE_OVER, "interpolation": "linear", "points": angles.profile(items)}
        if s["n"] < MIN_IMAGES:
            p["context"] = p["context"] | ctx | {"measuredMedian": s["value"]}
            continue
        hand = p["value"]
        p["value"], p["status"] = s["value"], "active"
        p["provenance"] = {"iss": "lsys-tokens measurements (aggregate)",
                           "iat": max(r["provenance"]["iat"] for r in ms), "retrieved": ms[0]["provenance"]["retrieved"]}
        p["context"] = p["context"] | ctx | {"handEstimate": hand}
    return params
