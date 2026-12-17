"""Environment adapter: climate and soil covariates at each measured occurrence's coordinates (#33).

Point queries only, never whole rasters (owner's approval on #33, 2026-12-12). For every occurrence that has a
measurement (sources/measurements/annotations.json), fetch() asks two public services about its coordinates:
- SoilGrids 2.0 (ISRIC, rest.isric.org): pH in water at 0-5, 5-15 and 15-30 cm, 250 m grid.
- Open-Meteo climate API (climate-api.open-meteo.com): the daily 1991-2020 series of one CMIP6 HighResMIP model,
  downscaled by Open-Meteo to 10 km against ERA5-Land; normalize() turns it into a 30-year normal.

Files in sources/environment/:
- points.json: the occurrences queried and their coordinates, as the GBIF snapshot in sources/measurements/ has them.
- soilgrids/<gbif key>.json: the SoilGrids response as is.
- climate/<gbif key>.json.gz: the Open-Meteo response as is, gzipped (a 30-year daily series is ~240 KB of JSON).
fetch() is resumable: a point whose file exists is not asked again, and a refusal (Open-Meteo's daily limit,
HTTP 429) stops that service and leaves the rest listed under `pending` in source.json for the next run.

Every value is a grid-cell value, not a site measurement: each record says its dataset, model, resolution and the
cell it came from (context.scope = "grid-cell"); the validator refuses one that doesn't (docs/DECISIONS.md 0033)."""
import gzip, json, statistics, subprocess, time, urllib.parse
from . import hand, measurements
from .common import SOURCES, manifest, now, record, ref, write_json, write_manifest

NAME = "environment"
SOIL_API = "https://rest.isric.org/soilgrids/v2.0/properties/query"
CLIMATE_API = "https://climate-api.open-meteo.com/v1/climate"
MODEL = "MRI_AGCM3_2_S"  # the finest native grid Open-Meteo offers (20 km); one model, so values don't mix models
PERIOD = ("1991-01-01", "2020-12-31")
SOIL_DEPTHS = ((0, 5), (5, 15), (15, 30))
PAUSE = {"soilgrids": 13, "climate": 3}  # seconds between calls: SoilGrids asks for at most 5 a minute
DATASETS = {
    "soilgrids": {"dataset": "SoilGrids", "version": "2.0", "issuer": "ISRIC - World Soil Information",
                  "resolution": "250 m", "licence": "CC BY 4.0", "url": SOIL_API,
                  "citation": "Poggio, L. et al. (2021) SoilGrids 2.0: producing soil information for the globe with "
                              "quantified spatial uncertainty. SOIL 7, 217-240. https://doi.org/10.5194/soil-7-217-2021"},
    "climate": {"dataset": "Open-Meteo Climate API (CMIP6 HighResMIP)", "version": f"{MODEL}, historical 1991-2020",
                "issuer": "Open-Meteo; model by the Meteorological Research Institute, Japan (CMIP6)", "model": MODEL,
                "resolution": "20 km model grid, downscaled by Open-Meteo to 10 km with linear bias correction against ERA5-Land",
                "licence": "CC BY 4.0", "url": CLIMATE_API,
                "citation": "Open-Meteo (https://open-meteo.com/), CMIP6 HighResMIP MRI-AGCM3-2-S "
                            "(Mizuta, R. et al., MRI MRI-AGCM3-2-S model output prepared for CMIP6 HighResMIP, "
                            "Earth System Grid Federation, https://doi.org/10.22033/ESGF/CMIP6.6942). Modelled climate, not station observations."}}
