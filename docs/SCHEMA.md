# Canonical schema (v0.12)

Formal contract: [`core/canonical/schema.json`](../core/canonical/schema.json) (paths below are relative to `core/`). Every record, whatever its kind, has the same fields:

| Field | Meaning |
|---|---|
| `id` | Dotted path, unique across canonical (`structure.leaf-rachis`). Also its address for references. |
| `label` | Human name. |
| `kind` | `structure`, `alias`, `field`, `taxon`, `occurrence`, `parameter`, `measurement`, `quality`, `state`, `environment`, `prediction`. Decides which file it lives in. |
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
| `occurrence` | GBIF (a sample per taxon, plus every occurrence a measured image belongs to, from the measurement snapshots, #32), or an outside DwC-A (`sources/dwca/`, values copied unchanged, ids `occurrence.dwca-<code>-<coreid>`) | occurrenceID | `taxon` `{taxon.…}`, `dwc` (one value per Darwin Core field, including `license`, `rightsHolder`, `bibliographicCitation` as the source gave them, `""` when absent); DwC-A rows also `gbifTaxonKey` (GBIF backbone key of the resolved species) and `taxonMatch` `{by, name}` (which archive column resolved the taxon: `acceptedNameUsage`, or `scientificName` when no accepted name is given) |
| `parameter` | `sources/hand/lsystem.json`; measured angles from `sources/measurements/` | number, grammar, or `{state.…}` (descriptors) | `taxon`, `quality` `{quality.…}`, `unit`, `structure` `{structure.…}`; when measured: `measurements` `[{measurement.…}]`, `aggregate`, `n`, `min`, `max`, `q1`/`q3`/`iqr` (from 5 images), `handEstimate`; descriptors: see below |
| `quality` | `sources/hand/qualities.json` | main ontology term (PATO, TO, FLOPO) or null | `unit`, `scale` (continuous, ordinal, nominal, constants, model parameter), `note`; each source keeps its own `match` |
| `state` | `sources/hand/qualities.json` `states` | what the validator checks: pinnation degree, laterals per node, apex continues (boolean), or degrees for a constant | `quality` `{quality.…}`, `scale`, `minimum` (value is a lower bound), `citation` (literature, not a SKOS match) |
| `measurement` | `sources/measurements/landmarks/` (one per image per annotator per quantity; docs/MEASUREMENT.md) | degrees, computed from the landmarks | `parameter` `{lsystem.…}`, `taxon`, `unit`, `quantity`, `protocol`, `image`, `rendition` (name, url, width, height, and the fingerprint `bytes`, `sha256`, `fingerprinted`, or `unfingerprinted`: why not), `landmarks`, `parts`, `uncertainty`, `counted`, `licence`, `rightsHolder`, `basisOfRecord`, `note`; `sources` = GBIF occurrence (its record is `occurrence.gbif-<key>`) + image IRI; `iss` = who measured, `iat` = when |
| `environment` | `sources/environment/` (point queries to SoilGrids 2.0 and Open-Meteo's CMIP6 climate API at each measured occurrence's coordinates, #33) | number: a grid-cell value (30-year normal, or a soil layer mean) | `variable`, `unit`, `dataset`, `resolution`, `scope` (always `grid-cell`), `licence`, `gbifOccurrence`, `measurements` `[{measurement.…}]` (the measurements of that occurrence), `coordinates`, `coordinateUncertaintyInMeters`; climate adds `model`, `period`, `cell` (lat, lon of the model cell), `cellElevation`; soil adds `depth`. `sources` = GBIF occurrence + the query URL; `iss` = the dataset's issuer, `iat` = its version |
| `prediction` | `sources/hand/models.json`, computed by `intake/models.py` (#72) | degrees: a published model's output | `model` `{id, citation, equation, fit, scope}`, `inputs` `{name: {value, unit, source}}`, `unit`, `parameter` `{lsystem.…}`; `sources` = the paper; always `unverified`, never a parameter's value (0036) |

## L-system parameters
Per species: `axiom`, `rules`, `iterations`, `shrink`, one `angle.<structure>` per structure the plant turns at, and `turns`, which binds each turn symbol to an angle by reference:

```json
"<": {"angle": "{lsystem.polystichum-munitum.angle.frond-spread}", "sign": 1}
```
The validator rejects a grammar that uses a turn symbol with no binding.

Since v0.6 (#28) rules can be **parametric**: a rule is either a plain successor string (no parameters, as before) or `{"params": [...], "cases": [{"condition"?, "successor"}]}`, and expressions in conditions and arguments use a small language whose numbers are tokens (`{lsystem.….iterations}`), not literals. Shape, language, validator rules and the conformance grammar every evaluator must reproduce: [GRAMMAR.md](GRAMMAR.md).

## Measured parameters
A measurement's value is computed from its landmarks (`context.landmarks`, protocol in docs/MEASUREMENT.md); the validator recomputes it and its `context.parts` and rejects a mismatch. A measured parameter lists its counted measurements in `context.measurements` (each points back with `context.parameter`), and carries the aggregate: the median of per-image medians, with its spread: `n`, `min`, `max` (of the per-image medians) and, from 5 images, `q1`, `q3`, `iqr` (since v0.7, #40; quartiles of fewer images say little). It is `active` only from 5 counted images; below that it stays `unverified`, with the aggregate in `context.measuredMedian`. The validator checks all of that, that every measured image is CC0 or CC BY 4.0, and (#48) that its `licence` is an IRI and its `rightsHolder` is non-empty, or `"unknown"` with a `note` saying why, so the `credits` target can credit it. The hand estimate an active value replaced is kept as `context.handEstimate`.

Every measurement carries `context.uncertainty` `{value, unit, method, note?}` (v0.7, #40): `unit` is the record's, `method` names how it was estimated. The one method so far, `half-iqr-of-parts`, is half the interquartile range of `context.parts` (the frond gaps or pinna angles the value is the median of); the validator recomputes it. Protocol 1 annotations recorded no uncertainty, so theirs was estimated afterwards from the stored landmarks and says so in `note`.

## Alias layer
Our name → source term, tried in order: PO term name; PO EXACT synonym (`active`, `skos:exactMatch`); hand mapping in `sources/hand/aliases.json` (`unverified`, match type and reasoning recorded). A hand alias can also name something with no L-system symbol of its own (frond, pinna, pinnule, needle): it must point at an existing structure, which lists it in `context.aliases`.

## Qualities, states and descriptors (v0.5, #55)
A **quality** is a species-neutral property (insertion angle, leaf dissection, phyllotactic divergence angle). Numeric parameters point at theirs with `context.quality`. Some qualities have **states**, the shared values of the semantic layer: an ordered scale (dissection: simple 0, pinnate 1, bipinnate 2, tripinnate 3), a nominal one (arrangement: alternate, opposite, whorled, spiral; branching mode: monopodial, sympodial) or a set of constants (divergence angle: distichous 180°, decussate 90°, golden 137.5°). Each state cites an ontology term.

A **descriptor** is a parameter `lsystem.<species>.descriptor.<name>` whose value is a state reference: what the plant is claimed to be. Context: `quality`, `rule` (or `rules`) and `lateral` (grammar symbols the claim is about), `structure`, optional `divergence` (a divergence-angle state), and `drawnAs` + `note` when a 2D grammar can only draw a stand-in. The validator checks the grammar against what it draws:

| Quality | Check |
|---|---|
| dissection | levels of lateral-bearing axes below `rule` = the state's degree |
| lateral arrangement | `lateral`s per node on `rule` (nodes split at `F`) = the state's value (whorled: at least 3); an opposite pair turns to both sides |
| divergence 180° (distichous) | successive laterals turn to alternating sides; any other constant needs a `note`, since 2D can't draw it |
| branching mode | each listed rule ends by rewriting its own apex (monopodial) or doesn't (sympodial) |
| any | `drawnAs` differing from the claim needs `context.note`; a state must belong to the descriptor's quality |

## Environment covariates (#33)
One `environment` record per measured occurrence × variable: annual mean temperature and annual precipitation (1991–2020 normals of one CMIP6 model, downscaled by Open-Meteo to 10 km) and soil pH in water, 0–30 cm (SoilGrids 2.0, 250 m). They describe the grid cell the occurrence falls in, not the site: the validator requires `scope: grid-cell`, `dataset`, `resolution`, `licence` and `unit`, and that `context.measurements` are measurement records of the same GBIF occurrence. A variable a dataset has no value for (SoilGrids masks urban and water cells) has no record; nothing is filled in. Why one model and modelled rather than station climate: docs/DECISIONS.md 0033.

## Conformance fixtures (#65)
Every validator rule has committed pass and fail fixtures in `core/check/fixtures/<rule>/`, run by `npm run conformance` (part of `npm run all` and CI): format and patch ops in `core/check/README.md` and the top of `core/check/conformance.py`. A new rule needs its folder in the same change. Fixtures whose `about` starts with "#55" are that issue's eight wrong claims.
