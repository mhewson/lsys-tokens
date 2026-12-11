"""Round-trip check for an outside Darwin Core archive (issue #5).

Reads the archive exactly as saved in sources/dwca/ and our export dist/darwin-core/archive.zip
(each through its own meta.xml), and compares, row for row, every Darwin Core field we carry.
Fields the input has that we do not carry are printed, never skipped silently.
Run from core/: python3 -m check.dwca_roundtrip  (part of npm run all)."""
import sys
from intake.common import ROOT, SOURCES, manifest
from intake.dwc import USED
from intake.dwca import NAME, NOT_CARRIED, read_archive, species_of

in_cols, in_rows = read_archive(SOURCES / NAME / manifest(NAME)["files"][0])
out_cols, out_rows = read_archive(ROOT / "dist" / "darwin-core" / "archive.zip")
by_id = {r["occurrenceID"]: r for r in out_rows}
compared = [c for c in USED if c in in_cols]
absent = [c for c in USED if c not in in_cols]
problems, kept = [], [r for r in in_rows if species_of(r)]
for r in kept:
    o = by_id.get(r["occurrenceID"])
    if o is None:
        problems.append(f"{r['occurrenceID']}: missing from export"); continue
    problems += [f"{r['occurrenceID']} {c}: {r[c]!r} -> {o.get(c)!r}" for c in compared if r[c] != o.get(c)]
    problems += [f"{r['occurrenceID']} {c}: not in input but exported as {o.get(c)!r}" for c in absent if o.get(c)]
if problems:
    sys.exit("dwca round-trip FAILED:\n  " + "\n  ".join(problems))
print(f"dwca round-trip ok: {len(kept)} of {len(in_rows)} rows (our taxa) x {len(compared)} fields identical")
print(f"  carried, not in input (exported blank): {', '.join(absent) or 'none'}")
print(f"  in input, not carried ({len(NOT_CARRIED)}): {', '.join(NOT_CARRIED)}")
