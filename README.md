# lsys-tokens v0.3

Public plant vocabularies → **one canonical schema** → outputs for whatever tools a consumer already uses.

It applies design-system practice (semantic tokens, references, provenance, one source of truth) to research vocabularies: the Plant Ontology, Darwin Core and GBIF, plus hand-set L-system grammars that grow plants from the data.

```mermaid
flowchart LR
  subgraph intake["intake/ (Python)"]
    PO[Plant Ontology] --> S
    DWC[Darwin Core terms] --> S
    GBIF[GBIF REST API] --> S
    S["sources/ snapshots"] --> N[normalize]
    H["sources/hand/ (people edit)"] --> N
  end
  N --> C[("canonical/ (source of truth)")]
  C --> V{validate}
  V --> B["build/ (Node)"]
  B --> T1["dist/design-tokens (DTCG via Style Dictionary)"]
  B --> T2["dist/darwin-core (DwC-A)"]
  B --> T3["dist/linked-data (JSON-LD, SKOS)"]
  B --> T4["dist/tables (CSV)"]
  T1 -.-> E["examples/web-viewer"]
```

## Use it
| I want to… | Run |
|---|---|
| rebuild everything from the committed snapshots (offline) | `npm run all` |
| refresh a source from the internet | `npm run fetch -- gbif` (or `po`, `dwc`), then `npm run all` |
| only check canonical | `npm run validate` |
| see the plants | `npm run example:viewer`, open `examples/web-viewer/viewer.html` |

Needs Python 3.9+ (standard library only) and Node 20+ (`npm install` once, for Style Dictionary).

## Where things live
- `sources/<name>/`: raw snapshots exactly as fetched, plus `source.json` (url, version, retrieved). `sources/hand/` holds values we set ourselves.
- `intake/`: one adapter per source: `fetch()` (network) and `normalize()` (offline, snapshot → records).
- `canonical/`: the core artifact. One JSON file per record kind, `schema.json`, `manifest.json`. Committed and reviewed in diffs.
- `build/`: one module per output target. Targets read only `canonical/`.
- `dist/`: generated outputs, committed so consumers don't need to build. `dist/README.md` says what's there.
- `examples/`: sample consumers of `dist/`, not part of the platform.
- `docs/`: [architecture](docs/ARCHITECTURE.md), [schema](docs/SCHEMA.md), [targets](docs/TARGETS.md), [decisions](docs/DECISIONS.md).

## Honest status
- Structure terms, Darwin Core fields, taxa and occurrences come from public sources (`status: active`).
- L-system grammars, angles, iterations and the rachis alias are hand estimates or judgement calls (`status: unverified`). They are not measured data. The validator refuses to mark a hand value `active`.
- The PO and DwC snapshots predate v0.3, so their retrieval time is not recorded (`retrieved: null`) until they're next fetched.

## Backlog
Tracked as [GitHub issues labelled `for-claude`](https://github.com/mhewson/lsys-tokens/issues?q=is%3Aopen+label%3Afor-claude). Each is written to be picked up cold.
- #4 Measure sword fern angles: the first `active` parameters (split angles still share one value: fern 14/14, bracken 55/55, fir 72/72)
- #5 Darwin Core: import an external archive and re-export it unchanged
- #6 CIDOC-CRM target · #8 Plant-modelling (L-Py) target
- #7 Alias audit: frond, pinna, pinnule, needle
- #9 Validate linked-data output with an RDF library
- #10 Refresh PO and DwC snapshots
- #3 Example viewer rebuilt with shadcn/ui

## Changelog
- **v0.3** (2026-12): Restructure. Intake split into per-source adapters (fetch → snapshot → normalize). `canonical/` is now the committed source of truth (one file per kind, JSON Schema, manifest), and occurrences are canonical records instead of bypassing it. Hand-set values moved out of code into `sources/hand/`. A validator enforces the schema, references, turn bindings and "hand values are never active". Outputs are now build targets aimed at consumer tools: design tokens (via Style Dictionary), Darwin Core archive, JSON-LD/SKOS, CSV tables. The web viewer moved to `examples/`. Outputs are deterministic (no build timestamps). Values unchanged.
- **v0.2**: Alias layer (`rachis` → `leaf rachis`, PO:0020055, unverified). Single `angle` token split into per-structure tokens with a `turns` binding.
- **v0.1**: First pipeline: PO + DwC + GBIF intake, canonical schema, DTCG and DwC exports, L-system viewer.
