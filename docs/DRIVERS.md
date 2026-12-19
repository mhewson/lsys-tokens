# Drivers of plant development: design note (#146, #161)

**Status:** design only. Nothing here changes `core/`, the schema or any output; every shape below is a proposal in decision 0068. Datasets are named, not fetched; the licences named are for checking before use, not a clearance. Written for the owner's aim: model what drives outcome (form, size, growth) and treat the plant as a whole system (aerial form, roots, soil, soil biota and what passes between them), not as a set of leaf-level descriptions.

## 1. Short answer
- **What exists:** two drivers, both as `environment` records: climate (annual mean temperature and precipitation, one CMIP6 model) and soil pH 0 to 30 cm (SoilGrids 2.0), each a grid-cell value at a measured occurrence (decision 0033). 27 records for 42 occurrences. Only the sword fern has measured parameters (16 and 12 images); bracken and Douglas-fir have none. Nothing links any driver to a parameter.
- **What to add, in order:** a `driver` kind for climate, soil, nutrient, competition, life-stage and management values; an `interaction` kind for plant and partner taxa (pests, fungi, bacteria); and a way for a parameter or prediction to say which drivers it depends on. All three are proposals (section 5).
- **What the data cannot do:** support a growth, rhizosphere or nutrient model. About three dozen herbarium and field photographs of one species give, at best, a weak association with a stated uncertainty (section 6).

