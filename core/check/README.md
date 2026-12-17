# core/check/

Tests, not a stage: nothing here writes `canonical/` or `dist/`. All but `lpy_run.py`, `images.py`, `datapackage.py` run in `npm run all` and CI.

| File | Run | What it proves |
|---|---|---|
| `dwca_roundtrip.py` | `npm run check` | our Darwin Core archive carries the outside archive's rows (`sources/dwca/`) without loss |
| `conformance.py` + `fixtures/` | `npm run conformance` (also in `check`) | every validator rule still catches what it should and passes what it should (#65) |
| `grammar_conformance.py` + `grammar/` | `npm run grammar-conformance` | the reference evaluator and the L-Py export expand the shared conformance grammar (`grammar/conformance.json`) to its expected strings, stochastic and profiles at seeds 1-3 (#28, #29, #24) |
| `linked_data.mjs` | `npm run linked-data-check` | `dist/linked-data/lsys.jsonld` loads as RDF with jsonld.js (offline): nothing dropped, triple count matches, predicates from declared namespaces, SKOS matches and `dct:source` are http(s) IRIs (#9) |
| `test_angles.py` | `npm run check` | `angles.py` and `landmarks.py` give known angles on synthetic shapes; TPS round-trips (#22) |
| `lpy_run.py` | `npm run check:lpy` (needs `openalea.lpy`; install line in the file); **not** in `npm run all` or CI | real L-Py derives the conformance grammar and every `dist/plant-modelling/*.lpy` to the expected length (#43) |
| `datapackage.py` | `npm run check:datapackage`; **not** in `npm run all` (needs `frictionless` v5; exits 2 without it); CI has its own step (#106) | `dist/analysis/` validates as a Frictionless Data Package, and a copy with a numeric column declared boolean is rejected |
| `images.py` | `npm run check:images`; **not** in `npm run all` or CI (downloads every measured image: ask first) | each measured image still has the SHA-256, byte and pixel size in `annotations.json`; `--record` adds new ones (#49) |
| `context_check.py` | `npm run context-check` (root) | context files, the `CLAUDE.md` router and the docs index still match the repo (#64) |

## Conformance fixtures
`fixtures/<rule>/{pass,fail}/<name>.json`: `{"about", "patch", "error"}`. The patch is applied in memory to the committed records; a fail fixture must give an error containing `error`. Patch ops are at the top of `conformance.py`. Each rule folder needs a pass and a fail. A new validator rule (in `intake/validate.py`) comes with its folder; the rule names are the folder names (`ls fixtures`).

## Contract with neighbours
Reads `canonical/`, `dist/` and `sources/dwca/`; imports `intake.validate.check`. `images.py` reads `sources/measurements/annotations.json` (`--record` adds fingerprints). Python checks use the standard library only; `linked_data.mjs` uses the `jsonld` dev dependency, so intake stays dependency-free.

## Before changing
`docs/SCHEMA.md`, `intake/validate.py`.
