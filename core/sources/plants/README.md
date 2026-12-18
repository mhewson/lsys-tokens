# core/sources/plants/

One folder per taxon (`polystichum-munitum/plant.json`), hand-authored and always `unverified` (#181; design in `docs/PART-FIRST.md` sections 4 and 8). `intake/plants.py` turns each into a `plant` record.

A plant is a layer over parts. It holds **claims**, never numbers; the numbers stay in `../hand/lsystem.json` (and measured values in `../measurements/`).

| Key | Holds |
|---|---|
| `id`, `label`, `iss`, `authored`, `note` | identity and provenance; `id` is `plant.<folder>` |
| `root`, `parts` | the root part and every part the plant selects (null and `[]` until a taxon has parts: bracken and Douglas fir) |
| `fills` | `{prop: "part.<name>.<prop>", token: "<name under lsystem.<taxon>.>"}`, one per prop the plant sets. A prop with a default may be left out. A token fills at most one prop |
| `angles` | per angle token: `definition`, `structure`, optional `aliases` (an old name; the parameter keeps it in `context.aliases`) |
| `descriptors` | the botanical claims (named states) the validator checks against the grammar (docs/PART-FIRST.md 8a) |

## Contract with neighbours
Read by `intake/plants.py` and `intake/hand.py`. Refers to `part`, `quality`, `state` and `structure` records by id; the token names resolve against `lsystem.<taxon>.*` parameters.

## Before changing
`docs/PART-FIRST.md` sections 4 and 8a, `docs/SCHEMA.md` "Plants, bindings and two versions", then `npm run all`.