## 2. Scope: the whole system
A record says which part of the system it describes: `aerial`, `root`, `soil` or `biotic partner`. Today only aerial form is measured. Roots are **structures** (#54), so they can be measured and drawn later; drivers act on structures and are not themselves structures. Of #161's eight points:

| # | Point | Here |
|---|---|---|
| 1 | Say which part a record describes | Accepted: a `part of system` field on `driver` and `interaction` |
| 2 | Roots as structures | Accepted, deferred: needs a root measurement protocol, not started |
| 3 | Soil biota as taxon-level interactions | Accepted: the `interaction` kind (section 5) |
| 4 | Exudate profiles as taxon traits with an evidence class | Changed: a `driver` with `evidence: literature` at family or species level; no per-plant exudate measurements |
| 5 | Network edges, many to many | Accepted: one `interaction` per citation, never a single "the" partner |
| 6 | Environment covariates with scale stated | Accepted: `scope` on every record |
| 7 | Management and inputs as drivers | Deferred: hypotheses only until a dataset exists |
| 8 | Honest limits | Section 6 |
The analogy to context-sensitive rules (`docs/GRAMMAR-CONTEXT.md`: a rule that reads its neighbours) is a design idea, not a result; a driver would be read by a rule only after a decision on the grammar side.

## 3. Driver classes
Evidence class says how a value was obtained and is never blurred: **measurement** (taken at that individual or site), **layer estimate** (read from a gridded or modelled product, so scope `grid-cell`), **literature** (from a cited study, stated at the scale that study worked at), **assumption** (hand-set, `unverified`).

| Class | What | Scale | Possible source | Evidence we could hold | Now? |
|---|---|---|---|---|---|
| climate | temperature, precipitation, season length | grid cell | Open-Meteo CMIP6 (held, CC BY 4.0 per decision 0033) | layer estimate | yes, more variables = #147 |
| soil | pH, organic carbon, texture, cation exchange | grid cell, depth layer | SoilGrids 2.0 point queries (held for pH) | layer estimate | yes, more layers = #148 (asks the owner: new variables) |
| nutrient | available N, P, K; uptake and use | site, individual | site soil tests; no open point source named | measurement or assumption | wait: no data (#148, #149) |
| biotic | pests, herbivores, pathogens, mycorrhiza, endophytes, bacteria | taxon pair | GloBI, USDA Fungus-Host database, FUNGuild, UNITE (licences to check) | literature | partly: citations by hand (#150) |
| competition | neighbour density, shading | stand, individual | none for specimens; GBIF and iNaturalist records do not give neighbours | assumption | wait (#151) |
| life stage | seedling to senescent, season | individual, date | iNaturalist annotations and photos we already hold; USA-NPN or NEON phenology (licences to check) | measurement (by looking at the photo) | yes, as an annotation on existing occurrences (#152) |
| management | fertiliser, inoculation, rotation | site | none | assumption | wait |

## 4. Status and the "never a site measurement" rule
Decision 0033 holds: a coarse value never passes as a site measurement. Carried over unchanged:
- A **layer estimate** keeps `scope: grid-cell`, dataset, resolution and licence; the validator already refuses one without them. `active`, because it comes from a public source.
- A **literature** value keeps its citation in `sources`, names the taxa the study worked on, and says whether it is stated at species, genus or family level. `active` as a claim from a source; a family-level claim about a species is flagged `inferred`, the weakest class.
- An **assumption** is `unverified` with provenance, as every hand-set value is.
- A model output (a prediction) stays `unverified` and never `active` (decision for #72).

## 5. Proposed shapes (decision 0068; no schema bump now)
1. **`driver` kind, not an extension of `environment`.** `environment` is tied to one occurrence and a grid cell. Competition, life stage and management are not grid-cell values, and forcing them in would loosen the rule that protects the first two. Fields: `class`, `part` (aerial, root, soil, biotic), `variable`, `value`, `unit`, `scope` (grid-cell, site, individual, stand, taxon, family), `evidence`, `subject` (an occurrence, a taxon or a plant), plus `sources`. Existing `environment` records stay as they are and are shown as `class: climate` or `soil` by a view, so nothing is migrated.
2. **`interaction` kind** for biotic edges: plant taxon, partner taxon, role (mutualist, pathogen, herbivore, associate), effect (direction, stated as the source states it), `scope`, and a citation. Many records per plant; none says "the" partner.
3. **`dependsOn` in a parameter's or prediction's context:** a list of `{driver, relation, evidence}` where `relation` is `reaction-norm`, `constraint` or `context-rule` and `evidence` is `association` or `model`. It declares the claim; it does not compute anything.
4. **Rejected for now:** a single `driver` kind that also holds interactions (an edge has two ends and a citation; a value has one subject and a unit).

## 6. What the data can and cannot support
- **Can:** record a covariate beside each measured occurrence with its scale; say which parameter a covariate might bear on; hold literature claims with an evidence class; show, per taxon, which drivers have any record at all (a report, as in `dist/reports/`).
- **Cannot:** a causal or predictive model. Reasons: one measured species; a few dozen photographs; one climate model at 10 to 20 km; soil and climate read at the occurrence's coordinates, not the plant's roots; photographs taken in whatever season and at whatever life stage the observer chose, so stage is confounded with everything else; unknown neighbours. A correlation across these is a hypothesis, to be stated with its n and its spread (decision 0025).
- **Reaction norms (#147)** therefore wait for a stated minimum: a count of occurrences per taxon and per variable below which the repo reports "no association tested", rather than a slope. The number is the owner's to set; the issue asks.

## 7. Source check carried from #161 (checked 2026-12-16)
Verified in public sources: a Nature paper on fungal-bacterial cooperation under nitrogen limitation exists (s41586-026-11358-x) with press coverage; the fungal timetree (Nature Ecology & Evolution, 2025, DOI 10.1038/s41559-025-02851-z); inoculant establishment failures in one study (Faye et al. 2013, via PeerJ 11119: 9 of 12 products in sterile soil, 5 of 12 in non-sterile); legume flavonoid and maize benzoxazinoid exudation (review at PMC9421461).
**Still unverified, and not to be copied into any record:** that the fungus is a non-mycorrhizal endophyte and what the bacteria do (the Nature page was not readable then); "10% to 40% of photosynthetic carbon" exuded; "85% of inoculants fail" (the nearest checked figure is 9 of 12 in one study); family-level generalisations (Brassicaceae, Poaceae); the cophylogeny and weathering claims; the table mapping soil biology to this repo, which is an analogy. The pasted summary is not a source.

## 8. Open questions for the owner
1. The minimum n before a reaction norm is reported (section 6).
2. May #148 add SoilGrids variables beyond pH (the approval of decision 0033 names pH layers)?
3. Life stage (#152): code it from the photos we already hold, or wait for the purpose-made photos of #156?
4. Is `driver` plus `interaction` the right split, or should interactions wait for the first citation set?

Answered 2026-12-19 (owner accepted the defaults, to be revised later): (1) minimum n is 10, below it a result is labelled exploratory and reported as a count; (2) no SoilGrids variables beyond pH until the owner names them; (3) life stage waits for the purpose-made photos of #156; (4) the `driver` and `interaction` split stands. First use of (1): DRIVER-TEST.md.
