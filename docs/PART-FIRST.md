# Part-first schema: design for review (#54 part 1)

**Status:** part 2a is built (decision 0063: `part` and `slot` kinds, sword fern parts, six rules); 2b is built (decision 0064: `plant` and `binding` kinds, schema and data versions split); 2c is built (decision 0065: `example` and `view` kinds, `dist/reports/`, glossary rebuilt from a view); the doc pages are an open issue. The text below is the part 1 design as reviewed. Design only. Nothing here changes `core/`, the schema or any output; the worked example in [part-first/example/](part-first/example/README.md) is not read by the build. Part 2 (the schema change) waits for the owner's review of the questions in section 10. Method reference: Nathan Curtis's articles "Components as Data", "Component Contracts and Schemas", "Component Examples as Data", "Purposeful vs Aesthetic Naming" and the spec-first authoring harness piece. I worked from the four as pasted and from a summary of the harness one (spec files per part, catalog reports, staged rules, templates, validation); I did not read that article itself.

## 1. The short answer
The owner's reading is right, with two cautions.
- **Layers, in order:** primitives (numbers with unit and provenance) → semantics (qualities, states, aliases) → parts (components) → plants (patterns), with **examples** beside parts as a separate output. Part-first is the authoring shape of the third layer; it does not replace the first two.
- **DTCG is only layers 1 and 2.** It has references and aliases but no notion of a part, a slot or a variant. It should be one generated output (it already is a target), not the model. Whether the spec has moved since its first stable release (Oct 2025, as I know it) I have not checked.
- **Caution 1:** qualities stay shared. A per-part copy of "insertion angle" would be the redundancy Curtis warns about (section 8). Parts *use* qualities; they do not own them.
- **Caution 2:** part-first is for authoring and review. `canonical/` stays one file per record kind (generated, sorted, small diffs); a part is a view over it.

## 2. What exists today
Plant-first and flat. `lsystem.json` is organised species → angles/rules/descriptors; canonical is one file per kind. The four layers are present but not named as such: 37 `parameter` records (35 `unverified`, 2 `active`), 8 `quality`, 13 `state`, 9 `structure`. A structure is a Plant Ontology term plus a grammar symbol. It has no props, no list of what it may contain and no variants; those facts are spread over `angleDefs` (angle → structure), `descriptors` (which rule a claim covers) and the grammar itself. Part-first gathers them where a reviewer looks for them.

## 3. The shape of a part
Curtis's component data is `anatomy`, `props`, `default`, `variants`; examples come beside them. Mapped:

| Curtis | Part | Sword fern |
|---|---|---|
| anatomy: elements, types, slots | child parts and slots | frond = axis (required) + `pinnae` slot; crown = `fronds` slot |
| props: typed, default, enum | the qualities the part takes | frond: `dissection` (state enum), `length` (count), `taper` (ratio); pinna: `insertion` (deg) |
| `nullable`, `oneOf` on a slot | a slot may be empty; which parts fit | `pinnae`: nullable, oneOf `part.pinna` |
| default styles | structural defaults plus the plant's token values | defaults are structural (monopodial, alternate); numbers come from the plant |
| variants: configuration-keyed deltas | state-keyed switches | `dissection: bipinnate` includes the pinna's `pinnules` slot and adds a `pinnuleInsertion` prop |
| tokens in styles; raw values flagged | `{token}` references; bare numbers flagged | see section 7 |
| instance / slot-content examples | frond with seed 7; default pinna draw | section 6 |

Files per part (files in `docs/part-first/example/parts/frond/`): `part.json` (identity, ontology mapping, anatomy, includes), `api.json`, `slots.json`, `variants.json`, `examples/`. What a part leaves out is named (`excluded: part.sorus`), so omission is visible.

