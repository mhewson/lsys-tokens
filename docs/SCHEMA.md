# Canonical schema (v0.4)

Formal contract: [`core/canonical/schema.json`](../core/canonical/schema.json) (paths below are relative to `core/`). Every record, whatever its kind, has the same fields:

| Field | Meaning |
|---|---|
| `id` | Dotted path, unique across canonical (`structure.leaf-rachis`). Also its address for references. |
| `label` | Human name. |
| `kind` | `structure`, `alias`, `field`, `taxon`, `occurrence`, `parameter`, `measurement`. Decides which file it lives in. |
| `value` | The value. A string `{id}` is a **reference** to another record (DTCG reference syntax). |
| `type` | Value type: `ontology-term`, `alias`, `iri`, `gbif-taxon-key`, `dwc-occurrence`, `number`, `grammar`. |
| `definition` | Text definition, from the source where there is one. |
| `sources` | `[{system, id, iri}]`: where the value is defined externally. |
| `provenance` | `iss` who issued it, `iat` when they issued it (release/version/date), `retrieved` when we took the snapshot (`null` = unknown or hand-authored). Borrowed from JWT. |
| `status` | `active` (from a public source, or derived from measurement records), `unverified` (hand estimate or judgement call), `deprecated`. |
| `context` | Kind-specific extras. Borrowed from OpenFeature's evaluation context. |

## Kinds
| Kind | From | `value` | Notable `context` |
|---|---|---|---|
| `structure` | Plant Ontology | PO id (`PO:0020055`) | `lsystemSymbol`, `aliases` |
| `alias` | PO synonym or `sources/hand/aliases.json` | `{structure.…}` | `match` (SKOS), `via`, `target` |
| `field` | Darwin Core term list | term IRI | `column` (export order) |
| `taxon` | GBIF | GBIF taxon key | `family`, `rank`, `occurrencesInWashington` |
| `occurrence` | GBIF, or an outside DwC-A (`sources/dwca/`, values copied unchanged, ids `occurrence.dwca-<code>-<coreid>`) | occurrenceID | `taxon` `{taxon.…}`, `dwc` (one value per Darwin Core field) |
| `parameter` | `sources/hand/lsystem.json`; measured angles from `sources/measurements/` | number or grammar | `taxon`, `unit`, `structure` `{structure.…}`; when measured: `measurements` `[{measurement.…}]`, `aggregate`, `n`, `handEstimate` |
| `measurement` | `sources/measurements/measurements.json` (one per image measured) | degrees | `parameter` `{lsystem.…}`, `taxon`, `unit`, `licence`, `rightsHolder`, `basisOfRecord`, `points`, `note`; `sources` = GBIF occurrence + image IRI; `iss` = who measured, `iat` = when |

## L-system parameters
Per species: `axiom`, `rules`, `iterations`, `shrink`, one `angle.<structure>` per structure the plant turns at, and `turns`, which binds each turn symbol to an angle by reference:

```json
"<": {"angle": "{lsystem.polystichum-munitum.angle.frond-spread}", "sign": 1}
```
The validator rejects a grammar that uses a turn symbol with no binding.

## Measured parameters
A parameter is `active` only when measurement records exist for it: its value is the median of their values (one decimal), `context.measurements` lists them by reference, and each points back with `context.parameter`. The validator checks all of that, and that every measured image is CC0 or CC BY 4.0. Hand values stay `unverified`; the hand estimate a measurement replaced is kept as `context.handEstimate`.

## Alias layer
Our name → source term, tried in order: PO term name; PO EXACT synonym (`active`, `skos:exactMatch`); hand mapping in `sources/hand/aliases.json` (`unverified`, match type and reasoning recorded). A hand alias can also name something with no L-system symbol of its own (frond, pinna, pinnule, needle): it must point at an existing structure, which lists it in `context.aliases`.
