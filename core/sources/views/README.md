# core/sources/views/

Views (#182; `docs/PART-FIRST.md` 9a): one JSON file per consumer, hand-authored, always `unverified`. `intake/examples.py` turns each into a `view` record; a target reads the record and renders what it selects, so a view stores selectors, never a value.

| Key | Holds |
|---|---|
| `id`, `label`, `note`, `iss`, `iat` | identity and provenance; `id` is `view.<name>` |
| `consumer`, `persona`, `format` | who reads it (persona numbers in `docs/PERSONAS.md`) and in what format |
| `kinds`, `sections`, `fields` | which records, which sections and which fields of each entry. `status` and `provenance` must stay in `fields` (decision 0040; rule `view-fields`) |

Only `glossary.json` exists; the `glossary` target is built from it and its output is identical to the hand-written one. The field-botanist view is a later issue.

## Contract with neighbours
Read only by `intake/examples.py`; read by targets through `canonical/view.json`.

## Before changing
`docs/PART-FIRST.md` section 9a, then `npm run all`.