# variable -> (label, unit, dataset, definition). A short list: what the sword fern question needs (#33).
VARIABLES = {
    "annual-mean-temperature": ("Annual mean air temperature, 1991-2020", "Cel", "climate",
        "Mean of the daily mean 2 m air temperature over 1991-2020, in the model grid cell holding the occurrence."),
    "annual-precipitation": ("Annual precipitation, 1991-2020", "mm", "climate",
        "Total daily precipitation over 1991-2020 divided by 30, in the model grid cell holding the occurrence."),
    "soil-ph-0-30cm": ("Soil pH (H2O), 0-30 cm", "pH", "soilgrids",
        "SoilGrids mean pH in water, thickness-weighted over the 0-5, 5-15 and 15-30 cm layers, in the 250 m cell "
        "holding the occurrence. Missing where SoilGrids has no value (e.g. urban or water cells)."),
}


def points():
    """Every occurrence with a measurement -> [{gbifKey, decimalLatitude, decimalLongitude, ...}], sorted by key."""
    imgs, out = measurements.pool(), {}
    for a in measurements.load("annotations.json")["annotations"]:
        o = imgs[a["image"]]["occurrence"]
        if o.get("decimalLatitude") is None: continue
        out[str(o["key"])] = {"gbifKey": str(o["key"]), "decimalLatitude": o["decimalLatitude"],
                              "decimalLongitude": o["decimalLongitude"], "geodeticDatum": o.get("geodeticDatum", ""),
                              "coordinateUncertaintyInMeters": o.get("coordinateUncertaintyInMeters")}
    return [out[k] for k in sorted(out)]


def soil_url(p):
    q = [("lon", p["decimalLongitude"]), ("lat", p["decimalLatitude"]), ("property", "phh2o"), ("value", "mean")]
    return SOIL_API + "?" + urllib.parse.urlencode(q + [("depth", f"{a}-{b}cm") for a, b in SOIL_DEPTHS])


def climate_url(p):
    q = {"latitude": p["decimalLatitude"], "longitude": p["decimalLongitude"], "start_date": PERIOD[0],
         "end_date": PERIOD[1], "models": MODEL, "daily": "temperature_2m_mean,precipitation_sum"}
    return CLIMATE_API + "?" + urllib.parse.urlencode(q)


def get(url):
    """-> (HTTP status, body). Unlike common.http_get, a refusal is an answer here, not a crash."""
    r = subprocess.run(["curl", "-sSL", "--max-time", "180", "-w", "\n%{http_code}", url], capture_output=True)
    body, _, code = r.stdout.rpartition(b"\n")
    return int(code or 0), body


def fetch():
    d, pts, pending, files = SOURCES / NAME, points(), {}, ["points.json"]
    write_json(d / "points.json", {"from": "sources/measurements (every annotated image's GBIF occurrence)", "points": pts})
    for svc, folder, url, suffix in (("soilgrids", "soilgrids", soil_url, ".json"), ("climate", "climate", climate_url, ".json.gz")):
        (d / folder).mkdir(parents=True, exist_ok=True)
        stopped = None
        for p in pts:
            f = d / folder / (p["gbifKey"] + suffix)
            if f.exists(): continue
            if stopped: pending.setdefault(svc, []).append(p["gbifKey"]); continue
            code, body = get(url(p))
            if code != 200:
                stopped = f"HTTP {code}: {body[:200].decode('utf-8', 'replace')}"
                print(f"  {svc}: {stopped}; leaving the rest pending"); pending.setdefault(svc, []).append(p["gbifKey"]); continue
            json.loads(body)  # a 200 that isn't JSON is a failure too
            f.write_bytes(gzip.compress(body, mtime=0) if suffix.endswith(".gz") else body)
            print(f"  {svc} {p['gbifKey']}"); time.sleep(PAUSE[svc])
    for folder in ("soilgrids", "climate"):
        files += sorted(f"{folder}/{f.name}" for f in (d / folder).iterdir())
    write_manifest(NAME, url=SOIL_API + " ; " + CLIMATE_API, iss="ISRIC (SoilGrids 2.0); Open-Meteo (CMIP6 climate API)",
                   version=f"SoilGrids 2.0; Open-Meteo climate API {MODEL} {PERIOD[0]}/{PERIOD[1]}",
                   retrieved=now(), license="CC BY 4.0 (both datasets)",
                   citation=" | ".join(v["citation"] for v in DATASETS.values()),
                   datasets=DATASETS, variables={k: {"label": v[0], "unit": v[1], "dataset": v[2]} for k, v in VARIABLES.items()},
                   files=files, pending=pending)


