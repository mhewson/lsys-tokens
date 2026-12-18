# core/sources/

Inputs, one folder per source. Each external source's folder holds the files exactly as fetched (never edited) plus `source.json` (url, issuer, version, retrieval time, file list), written by that adapter's `fetch()`. Not code, and not read by `build/`.

| Folder | What | Size |
|---|---|---|
| `hand/` | values people set: L-system grammars and angles (`lsystem.json`), aliases, qualities and states, structure symbols | ~22 KB, of which `qualities.json` ~15 KB |
| `parts/` | plant parts (#54) | 10 KB |
| `plants/` | per-taxon claims: parts used, which token fills each prop, angle definitions, descriptors (#181) | 8 KB |
| `bindings/` | L-system turn symbols and part symbols (#181) | 2 KB |
| `po/` | Plant Ontology `po.obo` | 1.3 MB: grep, don't read |
| `dwc/` | Darwin Core terms `dwc_terms.csv` | 1.3 MB: grep, don't read |
| `gbif/` | GBIF match, count and occurrence responses for our three taxa | small JSON |
| `measurements/` | GBIF media candidates, `selection.json` (seed, refusing hosts, criteria), `rejections.json` (screening log), `annotations.json` and `landmarks/<quantity>/*.tps` (raw landmarks; docs/MEASUREMENT.md) | small JSON and text |
| `dwca/` | an outside Darwin Core archive (UW Bothell herbarium), byte for byte, plus `gbif_match.json` (GBIF species/match for names it gives no accepted name, #97) | 161 KB zip + 28 KB |
| `environment/` | `points.json` (each measured occurrence's coordinates), and per point the SoilGrids response (`soilgrids/<gbif key>.json`) and the Open-Meteo 1991–2020 daily series (`climate/<gbif key>.json.gz`, gzipped as received); `source.json` lists datasets, versions, model, resolution, licence and any points still `pending` (#33) | ~1 KB per soil point, ~60 KB per climate point |

## Contract with neighbours
Only `intake/<name>.py` reads a folder here; `intake/hand.py` reads `hand/`. Everything from `hand/` becomes `status: unverified` and can't be made `active` (the validator refuses).

## Before changing
- Hand values: edit the JSON in `hand/`, keep provenance, then `npm run all`. Changes show up as diffs in `canonical/`.
- Refreshing a snapshot: `npm run fetch -- <name>` (network; ask first for `po` and `dwc`). The hosts each adapter needs are in the root `CLAUDE.md` (Network).
- A new source: `docs/ARCHITECTURE.md` (Adding a source).
