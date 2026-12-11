# lsys-tokens v0.5

Public plant vocabularies → **one canonical schema** → outputs for whatever tools a consumer already uses.

It applies design-system practice (semantic tokens, references, provenance, one source of truth) to research vocabularies: the Plant Ontology, Darwin Core and GBIF, plus hand-set L-system grammars that grow plants from the data.

```mermaid
flowchart LR
  subgraph intake["core/intake/ (Python)"]
    PO[Plant Ontology] --> S
    DWC[Darwin Core terms] --> S
    GBIF[GBIF REST API] --> S
    DWCA[outside DwC-A] --> S
    S["core/sources/ snapshots"] --> N[normalize]
    H["core/sources/hand/ (people edit)"] --> N
  end
  N --> C[("core/canonical/ (source of truth)")]
  C --> V{validate}
  V --> B["core/build/ (Node)"]
  B --> T1["dist/design-tokens (DTCG via Style Dictionary)"]
  B --> T2["dist/darwin-core (DwC-A + archive.zip)"]
  B --> T3["dist/linked-data (JSON-LD, SKOS)"]
  B --> T4["dist/tables (CSV)"]
  B --> T6["dist/glossary (markdown + JSON)"]
  T1 -.-> E["apps/viewer (React + shadcn/ui)"]
```

## Use it
| I want to… | Run |
|---|---|
| rebuild everything from the committed snapshots (offline) | `npm run all` |
| refresh a source from the internet | `npm run fetch -- gbif` (or `po`, `dwc`, `measurements`, `dwca`), then `npm run all` |
| only check canonical | `npm run validate` |
| only re-run the outside-archive round-trip check | `npm run check` |
| see the plants | `npm run viewer:dev` and open the URL it prints (or `npm run viewer:build` → `apps/viewer/dist/`) |

Needs Python 3.9+ (standard library only) and Node 20.6+ (`npm install` once at the root, for Style Dictionary and the workspace links).

