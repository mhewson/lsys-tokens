# core/sources/bindings/

One file per output target that needs symbols, hand-authored and always `unverified` (#181). Today only `lsystem.json`. `intake/plants.py` turns it into a `binding` record; `intake/hand.py` builds each plant's `lsystem.<taxon>.turns` parameter from it.

| Key | Holds |
|---|---|
| `turnPairs` | each turn symbol's mirror (`+` / `-`, `<` / `>`) |
| `plants.<taxon>.turns` | turn symbol → angle token name under `lsystem.<taxon>.angle.*` |
| `plants.<taxon>.symbols` | part → the grammar symbol that draws it (only for plants that have parts); the validator checks the part is selected and the symbol appears in the grammar |

Everything here exists only because the target is an L-system string. Parts and plants never mention a symbol.

## Contract with neighbours
Read by `intake/plants.py` and `intake/hand.py`. Refers to parts by id and to angle tokens by name.

## Before changing
`docs/PART-FIRST.md` section 8 (Independent), `docs/GRAMMAR.md` (turns), then `npm run all`.