def soil_ph(resp):
    """SoilGrids phh2o (pH*10 per layer) -> (thickness-weighted 0-30 cm pH, rounded to 0.1) or None if any layer is empty."""
    layer = next(l for l in resp["properties"]["layers"] if l["name"] == "phh2o")
    factor, tot, w = layer["unit_measure"]["d_factor"], 0.0, 0
    for dpt in layer["depths"]:
        v = dpt["values"].get("mean")
        if v is None: return None
        t = dpt["range"]["bottom_depth"] - dpt["range"]["top_depth"]
        tot, w = tot + v / factor * t, w + t
    return round(tot / w, 1)


def climate_normal(resp):
    """Open-Meteo daily series -> {variable: value}. None where the series has gaps (no value is guessed)."""
    d = resp["daily"]
    t, pr = d["temperature_2m_mean"], d["precipitation_sum"]
    years = int(PERIOD[1][:4]) - int(PERIOD[0][:4]) + 1
    return {"annual-mean-temperature": None if None in t else round(statistics.fmean(t), 1),
            "annual-precipitation": None if None in pr else round(sum(pr) / years)}


def normalize(measured, units=None):
    """-> environment records, one per occurrence x variable with a value. `measured` are the measurement records,
    so each environment record can point at the measurements it describes the conditions of."""
    d = SOURCES / NAME
    if not (d / "source.json").exists(): return []
    m = manifest(NAME)
    by_key = {}
    for r in measured:
        k = next(s["id"] for s in r["sources"] if s["system"] == "GBIF")
        by_key.setdefault(k, []).append(ref(r["id"]))
    out = []
    for p in json.load(open(d / "points.json", encoding="utf-8"))["points"]:
        k, values = p["gbifKey"], {}
        sf, cf = d / "soilgrids" / f"{k}.json", d / "climate" / f"{k}.json.gz"
        if sf.exists():
            s = json.loads(sf.read_text(encoding="utf-8"))
            values["soil-ph-0-30cm"] = (soil_ph(s), soil_url(p), {"depth": "0-30 cm"})
        if cf.exists():
            c = json.loads(gzip.decompress(cf.read_bytes()))
            for var, v in climate_normal(c).items():
                values[var] = (v, climate_url(p), {"cell": [c["latitude"], c["longitude"]], "cellElevation": c.get("elevation"),
                                                   "period": f"{PERIOD[0]}/{PERIOD[1]}", "model": MODEL})
        for var, (v, url, extra) in sorted(values.items()):
            if v is None: continue
            label, unit, svc, definition = VARIABLES[var]
            ds = DATASETS[svc]
            out.append(record(f"environment.gbif-{k}.{var}", f"{label} at GBIF occurrence {k}", "environment",
                value=v, vtype="number", definition=definition,
                sources=[{"system": "GBIF", "id": k, "iri": f"https://www.gbif.org/occurrence/{k}"},
                         {"system": ds["dataset"], "id": var, "iri": url}],
                iss=ds["issuer"], iat=ds["version"], retrieved=m["retrieved"],
                context={"variable": var, "unit": unit, "dataset": ds["dataset"], "resolution": ds["resolution"],
                         "scope": "grid-cell", "licence": ds["licence"], "occurrence": "{occurrence.gbif-%s}" % k,
                         "measurements": sorted(by_key.get(k, [])),
                         "coordinates": [p["decimalLatitude"], p["decimalLongitude"]],
                         "coordinateUncertaintyInMeters": p["coordinateUncertaintyInMeters"]}
                         | ({"unitTerm": hand.unit_term(units[unit])} if unit in (units or {}) else {}) | extra))
    return out