## Where things live
Three npm workspaces: `core/` is the data platform, `apps/*` and `examples/*` consume it. Consumers depend only on **the contract** (`core/dist/` + `core/canonical/schema.json`, versioned by `schemaVersion`), read through `@lsys-tokens/core/...` package exports; see [architecture](docs/ARCHITECTURE.md#the-contract).

- `core/sources/<name>/`: raw snapshots exactly as fetched, plus `source.json` (url, version, retrieved). `core/sources/hand/` holds values we set ourselves.
- `core/intake/`: one adapter per source: `fetch()` (network) and `normalize()` (offline, snapshot → records).
- `core/canonical/`: the core artifact. One JSON file per record kind, `schema.json`, `manifest.json`. Committed and reviewed in diffs.
- `core/build/`: one module per output target. Targets read only `canonical/`.
- `core/dist/`: generated outputs, committed so consumers don't need to build. `core/dist/README.md` says what's there.
- `apps/`: maintained consumers. `apps/viewer` is the GUI (React, Tailwind, shadcn/ui, Vite); see its [README](apps/viewer/README.md).
- `examples/`: sample consumers of the contract, not part of the platform (empty since the old web viewer became `apps/viewer`).
- `docs/`: [architecture](docs/ARCHITECTURE.md), [schema](docs/SCHEMA.md), [targets](docs/TARGETS.md), [decisions](docs/DECISIONS.md).

## Honest status
- Structure terms, Darwin Core fields, taxa and occurrences come from public sources (`status: active`).
- Sword fern's two angles are measured from four openly licensed images (`active`, see v0.6). All other L-system grammars, angles, iterations and the hand aliases (rachis, frond, pinna, pinnule, needle) are hand estimates or judgement calls (`status: unverified`). They are not measured data. The validator refuses to mark a hand value `active`; a value turns `active` only as the median of measurement records (`core/sources/measurements/`).
- Qualities, named states and plant descriptors are hand judgement (`unverified`), each state citing an ontology term; the validator checks every grammar against the states its plant claims.
- The PO and DwC snapshots predate v0.3, so their retrieval time is not recorded (`retrieved: null`) until they're next fetched.

## Backlog
Tracked as [GitHub issues labelled `for-claude`](https://github.com/mhewson/lsys-tokens/issues?q=is%3Aopen+label%3Afor-claude), each written to be picked up cold. Labels: `data`, `target`, `quality`, `infra`, `example`. See the open issues for what's next.

## Changelog
- **v0.12** (2026-12): Shared values for the semantic layer (#55), schema 0.5. Two new record kinds from `core/sources/hand/qualities.json`: `quality` (8, the #54 inventory plus the phyllotactic `divergence-angle`) and `state` (13), the named states that are the layer's shared values: dissection (simple, pinnate, bipinnate, tripinnate), lateral arrangement (alternate, opposite, whorled, spiral), branching mode (monopodial, sympodial), and divergence-angle constants (distichous 180°, decussate 90°, golden 137.5°, the last cited to ABOP ch. 4). Each state cites a PATO or FLOPO term found in OLS. Numeric parameters now point at their quality. Each plant states its descriptors as `lsystem.<species>.descriptor.*` parameters that reference a state (8 in all), and the validator checks every grammar against them: nesting depth for dissection, laterals per node and their sides for arrangement, alternating sides for a distichous claim, apex continuation for branching mode. Douglas-fir's whorled branches and spiral needles keep the botanical claim and record the opposite pairs the 2D grammar draws as `drawnAs`, with a note. **Renamed** `pinna-`, `pinnule-`, `branch-` and `needle-divergence` to `-insertion` (decision 0016): ids and every output change, values don't. The glossary and SKOS scheme now include qualities and states, and a quality's sources keep their own match types. Not adopted yet: degree ranges for orientation states, taxonomic defaults, ratios (decision 0017). All new records `unverified`. Values and geometry unchanged; viewer expects schema `0.5`.
- **v0.11** (2026-12): Glossary target (#59). New target `glossary` writes `core/dist/glossary/glossary.md` and `glossary.json`, generated from canonical: every structure and alias with its id, our definition, the PO definition quoted with its IRI and licence (CC BY 4.0), sources with match type and PO release, status (`unverified` spelled out), provenance, and **used by** (grammar symbol and which plants draw it, parameters pointing at it, whether any is measured). A gap map at the top marks terms defined but used nowhere (compound leaf, stem node, strobilus) and terms used but measured nowhere; it also shows that `R` (leaf rachis) appears in no grammar, though two rachis angles point at it. Entries are assembled in `core/build/vocab.mjs`, which already lists `quality` as a term kind, so qualities (#54 part 2) join with no change. `linked-data` now writes the same vocabulary as a SKOS concept scheme: `altLabel` (exact aliases only), `definition`, matches by type, `dct:source` with version; aliases get `skos:definition` instead of `scopeNote`. Trap notes render from a record's `context.note`/`notes`; no canonical record carries one yet (the "divergence" trap, #57, belongs to the quality records). Values unchanged.
- **v0.10** (2026-12): Semantic-layer inventory (#54 part 1). `core/sources/hand/qualities.json` lists the 7 qualities our grammars and parameters actually use (insertion angle, crown azimuth, segment length ratio, leaf dissection, lateral arrangement, branching mode, derivation depth), each mapped to PATO, Plant Trait Ontology or FLOPO terms found in OLS, plus each angle's organ and axis structure. All `unverified`; not read by normalize yet (part 2 adds the `quality` kind). Findings: our "divergence" angles are insertion angles (botany's divergence angle is phyllotactic); angles need two structures, organ and axis; dissection, arrangement and branching mode are implicit in rule structure; two arrangements are 2D stand-ins. Outputs unchanged.
- **v0.9.1** (2026-12): `CLAUDE.md` gains a Network section (#52): hosts adapters and measurement work need, hosts known to refuse downloads, and how to ask the owner to allow one. Docs only.
- **v0.9** (2026-12): Alias audit (#8). `frond`, `pinna`, `pinnule` and `needle` checked against the Plant Ontology: none is a term name or EXACT synonym (PO has them only as NARROW synonyms, of vascular leaf and leaflet), so each is a hand alias in `core/sources/hand/aliases.json` with its SKOS match and reasoning: frond → compound leaf (broadMatch), pinna → leaflet (closeMatch: right for once-pinnate sword fern, wrong for bracken, whose pinnae are divided), pinnule → leaflet (broadMatch), needle → leaf (broadMatch). `rachis` → leaf rachis re-checked, still closeMatch. Aliases no longer need their own L-system symbol: names used in angle definitions resolve to an existing structure, and normalize stops if the target isn't one. No new structure symbols; see decision 0014 for two grammar findings left to #54. Alias records 1 → 5; values and geometry unchanged.
- **v0.8** (2026-12): Darwin Core round trip against someone else's archive (#5). New source `core/sources/dwca/`: the University of Washington, Bothell Vascular Plant Herbarium DwC-A (v1.44, 896 rows, 161 KB), saved byte for byte; adapter `core/intake/dwca.py` reads it through its own `meta.xml` and turns the 6 rows of our three taxa into `occurrence` records, values unchanged. Every other term in the archive (59) is listed in `NOT_CARRIED`; a new term in a refreshed archive stops normalize. `dist/darwin-core/` is now a full archive: `eml.xml` (dataset metadata, citing every source) and `archive.zip` (stored, fixed 1980-01-01 timestamps, byte-identical across builds), with `meta.xml` pointing at the EML. New check `core/check/dwca_roundtrip.py` (`npm run check`, part of `npm run all` and CI) reads the input archive and our zip and compares 6 rows × 13 fields; `taxonID` is not in the input and is exported blank. The archive's EML says CC BY 4.0 while its rows say CC0; both are recorded (manifest licence and citation; per-row licence not yet carried). Occurrences 15 → 21. Values unchanged.
- **v0.7** (2026-12): `apps/viewer` (#3), a first-party GUI replacing `examples/web-viewer`. React + TypeScript + Tailwind + shadcn/ui (Select, Slider, Table, Card, Badge, HoverCard), built with Vite as its own npm workspace; nothing added to `core`. It reads `tokens.dtcg.json` through the `@lsys-tokens/core` exports, resolves `{references}` (turn bindings, aliases) instead of parsing their names, and refuses to run if `manifest.json` `schemaVersion` isn't `0.4`. Status badges tell `active` from `unverified` at a glance; hovering one shows provenance (`iss`, `iat`, `retrieved`, sources, aggregate). Expand and turtle code ported unchanged: geometry is identical to the old viewer for all three species at token values. One visible difference: the old sliders had step 1, so the browser rounded sword fern's measured angles to 25° and 81°; the new sliders use step 0.1 and draw 25.3° and 80.9°. CI builds the app; a Pages workflow can publish it. `dist/` unchanged; values unchanged.
- **v0.6** (2026-12): First measured parameters (#4). New source `core/sources/measurements/` (GBIF media metadata for openly licensed *Polystichum munitum* images + hand-entered `measurements.json`), adapter `core/intake/measurements.py`, and a new record kind `measurement` (schema 0.4). A parameter becomes `active` only as the median of measurement records that point back at it; the validator enforces this and the image licence. Sword fern `frond-spread` is now 25.3° (median of 22.0° and 28.6°, two top-down iNaturalist photos of clumps) and `pinna-divergence` 80.9° (median of 68.2°, an iNaturalist frond, and 93.6°, a VT herbarium sheet); both were 14°. Measured by Claude on gridded copies, points recorded per image; only two images each, so treat them as first estimates. No published angle values were found. Other species unchanged and `unverified`.
- **v0.5** (2026-12): New target `plant-modelling` (#7): one L-Py (`.lpy`) grammar per species in `core/dist/plant-modelling/`. Turn symbols resolve to their angle tokens' values, `'` becomes a length parameter scaled by `shrink`, `iterations` becomes `derivation length`; each file's header lists the token ids used, their `unverified` status and provenance. Syntax checked against the L-Py docs, not yet run in L-Py. Other outputs unchanged.
- **v0.4** (2026-12): Monorepo (#11). Data platform moved to `core/` (`intake/`, `sources/`, `canonical/`, `build/`, `dist/`); npm workspaces for `core`, `apps/*`, `examples/*`. The contract consumers depend on (`core/dist/` + schema version) is defined in the architecture doc and exposed as `@lsys-tokens/core` package exports; the web viewer now reads through them. Root scripts unchanged. CI also builds the example. `dist/` byte-identical; values unchanged.
- **v0.3** (2026-12): Restructure. Intake split into per-source adapters (fetch → snapshot → normalize). `canonical/` is now the committed source of truth (one file per kind, JSON Schema, manifest), and occurrences are canonical records instead of bypassing it. Hand-set values moved out of code into `sources/hand/`. A validator enforces the schema, references, turn bindings and "hand values are never active". Outputs are now build targets aimed at consumer tools: design tokens (via Style Dictionary), Darwin Core archive, JSON-LD/SKOS, CSV tables. The web viewer moved to `examples/`. Outputs are deterministic (no build timestamps). Values unchanged.
- **v0.2**: Alias layer (`rachis` → `leaf rachis`, PO:0020055, unverified). Single `angle` token split into per-structure tokens with a `turns` binding.
- **v0.1**: First pipeline: PO + DwC + GBIF intake, canonical schema, DTCG and DwC exports, L-system viewer.
