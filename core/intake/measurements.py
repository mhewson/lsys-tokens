"""Measurements adapter: openly licensed GBIF images -> landmarks -> computed angles -> measurement records,
and the canonical parameters derived from them (docs/MEASUREMENT.md, #22; docs/DECISIONS.md 0011, 0022).

Files in sources/measurements/:
- candidates_<basis>.json: GBIF occurrence-search responses (media metadata only, no images), saved by fetch().
- selection.json: edited by people. The seed, the written exclusion criteria, and every screening rejection.
- annotations.json: edited by people. One entry per landmark file: which image, quantity, annotator, rendition.
- landmarks/<quantity>/<image>.<annotator>.tps: raw landmarks only, in TPS. No angle is typed in anywhere.

Only landmark placement and screening are human (or model) work; select, compute and aggregate are code."""
import hashlib, json, statistics, urllib.parse
from . import angles, landmarks
from .common import SOURCES, http_get, manifest, now, record, ref, write_manifest

NAME, API = "measurements", "https://api.gbif.org/v1/"
SPECIES, STATE = "Polystichum munitum", "Washington"
BASES, LICENCES, SAMPLE = ("PRESERVED_SPECIMEN", "HUMAN_OBSERVATION"), ("CC0_1_0", "CC_BY_4_0"), 10
OPEN = ("creativecommons.org/publicdomain/zero/1.0", "creativecommons.org/licenses/by/4.0")
QUANTITIES = ("frond-spread", "pinna-insertion")
MIN_IMAGES = 5  # a measured parameter turns active only from this many counted images (owner's choice, #22)


def slug(s):
    return s.lower().replace(" ", "-")


def fetch():
    """Media metadata only. Images are downloaded by hand, with the owner's agreement, to annotate them."""
    d, files = SOURCES / NAME, []
    key = json.loads(http_get(API + "species/match?" + urllib.parse.urlencode({"name": SPECIES})))["usageKey"]
    for basis in BASES:
        q = urllib.parse.urlencode([("taxonKey", key), ("mediaType", "StillImage"), ("stateProvince", STATE),
                                    ("basisOfRecord", basis), ("limit", SAMPLE)] + [("license", l) for l in LICENCES])
        f = f"candidates_{basis.lower()}.json"
        (d / f).write_text(json.dumps(json.loads(http_get(API + "occurrence/search?" + q)), indent=1,
                                      ensure_ascii=False) + "\n", encoding="utf-8")
        files.append(f)
    files += ["selection.json", "annotations.json"]
    write_manifest(NAME, url=API, iss="GBIF (media metadata); landmarks placed by the annotators named in annotations.json",
                   version="GBIF occurrence index", retrieved=now(), files=files,
                   query={"species": SPECIES, "stateProvince": STATE, "mediaType": "StillImage",
                          "license": list(LICENCES), "basisOfRecord": list(BASES), "sample": SAMPLE})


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
    rejected = {(r["quantity"], r["image"]): r["reason"] for r in sel["rejected"]}
    annotated = {(a["quantity"], a["image"]) for a in load("annotations.json")["annotations"]}
    out = {}
    for q in QUANTITIES:
        rows, used, stopped = [], set(), False
        for img in order(imgs, sel["seed"], q):
            why = auto_reason(img, imgs[img], q, sel["refuses"], used)
            if why: rows.append((img, "rejected", why))
            elif (q, img) in rejected: rows.append((img, "rejected", rejected[(q, img)]))
            elif (q, img) in annotated and not stopped:
                rows.append((img, "counted", "")); used.add(str(imgs[img]["occurrence"]["key"]))
            else:
                stopped = True; rows.append((img, "unscreened", "annotated, but an earlier image is unscreened" if (q, img) in annotated else ""))
        out[q] = rows
    return out


def report():
    """python3 -m intake select: the screening queue, so an annotator knows which image is next."""
    for q, rows in select().items():
        print(f"{q}: {sum(s == 'counted' for _, s, _ in rows)} counted (need {MIN_IMAGES})")
        for i, (img, s, why) in enumerate(rows, 1):
            print(f"  {i:2} {s:10} {img}" + (f"  ({why})" if why else ""))


def normalize():
    """-> measurement records, plus {parameter id: [measurement records]} for derive().
    Every value is computed here from landmarks; a protocol error stops normalize."""
    m, imgs, sel = manifest(NAME), pool(), select()
    counted = {(q, img) for q, rows in sel.items() for img, s, _ in rows if s == "counted"}
    out, by_param, sp = [], {}, slug(SPECIES)
    for a in load("annotations.json")["annotations"]:
        c = imgs.get(a["image"])
        if c is None: raise SystemExit(f"annotations.json {a['file']}: image not in candidates")
        lm = landmarks.parse((SOURCES / NAME / a["file"]).read_text(encoding="utf-8"))
        try: got = angles.compute(a["quantity"], lm)
        except angles.ProtocolError as e: raise SystemExit(f"{a['file']}: {e}")
        o, media = c["occurrence"], c["media"]
        stem = a["file"].rsplit("/", 1)[-1].removesuffix(".tps")
        param = f"lsystem.{sp}.angle.{a['quantity']}"
        r = record(f"measurement.{sp}.{a['quantity']}.{stem}", f"{a['quantity']} {stem}", "measurement",
            value=got["value"], vtype="number", definition=f"{a['quantity']}, docs/MEASUREMENT.md protocol {a['protocol']}",
            sources=[{"system": "GBIF", "id": str(o["key"]), "iri": f"https://www.gbif.org/occurrence/{o['key']}"},
                     {"system": "image", "id": a["image"].rsplit("/", 1)[-1], "iri": a["image"]}],
            iss=a["annotator"], iat=a["on"], retrieved=m["retrieved"],
            context={"parameter": ref(param), "taxon": ref("taxon." + sp), "unit": "deg", "quantity": a["quantity"],
                     "protocol": a["protocol"], "image": a["image"], "rendition": a["rendition"],
                     "landmarks": {"landmarks": [None if p is None else list(p) for p in lm["landmarks"]],
                                   "curves": [[list(p) for p in cv] for cv in lm["curves"]]},
                     "parts": got["parts"], "counted": (a["quantity"], a["image"]) in counted,
                     "licence": c["licence"], "rightsHolder": media.get("rightsHolder") or media.get("creator") or "",
                     "basisOfRecord": o.get("basisOfRecord", ""), "note": a.get("note", "")})
        out.append(r)
        if r["context"]["counted"]: by_param.setdefault(param, []).append(r)
    return out, by_param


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
               "minimumImages": MIN_IMAGES} | {k: s[k] for k in ("n", "q1", "q3", "iqr")} | (
               {"agreement": s["agreement"]} if "agreement" in s else {})
        if s["n"] < MIN_IMAGES:
            p["context"] = p["context"] | ctx | {"measuredMedian": s["value"]}
            continue
        hand = p["value"]
        p["value"], p["status"] = s["value"], "active"
        p["provenance"] = {"iss": "lsys-tokens measurements (aggregate)",
                           "iat": max(r["provenance"]["iat"] for r in ms), "retrieved": ms[0]["provenance"]["retrieved"]}
        p["context"] = p["context"] | ctx | {"handEstimate": hand}
    return params
