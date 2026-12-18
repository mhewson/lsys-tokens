# core/sources/parts/

Parts of a plant (`part.crown`, `part.frond`, `part.pinna`, …), one folder per part, hand-authored and always `unverified` (#54 part 2a; design in `docs/PART-FIRST.md`). `intake/parts.py` turns them into `part` and `slot` records.

| File | Holds |
|---|---|
| `part.json` | id (`part.<folder>`), label, `partVersion`, role, definition, `ontology` (one structure and a SKOS match, or none), `includes` |
| `api.json` | `props`: each typed by a shared quality; a state prop lists its enum. No numbers: values come from a plant (2b) |
| `slots.json` | places that hold other parts: `accepts`, `min`, `max` |
| `variants.json` | prop configuration → slots switched on or off |

`_template/` is a valid start for a new part. Plants live in `../plants/` and bindings in `../bindings/` (2b); examples (2c) are not here yet.

## Contract with neighbours
Read only by `intake/parts.py`; refers to `structure`, `quality` and `state` records by id, so a quality change touches one file.

## Before changing
`docs/PART-FIRST.md` sections 3 to 5 and 8a (naming), then `npm run all`.
