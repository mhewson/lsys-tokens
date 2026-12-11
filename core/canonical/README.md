# core/canonical/

The source of truth: every record, one file per kind (`structure.json`, `parameter.json`, `state.json`, …), sorted by id, plus `schema.json` (the record shape, part of the contract) and `manifest.json` (schema version and the version of every source). Committed and reviewed in diffs like code.

## Generated: don't edit, don't read in full
Everything here except `schema.json` is written by `npm run normalize` from `sources/`. To change a value, change its source (usually `sources/hand/`). To look at records, use a one-line script, e.g.

```
python3 -c "import json; [print(r['id'], r['status']) for r in json.load(open('core/canonical/parameter.json'))['records']]"
```

## Contract with neighbours
- Written only by `intake/`; read by `build/`, `check/` and the validator.
- Consumers get `schema.json` and `manifest.json` through package exports; a breaking change bumps `schemaVersion` (`intake/__main__.py`) and is checked by `apps/viewer`.
- No timestamps: rebuilding from unchanged sources gives identical files (CI checks).

## Before changing
`docs/SCHEMA.md` and `schema.json`. A new kind or field also needs the validator (`core/intake/README.md`) and probably targets (`core/build/README.md`).
