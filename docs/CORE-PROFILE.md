# Core meta-model and botany profile: audit and split plan (#66)

**Status:** audit and plan only; nothing moves. #66 says "large: confirm scope with the owner, split into several PRs". This is the scope to confirm. The acceptance of #66 stands for every PR in the plan: `dist/` byte-identical (or each difference listed), the conformance fixtures unchanged, a decision, a schema bump where the schema changes.

## 1. Short answer
The repo already contains the meta-model of `docs/VISION.md` (thing, quality, state, claim, evidence, check, match, target), but nothing says which part is general and which is botany, so botany leaks into the schema, the validator and the folder names. The split is mostly **labelling and moving**, not redesign, if it is done in this order: tag everything first (no behaviour change), then move checks, then the kind list, then folders, then add a gate. Five PRs after this one (section 5). Whether the meta-model is general enough for a second field is the experiment of #67; this plan does not test it.

## 2. Audit by record kind (17 kinds, counts from the committed canonical)
| Kind | Role in the meta-model | Botany-specific part |
|---|---|---|
| `structure` | thing | PO terms, `lsystemSymbol` |
| `alias`, `field` | match (our name to a source term); field list | `field` is the Darwin Core term list |
| `taxon`, `occurrence` | thing; evidence (a specimen record) | GBIF keys, Darwin Core |
| `quality`, `state` | quality, state | ontology sources are PATO, TO, FLOPO; the states (dissection, arrangement) are botany |
| `parameter` | claim (a value for a thing) | grammar and angle tokens; also holds descriptors |
| `measurement`, `environment`, `prediction` | evidence | landmarks and angles; grid-cell covariates; models of angles |
| `part`, `slot`, `plant`, `binding` | composition of things; a plant is a layer of claims; a binding is target-only | parts map to PO; bindings hold L-system symbols |
| `example`, `view` | example of a thing; selectors for a consumer | none |
So seven kinds (`quality`, `state`, `alias`, `part`, `slot`, `example`, `view`) are general in shape, and the rest are general in role but botanical in content. The `claim` of #66's proposal is today split between `parameter` (a value) and the descriptor form of it (a state); that is the FRBR question of #66 point 4, left to a later decision.

## 3. Audit by rule, module and target
- **Validator rules** (64 fixture folders): 25 are about record shape, references and composition (`duplicate-id`, `references-resolve`, `status-enum`, `part-*`, `plant-*`, `example-*`, `view-fields`, …); 19 are about evidence handling (`measurement-*`, `environment-*`, `prediction-*`, `active-*`, `profile`), general in mechanism and botanical in protocol; 20 are L-system or botany (`grammar-*`, `module-arity`, `turns-bound`, `rule-exists`, `dissection`, `distichous`, `divergence-*`, `drawn-as*`, `lateral-*`, `branching-mode`, …). In `validate.py` 38 of 250 lines mention taxon, plant, grammar or angle terms; `plants.py` 42 of 115.
- **Intake modules:** general: `common`, `validate` (mostly), `models`, `predictions`, `parts`, `examples`. Botany: `po`, `dwc`, `dwca`, `gbif`, `angles`, `landmarks`, `measurements`, `grammar`, `profiles`, `hand`, `plants`, `environment` (covariates at an occurrence).
- **Targets:** general: `tables`, `reports`, `glossary`, `linked-data`, `design-tokens`, `part-pages`. Botany: `darwin-core`, `plant-modelling` (L-Py), `typescript` (angles), `analysis`, `credits` (image rights of specimens).
- **Folder names:** `core/` holds both. `core/sources/` has `po`, `dwc`, `gbif` beside `hand`. The package `@lsys-tokens/core` is the contract consumers use, so a folder move must keep its exports.

## 4. Where botany leaks into what should be general
1. `canonical/schema.json` lists every kind in one enum, and `value` types include `gbif-taxon-key`, `dwc-occurrence` and `grammar`.
2. `validate.py` imports the grammar and the L-system checks, so the check runner cannot run without botany.
3. The word **profile** is taken: `docs/PROFILES.md` (#24) means a parameter's profile along an organ. #66 and VISION use it for a field's profile. One name cannot mean both (finding, section 7).
4. Only 2 of 36 lines of `schema.json` and 2 of 79 lines of `lib.mjs` mention botany, so the schema and the build helpers are already close to neutral. That is the cheapest part.

## 5. Proposed PRs, each with `dist/` byte-identical and fixtures unchanged
1. **Tag, no move.** A data file `core/profiles.json` assigns every kind, rule, intake module and target to `core` or `botany`, and a check in `npm run all` fails if something is untagged. No behaviour change.
2. **Checks behind a registry.** The 20 botany rules and the grammar import move out of `validate.py` into a botany checks module; the runner loads checks through the tag file. Fixtures untouched.
3. **Kinds by profile.** `schema.json` holds the core kinds; the botany profile declares its own. Schema bump, new decision.
4. **Folders.** `core/sources`, `intake` and `build/targets` botany parts move under `profiles/botany/`; the package exports stay identical.
5. **Gate.** A script in `npm run all` fails if a core file contains a botany name (a list kept in the tag file). It runs inside `npm run all`, which CI already runs, so no workflow change is needed.
Not in the plan: a second profile (#67), FRBR work and instance (a decision first), the `part` and `slot` question of #66 point 5 (they are general in shape, mapped to PO in content; PR 3 decides).

## 6. Decisions for the owner
1. Approve the five-PR order, or change it.
2. Rename one of the two uses of "profile". Suggested: keep it for the field profile (as VISION says) and rename #24's to **position profile** in the docs and `context.positionProfile` (a schema change, so folded into PR 3).
3. Is FRBR's work and instance split in scope of #66, or a decision for later? Suggested: later.

## 7. Findings for FINDINGS.md
A neutral core is cheapest to define by labelling, and the schema and build helpers were already neutral; the leaks are in the validator and the folder names. The project had named two different things "profile" without noticing, which a shared vocabulary of neutral terms would have caught early; design systems avoid the same clash with a naming review.
