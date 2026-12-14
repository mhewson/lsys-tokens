# lsys-tokens v0.5

Public plant vocabularies → **one canonical schema** → outputs for whatever tools a consumer already uses.

It applies design-system practice (semantic tokens, references, provenance, one source of truth) to research vocabularies: the Plant Ontology, Darwin Core and GBIF, plus hand-set L-system grammars that grow plants from the data. Where it is heading: [unify the architecture, not the vocabulary](docs/VISION.md#across-fields-unify-the-architecture-not-the-vocabulary), with botany as the first field.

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
  B --> T7["dist/typescript (typed angle constants)"]
  B --> T8["dist/credits (image attribution)"]
  B --> T9["dist/analysis (joined CSV + Frictionless Data Package)"]
  T1 -.-> E["apps/viewer (React + shadcn/ui)"]
```

## Use it
| I want to… | Run |
|---|---|
| rebuild everything from the committed snapshots (offline) | `npm run all` |
| refresh a source from the internet | `npm run fetch -- gbif` (or `po`, `dwc`, `measurements`, `dwca`, `environment`), then `npm run all` |
| only check canonical | `npm run validate` |
| only re-run the checks (outside-archive round trip, validator conformance fixtures) | `npm run check` |
| check that context files and the router match the repo | `npm run context-check` |
| run the L-Py export in real L-Py (needs `openalea.lpy` from conda-forge; see `core/check/lpy_run.py`) | `npm run check:lpy` |
| check that every measured image is still the file that was measured (downloads them all; ask the owner) | `npm run check:images` |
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
- `examples/`: sample consumers of the contract, not part of the platform (empty now).
- `docs/`: [index](docs/README.md) of every doc with when to read it: [vision](docs/VISION.md), [architecture](docs/ARCHITECTURE.md), [schema](docs/SCHEMA.md), [targets](docs/TARGETS.md), [decisions](docs/DECISIONS.md), [changelog](docs/CHANGELOG.md).

Each folder has a `README.md` saying what it is, its contract with its neighbours, and what not to read there. [`CLAUDE.md`](CLAUDE.md) routes a task to the few files it needs.

## Honest status
- Structure terms, Darwin Core fields, taxa and occurrences come from public sources (`status: active`).
- Sword fern's two angles are being measured under a written protocol ([MEASUREMENT](docs/MEASUREMENT.md)): frond-spread from 4 images, pinna-insertion from 3, so both stay `unverified` until 5 images count. All L-system grammars, angles, iterations and the hand aliases (rachis, frond, pinna, pinnule, needle) are hand estimates or judgement calls (`status: unverified`). They are not measured data. The validator refuses to mark a hand value `active`; a value turns `active` only as the aggregate of at least 5 images' computed measurements (`core/sources/measurements/`).
- Environment covariates (annual mean temperature, annual precipitation, soil pH) for each measured occurrence are grid-cell values from SoilGrids 2.0 (250 m) and one CMIP6 model via Open-Meteo (10 km, modelled 1991–2020 normals), not site measurements (`environment` records, `dist/tables/covariates.csv`).
- Qualities, named states and plant descriptors are hand judgement (`unverified`), each state citing an ontology term; the validator checks every grammar against the states its plant claims.
- The PO and DwC snapshots predate v0.3, so their retrieval time is not recorded (`retrieved: null`) until they're next fetched.

## Backlog
Tracked as [GitHub issues labelled `for-claude`](https://github.com/mhewson/lsys-tokens/issues?q=is%3Aopen+label%3Afor-claude), each written to be picked up cold. Labels: `data`, `target`, `quality`, `infra`, `example`. See the open issues for what's next.

## Changelog
See [docs/CHANGELOG.md](docs/CHANGELOG.md).

## Cite and licence
[CITATION.cff](CITATION.cff). Data CC BY 4.0, code MIT; [exceptions](docs/LICENCES.md).