**What the example showed.**
- `frond-spread` is stored on `structure.leaf`, but the quality is `crown-azimuth`: the angle between fronds belongs to the clump, a part that has no PO term. A part-first view makes that visible; the flat view hid it.
- The axiom hard-codes five fronds and their fan offsets (`<<<<A(0)]…`). Frond count is a real prop with no token, shown in the example as a hidden prop.
- `pinna` and `frond` are aliases, not structures (aliases.json, #8), so a part needs an id of its own with an ontology mapping beside it, not the PO term as its id.

## 4. Folder structure
Authoring side (proposed; none of it exists):
```
core/sources/parts/<part>/   part.json api.json slots.json variants.json examples/
core/sources/plants/<taxon>/ plant.json (values, grammar, which parts and what fills each prop)
core/sources/bindings/<target>.json   symbols, turn pairs: only what a target needs
core/sources/hand/qualities.json      unchanged: shared semantics
```
`hand/lsystem.json` would shrink to what is not yet moved, then go. `canonical/` gains kinds `part` and `slot` (and `plant`, `example`) in part 2; `dist/` gains reports (section 7) and the DTCG target is unchanged. Each new folder gets a README (CLAUDE.md rule). Flow stays sources → canonical → dist.

## 5. Sub-schemas a higher part can include or exclude
A part declares `includes: {required, optional, excluded}`. The **effective API** of a part is its own props plus those of every included sub-part, minus excluded ones. So a frond without `pinna` has no `insertion` prop, and a validator can reject a plant that sets it. Inclusion can depend on a prop: bipinnate switches on the pinna's `pinnules` slot (variants.json). Composition, not inheritance: a part never "extends" another.

**PO is a lattice** (a term can have several `is_a` parents, and 745 `part_of` relationships in the snapshot). Rule proposed for part 2, answering the open question in #54: a part maps to **one** directly matched term (or none, as `part.crown`); parents are metadata for search and grouping, never a source of props. `part_of` is a *hint* when writing slots, not a generator: PO says what is anatomically part of what, our slot says what we can draw.

## 6. Examples as a first-class output
An example is a ready-made composed instance kept apart from the configurable props, as in Curtis: *make the common configurable, make the uncommon composable.*
- **Instance example**: a part (or a plant) plus a configuration: `frond`, seed 7, pinnate. It states **choices only** (seed, which slots, which variant). It carries no angle or share: those come from the plant, so a value is stated once.
- **Slot-content example**: what a slot holds by default, such as the three-outcome pinna draw. It is not contract, and the file says so.
- Structured data, not screenshots: a rendering is a *derived* check, not the example.
- **Upkeep:** examples go stale as tokens change. So each lists what it expects (`pinnaeAlternate`, `monopodial`), a validator rule would re-evaluate those against the current plant, and CI would fail on drift. The seeded generator (0047) makes the check exact: same seed, same string, in every evaluator.
- An example may not set a value that its part's api does not take; an example whose part or plant no longer exists fails validation.

## 7. Catalog analysis and raw-value checks
Once every part is data, whole-catalog questions are queries; part 2 would emit them as `dist/reports/*` (deterministic, regenerated):

| Report | Answers | First answer from today's canonical |
|---|---|---|
| quality usage | which parts use a quality; which qualities no part uses | `divergence-angle` has no numeric user |
| status by part | which props rest on `unverified` values | 35 of 37 parameters are `unverified`; the 2 `active` are the sword fern's measured angles, so every other sword fern prop (taper, length, the three shares) is a hand estimate |
| props with no quality | numbers a part cannot type | 6: three pinna-outcome shares and three `widthRatio` |
| raw-value lint | bare numbers where a token belongs | grammars hold counters (`A(0)`, `i + 1`) that are legitimate; the lint needs an allowlist for them |
| examples per part | parts nobody can start from | parts with none |
| variants coverage | state values with no variant or example | e.g. `bipinnate`: variant written, no example |

Which quantity is unverified, and what would verify it (a measurement protocol, #51), becomes one table rather than a search.

## 8. The seven principles, as review criteria
| Principle | How the design meets it | Where it is weak |
|---|---|---|
| Well-typed | props typed by quality scale; slots `oneOf`; states are enums | the grammar string is still free text parsed by the validator |
| Normalized | a value in one record; the plant maps it to a prop; examples carry no values | `lsystem.json` restates structure per species today; SCHEMA.md's heading says v0.13 while the schema is 0.17: the project's own docs drift the way Curtis describes |
| Independent | symbols and turns move to `bindings/lsystem.json`; DTCG, TS and the viewer are bindings | `F`, `[`, `<` are L-system biases and live in `structures.json` today |
| Verifiable | rules: slot `oneOf` resolves, example legal against part, `includedWhen` consistent, no value in two places | each is a new validator rule with fixtures (part 2) |
| Deterministic | sorted keys, seeded draws, no timestamps; regeneration diff empty | none known |
| Efficient | reports and examples regenerate; a quality change touches one file | a part touches ~5 files; cost of authoring, not keeping true |
| Consistent naming (Purposeful vs Aesthetic) | one scheme per prop, rule in section 8a | divergence-angle states mix pattern names and a number-derived name; two names for one property (below) |
| Evolvable | decisions already append-only (0001–0051); add `partVersion` per part, separate from schema and data versions | today one `SCHEMA_VERSION` doubles as the data's model version, and core's version moves with it |

### 8a. Naming rule: one scheme per property
From "Purposeful vs Aesthetic Naming": a prop is either **purposeful** (names what the thing is or does) or **aesthetic** (names how it looks), never both in one enum, and never two props that can disagree.
- **Purposeful** for plants: anatomical or functional states: `dissection: pinnate`, `lateral-arrangement: alternate`, `branching-mode: monopodial`; quality names such as `insertion-angle`. These are the default and what an ontology term can back.
- **Aesthetic**: appearance words (`feathery`, `drooping`, a bare degree) are allowed only on a prop whose whole enum is aesthetic, and only where no anatomical state exists yet. Not in any current enum.
- **No competing props.** Today's guard is the validator, which checks each descriptor claim against what the grammar draws and requires `drawnAs` plus a note when they differ: precedence is settled by verification, not by order. The part model keeps that rule for any pair of props that could contradict (`dissection` vs a pinnule angle).
- **Escape hatch.** `drawnAs` is the one: a 2D stand-in for a claim 2D cannot draw, named and explained. No free numeric override beside a state.
- **Cases to settle in part 2.** `divergence-angle` lists `distichous` and `decussate` (pattern names) beside `golden` (named after a number); and one property carries two names, `frond-spread` (our grammar) and `crown-azimuth` (the quality). Proposed: name by the quality (`crown-azimuth`), keep the old name as an alias, as for structures.

From the harness piece: spec files per part (done above), staged rules (check the file shape first, then references, then cross-part rules, then examples), and templates (`core/sources/parts/_template/` so a new part starts valid).

## 9. Staging, so one PR does not rewrite the repo
Part 2a: new kinds `part`, `slot`, qualities unchanged, parts for the sword fern only; the old path keeps working; `SCHEMA_VERSION` bump. 2b: plants and bindings, remove `angleDefs` and `descriptors` from `lsystem.json`. 2c: examples and reports. Part 3 of #54 (a `contract` target) then reads parts and plants, and can drop DTCG as the viewer's input. Bracken and Douglas-fir follow once the sword fern round-trips with identical output.

## 9a. Per-consumer views
Targets are already chosen by consumer, not platform (TARGETS.md, decision 0005), but each is hand-written code that picks its own fields, so "what does a botanist see of a frond?" has no single answer. Part-first makes it declarable: a **view** is a small data file saying which parts, sections, fields and units a consumer gets; a **target** is a view plus a format.
```
core/sources/views/<consumer>.json
{"id": "view.field-botanist", "persona": 3, "parts": ["part.frond", "part.pinna"],
 "sections": ["anatomy", "props", "examples"], "fields": ["label", "ontology", "definition", "unit", "status"],
 "units": {"deg": "deg"}, "omit": ["bindings", "variants.set"], "format": "md"}
```
- **One source of truth.** A view stores no values, only selectors. It is applied to canonical, so a value lives in one record and every view reads it. Generated files are never edited by hand and carry the view id and schema version (no timestamps).
- **Validated.** Rules: every selector resolves; a view may not drop `status` or `provenance` from any value it shows (the rule behind 0040: a value never travels without them); a unit conversion must be declared in the view; two views cannot give a field different meanings. A conformance fixture per rule, as for every validator rule.
- **Candidate views, by persona** (counts from PERSONAS.md; none built):

| Persona | View | Takes | Leaves out |
|---|---|---|---|
| 1, 2 design-systems lead, consultant | `design-system` | props, slots, variants, status, deprecation, schema and part versions | measurement detail |
| 3 field botanist | `field` | part names with PO ids and plain definitions, what is measured and how, examples | bindings, grammar |
| 5 plant modeller | `modeller` | props with units, the grammar, bindings per target (`.lpy`), seeded examples | licence text beyond a pointer |
| 4 standards body | `vocabulary` | ontology mappings with match types, aliases, open mismatches | values |
| 7 working scientist | `data` | CSV and Darwin Core: measurements, occurrences, licence and citation | grammar, slots |
| a renderer developer (viewer, Blender) | `contract` | typed props, slots, defaults and examples as `.js` and `.d.ts` (#54 part 3) | prose |

- **Limits.** A view selects and renames; it does not compute. Anything derived (an aggregate, a unit change) is a declared transform with a test, or it stays out. The first test of the idea is cheap: rebuild one existing target (`glossary`) from a view and diff it against today's file; no difference means the view language is enough.
- Staging: views come after 2a (parts exist). Part 2 should not add views, only leave room for them.

## 10. Questions for the owner
1. **Is a plant an example or a layer?** I made it a layer (taxon claims with values) and examples choices over it. The alternative, plants as the examples of a root part, is simpler but mixes values with demonstration.
2. **Part granularity.** `part.crown` and `part.frond` are mine; `part.pinna` maps only by `closeMatch`. Accept parts without PO terms?
3. **Where do symbols live?** In a binding (proposed) or on the part?
4. **Schema versus data version** (section 8): split them in part 2?
5. **Views.** Start with the glossary rebuild as the test, or with the field-botanist view the owner would read first?
6. **Scale.** Three plants. Curtis's economics ("25 components don't need this") apply: the case for the cost is the second and third taxon, not the first.

## 11. Findings
Logged in [FINDINGS.md](FINDINGS.md) under this PR. In short: a flat, per-kind record store hid a modelling error (frond-spread on the wrong part); botanical practice already had composition (PO `part_of`) and modularisation (ontology slims and subsets: this PO file defines `subsetdef`s) before design systems had slots; design-systems practice has the better answer on examples kept in step with tokens, and on versioning the model apart from the data.
