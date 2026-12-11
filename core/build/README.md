# core/build/

Node: canonical → `dist/`. `build.mjs` loads `canonical/`, runs each target in `TARGETS`, and writes `dist/README.md` from the targets' own descriptions. Not intake, and not a consumer.

| File | What |
|---|---|
| `build.mjs` | loader and target list |
| `targets/<id>.mjs` | one output each: `{id, audience, formats, run(ctx)}`, writing into `dist/<id>/` |
| `lib.mjs` | shared helpers (reference resolution, CSV, file writing) |
| `vocab.mjs` | vocabulary entries shared by `glossary` and `linked-data` |

## Contract with neighbours
Reads only `canonical/`, never `sources/` or `intake/`. Output must be deterministic (no timestamps, stable order). Every output keeps `status` and provenance in whatever form its format allows. No platform is the default (`docs/DECISIONS.md` 0005).

## Before changing
`docs/TARGETS.md` (Adding a target), `build.mjs`, and one existing target as a model. Then `npm run all`; commit the `dist/` diff.

## Don't read
`core/dist/` in full; its `README.md` says what's there.
