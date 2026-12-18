# core/intake/

Python (standard library only): adapters and the validator. Run as `python3 -m intake fetch|normalize|validate|select` from `core/`, or via the root npm scripts. Not the output code (that's `build/`).

| File | What |
|---|---|
| `<name>.py` (`po`, `dwc`, `gbif`, `measurements`, `dwca`, `environment`) | `fetch()` saves a snapshot to `sources/<name>/` (the only network code); `normalize()` turns the snapshot into records, offline and deterministic |
| `parts.py` | `sources/parts/` → `part`, `slot` records; their rules (#54) |
| `plants.py` | `sources/plants/`, `sources/bindings/` → `plant`, `binding` records; their rules (#181). `hand.py` reads the same sources for angle definitions, descriptors and turns |
| `hand.py` | `sources/hand/` → records, all `unverified` |
| `__main__.py` | the `ADAPTERS` registry and `normalize()`, which writes `canonical/` then validates |
| `validate.py` | every validator rule. `check(records)` returns errors; `run()` loads `canonical/` and exits 1 on any |
| `models.py`, `predictions.py` | published process models as pure functions; the validator rules for `prediction` records, which recompute a prediction with `models.py` (#72) |
| `angles.py` | pure functions landmarks → angles, and the one aggregation rule (docs/MEASUREMENT.md); used by `measurements.py` and `validate.py` |
| `landmarks.py` | reads and writes TPS landmark files |
| `grammar.py` | reference parser and evaluator for parametric grammars and their expression language (docs/GRAMMAR.md); used by `validate.py` and `check/grammar_conformance.py` |
| `common.py` | paths, JSON writing, source manifests |

## Contract with neighbours
Reads `sources/`; writes `canonical/`. Never reads `dist/` or `build/`. The record shape is `canonical/schema.json` (`docs/SCHEMA.md`).

## Before changing
- An adapter: `docs/ARCHITECTURE.md` (Stages, Adding a source) and only the adapter you're changing.
- A validator rule: `core/check/README.md`. Every rule needs pass and fail fixtures in `core/check/fixtures/`.
- Then `npm run all` from the root.
