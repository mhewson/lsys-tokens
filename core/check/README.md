# core/check/

Tests, not a stage: nothing here writes `canonical/` or `dist/`. All run in `npm run all` and CI.

| File | Run | What it proves |
|---|---|---|
| `dwca_roundtrip.py` | `npm run check` | our Darwin Core archive carries the outside archive's rows (in `sources/dwca/`) without loss |
| `conformance.py` + `fixtures/` | `npm run conformance` (also in `check`) | every validator rule still catches what it should and passes what it should (#65) |
| `context_check.py` | `npm run context-check` (root) | context files, the `CLAUDE.md` router and the docs index still match the repo (#64) |

## Conformance fixtures
`fixtures/<rule>/{pass,fail}/<name>.json`: `{"about", "patch", "error"}`. The patch is applied in memory to the committed canonical records; a fail fixture must produce an error containing `error`. Patch ops (`set`, `unset`, `copy`) are documented at the top of `conformance.py`. Every rule folder needs at least one pass and one fail. A new validator rule (in `intake/validate.py`) comes with its folder; the 25 rule names are the folder names. Fixtures whose `about` starts "#55" are the eight wrong claims from that issue.

## Contract with neighbours
Reads `canonical/`, `dist/` and `sources/dwca/`; imports `intake.validate.check`. Context check reads only markdown and file sizes.

## Before changing
`docs/SCHEMA.md` (rules and their checks) and `intake/validate.py`.
