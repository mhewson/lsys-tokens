# Canonical schema (v0.19)

Formal contract: [`core/canonical/schema.json`](../core/canonical/schema.json) (paths relative to `core/`). Every record has these fields:

| Field | Meaning |
|---|---|
| `id` | Dotted path, unique across canonical (`structure.leaf-rachis`). Also its address for references. |
| `label` | Human name. |
| `kind` | `structure`, `alias`, `field`, `taxon`, `occurrence`, `parameter`, `measurement`, `quality`, `state`, `environment`, `prediction`, `part`, `slot`, `plant`, `binding`. Decides which file it lives in. |
| `value` | The value. A string `{id}` is a **reference** to another record (DTCG reference syntax). |
| `type` | Value type: `ontology-term`, `alias`, `iri`, `gbif-taxon-key`, `dwc-occurrence`, `number`, `boolean`, `grammar`, `state` (a reference to a state record). |
| `definition` | Text definition, from the source where there is one. |
| `sources` | `[{system, id, iri}]`: where the value is defined externally. Optional `label`, and `match` (SKOS) when a record's sources match it differently. |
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
| `occurrence` | GBIF (a sample per taxon, plus each measured image's occurrence, #32), or an outside DwC-A (`sources/dwca/`, values copied unchanged, ids `occurrence.dwca-<code>-<coreid>`) | occurrenceID | `taxon` `{taxon.…}`, `dwc` (one value per Darwin Core field, including `license`, `rightsHolder`, `bibliographicCitation` as the source gave them, `""` if absent); DwC-A rows also `gbifTaxonKey` and `taxonMatch` `{by, name}` (the column that resolved the taxon) |
| `parameter` | `sources/hand/lsystem.json`; measured angles from `sources/measurements/` | number, grammar, or `{state.…}` (descriptors) | `taxon`, `quality` `{quality.…}`, `unit`, `structure` `{structure.…}`; when measured: `measurements` `[{measurement.…}]`, `aggregate`, `n`, `min`, `max`, `q1`/`q3`/`iqr` (from 5 images), `handEstimate`, `profile` (docs/PROFILES.md); descriptors: see below |
| `quality` | `sources/hand/qualities.json` | main ontology term (PATO, TO, FLOPO) or null | `unit`, `scale` (continuous, ordinal, nominal, constants, model parameter), `note`; each source keeps its own `match` |
| `state` | `sources/hand/qualities.json` `states` | what the validator checks: pinnation degree, laterals per node, apex continues (boolean), or degrees for a constant | `quality` `{quality.…}`, `scale`, `minimum` (value is a lower bound), `citation` (literature, not a SKOS match) |
| `measurement` | `sources/measurements/landmarks/` (one per image per annotator per quantity; docs/MEASUREMENT.md) | degrees, computed from the landmarks | `parameter` `{lsystem.…}`, `taxon`, `unit`, `quantity`, `protocol`, `image`, `rendition` (name, url, width, height, and the fingerprint `bytes`, `sha256`, `fingerprinted`, or `unfingerprinted`: why not), `landmarks`, `parts`, `uncertainty`, `counted`, `licence`, `rightsHolder`, `creator` (as GBIF gave them), `basisOfRecord`, `note`; `sources` = GBIF occurrence (its record is `occurrence.gbif-<key>`) + image IRI; `iss` = who measured, `iat` = when |
| `environment` | `sources/environment/` (SoilGrids 2.0 and Open-Meteo CMIP6 point queries at each measured occurrence, #33) | number: a grid-cell value (30-year normal or soil layer mean) | `variable`, `unit`, `dataset`, `resolution`, `scope` (always `grid-cell`), `licence`, `occurrence` `{occurrence.gbif-…}`, `measurements` `[{measurement.…}]` (its occurrence's), `coordinates`, `coordinateUncertaintyInMeters`, `unitTerm`; climate: `model`, `period`, `cell` (lat, lon of the model cell), `cellElevation`; soil: `depth`. `sources`: GBIF occurrence + query URL; `iss`/`iat`: the dataset's issuer/version |
| `prediction` | `sources/hand/models.json`, computed by `intake/models.py` (#72) | degrees: a published model's output | `model` `{id, citation, equation, fit, scope}`, `inputs` `{name: {value, unit, source}}`, `unit`, `parameter` `{lsystem.…}`; `sources` = the paper; always `unverified`, never a parameter's value (0036) |
| `part` | `sources/parts/<name>/` (#54) | its one PO id, or null | `role`, `partVersion`, `structure`, `includes`, `props`, `variants`; `unverified` |
| `slot` | same folder; `part.<name>.slot.<slot>` | null | `part`, `accepts`, `min`, `max`, `arrangement` |

## L-system parameters
Per species: `axiom`, `rules`, `iterations`, `shrink`, `widthRatio`, one `angle.<name>` per angle, and `turns` (from `sources/bindings/`), each turn symbol bound to an angle:

```json
"<": {"angle": "{lsystem.polystichum-munitum.angle.crown-azimuth}", "sign": 1}
```
An unbound turn symbol is rejected.

Since v0.6 (#28) rules can be **parametric**: a rule is either a plain successor string (no parameters, as before) or `{"params": [...], "cases": [{"condition"?, "successor"}]}`, and expressions in conditions and arguments use a small language whose numbers are tokens (`{lsystem.….iterations}`), not literals. Shape, language, rules and conformance grammar: [GRAMMAR.md](GRAMMAR.md).

## Measured parameters
A measurement's value is computed from its `context.landmarks` (docs/MEASUREMENT.md); the validator recomputes it and `context.parts`. A measured parameter lists its counted measurements in `context.measurements` (each points back with `context.parameter`) and carries the aggregate: the median of per-image medians, with its spread: `n`, `min`, `max` (of the per-image medians) and, from 5 images, `q1`, `q3`, `iqr` (v0.7, #40). It is `active` only from 5 counted images; below that `unverified`, aggregate in `context.measuredMedian`. The validator checks that, that every image is CC0 or CC BY 4.0, and (#48, #88) that `licence` is an IRI and a `rightsHolder` or `creator` is named (or `"unknown"` with a `note`). An active value's replaced hand estimate is `context.handEstimate`.

Every measurement carries `context.uncertainty` `{value, unit, method, note?}` (v0.7, #40). The one method, `half-iqr-of-parts`, is half the IQR of `context.parts` (the frond gaps or pinna angles the value is the median of); the validator recomputes it. Protocol 1 records had none, so it was estimated afterwards and says so in `note`.

**How much to trust a parameter (#116, decision 0058).** A parameter carries `n` and spread only when it has `context.measurements`; the validator rejects them on a hand-set one. `tables` derives, per parameter, `basis` (measured, provisional, hand-set), `n` (0 for hand-set), `uncertainty` (half the IQR of per-image medians, from 5 images) and `uncertainty_method` (`none: n=0` when there is nothing to state); per prediction, `basis` predicted and the model's residual SE.

## Alias layer
Our name → source term, in order: PO term name; PO EXACT synonym (`active`, `skos:exactMatch`); hand mapping in `sources/hand/aliases.json` (`unverified`, match type and reasoning recorded). A hand alias may name something with no symbol of its own (frond, pinna, pinnule, needle): it must point at an existing structure, which lists it in `context.aliases`.

## Qualities, states and descriptors (v0.5, #55)
A **quality** is a species-neutral property (insertion angle, leaf dissection, divergence angle). Numeric parameters point at theirs with `context.quality`. Some qualities have **states**, the shared values of the semantic layer: an ordered scale (dissection: simple 0, pinnate 1, bipinnate 2, tripinnate 3), a nominal one (arrangement: alternate, opposite, whorled, spiral; branching mode: monopodial, sympodial) or a set of constants (divergence angle: distichous 180°, decussate 90°, golden 137.5°). Each state cites an ontology term.

A **descriptor** is a parameter `lsystem.<species>.descriptor.<name>` whose value is a state reference: what the plant is claimed to be. Context: `quality`, `rule` (or `rules`) and `lateral` (grammar symbols the claim is about), `structure`, optional `divergence` (a divergence-angle state), and `drawnAs` + `note` when a 2D grammar can only draw a stand-in. The validator checks the grammar against what it draws:

| Quality | Check |
|---|---|
| dissection | levels of lateral-bearing axes below `rule` = the state's degree |
| lateral arrangement | `lateral`s per node on `rule` (nodes split at `F`) = the state's value (whorled: at least 3); an opposite pair turns to both sides |
| divergence 180° (distichous) | successive laterals turn to alternating sides; any other constant needs a `note`, since 2D can't draw it |
| branching mode | each listed rule ends by rewriting its own apex (monopodial) or doesn't (sympodial) |
| any | `drawnAs` differing from the claim needs `context.note`; a state must belong to the descriptor's quality |

## Environment covariates (#33)
One `environment` record per measured occurrence × variable: annual mean temperature and precipitation (1991–2020 CMIP6 normals, Open-Meteo, 10 km) and soil pH in water, 0–30 cm (SoilGrids 2.0, 250 m). They describe the grid cell, not the site: the validator requires `scope: grid-cell`, `dataset`, `resolution`, `licence` and `unit`, and `context.measurements` of the same GBIF occurrence. A variable a dataset lacks (SoilGrids masks urban and water) has no record. See 0033.

## Parts, slots, plants (0063, 0064)
Rules: `intake/parts.py`, `plants.py`; fixtures `part-*`, `slot-accepts`, `plant-*`. No value in a prop or plant. `plant` context: `taxon`, `root`, `parts`, `fills`, `claims`; `binding`: `target`, `turnPairs`, `plants`.
