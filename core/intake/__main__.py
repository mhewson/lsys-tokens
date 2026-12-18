"""python3 -m intake fetch [po dwc gbif measurements dwca environment]   refresh source snapshots (network)
python3 -m intake normalize             snapshots + hand values -> canonical/ (offline), then validate
python3 -m intake validate              check canonical/ only
python3 -m intake select                the measurement screening queue (docs/MEASUREMENT.md)"""
import sys
from . import dwc, dwca, environment, examples, gbif, hand, measurements, parts, plants, po, validate
from .common import CANON, manifest, write_json

ADAPTERS = {"po": po, "dwc": dwc, "gbif": gbif, "measurements": measurements, "dwca": dwca, "environment": environment}  # hand/ is edited by people, never fetched
SCHEMA_VERSION = "0.22"  # the shape of canonical/: kinds, fields, rules (docs/DECISIONS.md 0066)
DATA_VERSION = "0.2.0"    # the records in canonical/: bump when any record file changes (scripts/check-schema-version.mjs)


def normalize():
    h = hand.load()
    P, B = plants.load(), plants.load_binding()
    measured, by_param = measurements.normalize()
    records = po.normalize(h) + dwc.normalize() + gbif.normalize() + dwca.normalize() + measurements.derive(hand.normalize(h, P, B), by_param)
    records += parts.normalize(records)
    records += plants.normalize(P, B)
    records += examples.normalize()
    have = {r["id"] for r in records}
    records += [r for r in measured if r["id"] not in have]  # a measured occurrence may already be in GBIF's sample
    records += environment.normalize([r for r in measured if r["kind"] == "measurement"], h["qualities"].get("units"))
    by_kind = {}
    for r in records: by_kind.setdefault(r["kind"], []).append(r)
    for f in CANON.glob("*.json"):
        if f.stem not in ("manifest", "schema") and f.stem not in by_kind: f.unlink()
    for kind, rs in by_kind.items():
        write_json(CANON / f"{kind}.json", {"kind": kind, "records": sorted(rs, key=lambda r: r["id"])})
    keep = lambda m: {k: m.get(k) for k in ("url", "version", "retrieved")} | {k: m[k] for k in ("license", "citation") if m.get(k)}
    srcs = {n: keep(manifest(n)) for n in ADAPTERS}
    srcs["hand"] = {k: manifest("hand").get(k) for k in ("url", "version", "retrieved")}
    write_json(CANON / "manifest.json", {"schemaVersion": SCHEMA_VERSION, "dataVersion": DATA_VERSION, "sources": srcs,
                                         "files": sorted(f"{k}.json" for k in by_kind)})
    validate.run()


def main(argv):
    cmd, args = (argv[0] if argv else "normalize"), argv[1:]
    if cmd == "fetch":
        for n in args or ADAPTERS:
            print("fetch", n); ADAPTERS[n].fetch()
    elif cmd == "normalize": normalize()
    elif cmd == "validate": validate.run()
    elif cmd == "select": measurements.report()
    else: sys.exit(__doc__)


main(sys.argv[1:])
