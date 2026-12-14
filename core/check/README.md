# core/check/

Tests, not a stage: nothing here writes `canonical/` or `dist/`. All but `lpy_run.py`, `images.py` and `datapackage.py` run in `npm run all` and CI.

| File | Run | What it proves |
|---|---|---|
| `dwca_roundtrip.py` | `npm run check` | our Darwin Core archive carries the outside archive's rows (in `sources/dwca/`) without loss |
| `conformance.py` + `fixtures/` | `npm run conformance` (also in `check`) | every validator rule still catches what it should and passes what it should (#65) |
| `grammar_conformance.py` + `grammar/` | `npm run grammar-conformance` (also in `check`) | the reference grammar evaluator and the L-Py export expand the shared conformance grammar (`grammar/conformance.json`, exported to consumers) to its expected module strings; the viewer runs the same file (#28, docs/GRAMMAR.md) |
| `linked_data.mjs` | `npm run linked-data-check` (also in `check`) | `dist/linked-data/lsys.jsonld` loads as RDF with a real JSON-LD processor (jsonld.js, dev dependency, safe mode, offline): nothing dropped, triple count equals what the JSON implies, predicates only from declared namespaces, every SKOS match and `dct:source` an http(s) IRI (#9) |
| `test_angles.py` | `npm run check` | `intake/angles.py` and `intake/landmarks.py` give known angles on synthetic shapes, and TPS round-trips (#22) |
| `lpy_run.py` | `npm run check:lpy` (root), with `openalea.lpy` installed from conda-forge (install line at the top of the file); **not** in `npm run all` or CI; without L-Py it says so and exits 2 | real L-Py derives the conformance grammar to `expected` at n=1..4, and every `dist/plant-modelling/*.lpy` to its derivation length module for module, parameters included, as the small reader in `grammar_conformance.py` does (#43) |
| `datapackage.py` | `npm run check:datapackage` (root); **not** in `npm run all` (needs the non-standard-library `frictionless` v5; install line at the top of the file; without it, says so and exits 2); CI installs it with pip and runs it in its own step after `npm run all` (#106) | `dist/analysis/datapackage.json` + `observations.csv` validate as a Frictionless Data Package, and a copy with a numeric column declared boolean is rejected |
| `images.py` | `npm run check:images` (root); **not** in `npm run all` or CI: needs the network and every image host, and downloads every measured image, so ask the owner first | each measured image's annotated rendition still has the SHA-256, byte size and pixel size recorded in `annotations.json`; reports ok, changed, missing or unfingerprinted per image; `--record` fills in new annotations' fingerprints (#49) |
| `context_check.py` | `npm run context-check` (root) | context files, the `CLAUDE.md` router and the docs index still match the repo (#64) |

## Conformance fixtures
`fixtures/<rule>/{pass,fail}/<name>.json`: `{"about", "patch", "error"}`. The patch is applied in memory to the committed canonical records; a fail fixture must produce an error containing `error`. Patch ops (`set`, `unset`, `copy`) are documented at the top of `conformance.py`. Every rule folder needs at least one pass and one fail. A new validator rule (in `intake/validate.py`) comes with its folder; the 36 rule names are the folder names. Fixtures whose `about` starts "#55" are the eight wrong claims from that issue.

## Contract with neighbours
Reads `canonical/`, `dist/` and `sources/dwca/`; `images.py` reads `sources/measurements/annotations.json` and, only with `--record`, adds missing fingerprints to it; imports `intake.validate.check`. Python checks use the standard library only; `linked_data.mjs` uses the `jsonld` dev dependency (installed by `npm install`/`npm ci`), so intake stays dependency-free. Context check reads only markdown and file sizes.

## Before changing
`docs/SCHEMA.md` (rules and their checks) and `intake/validate.py`.
