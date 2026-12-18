# Output targets

The aim is that each kind of consumer gets the format their own tools already read. No platform is the default: design tokens are one output among several, and the web viewer is only an example.

| Target | Consumer | Format | Status |
|---|---|---|---|
| `design-tokens` | Design-system and token tooling | DTCG JSON, via Style Dictionary (references kept) | built |
| `darwin-core` | Biodiversity tools (GBIF IPT, R, OpenRefine) | Darwin Core archive: `occurrence.csv` (core) + `measurementorfact.csv` (MeasurementOrFact extension, one row per `measurement` record, #32, and per `environment` record, #104) + `meta.xml` + `eml.xml`, and the same four as `archive.zip` (stored, fixed timestamps) | built; round trip checked against an outside archive; both files read back identically and every extension row links to one core row; environment rows are marked as grid-cell values in `measurementRemarks`; not yet run through GBIF's data validator (#16) |
| `linked-data` | Ontology / semantic-web tools | JSON-LD: the vocabulary as a SKOS concept scheme (prefLabel, altLabel, definition, exact/close/broad matches, `dct:source` with version), plus Darwin Core and PROV | built; loaded as RDF by `core/check/linked_data.mjs` (#9) |
| `glossary` | People reading the vocabulary; tools wanting terms as data | `glossary.md` (GitHub renders it) and `glossary.json`: every structure and alias (and quality, once that kind exists) with definitions, source definitions quoted with licence, SKOS match per alias, sources, status, provenance, and where each term is used, with a gap map | built |
| `tables` | Data analysis (R, pandas, spreadsheets) | One CSV per record kind, plus LICENCE-AND-CITATION.txt; linked from the viewer (#123) | built |
| `parts` | Botanists, plant modellers, design-systems reviewers | One markdown page per part: anatomy, properties, geometry, behaviour, tokens, uncertainty, examples, history; `README.md` indexes them. Every value with status and provenance; `npm run dev` renders them at `/dist/parts/` (#183) | built |
| `reports` | Reviewers of the catalog | `reports.md` and five JSON reports: quality usage, status by part, props with no quality and numbers no part can type, examples per part, variants coverage (#182) | built |
| `analysis` | Researchers in R or Python (readr, pandas, frictionless) | `observations.csv`: one row per measurement joined with its occurrence (coordinates, date, basis of record), taxon, environment covariates (#33) and parameter (structure term, current value, status, median, n); `datapackage.json`: a Frictionless Data Package giving every column's type, unit, description and source kind, plus licence and sources. Columns are named by meaning; missing values are empty (#41, decision 0034) | built; validated with the Frictionless validator (v5) by `npm run check:datapackage`, outside `npm run all`, and in its own CI step (#106, decision 0035) |
| `plant-modelling` | L-system tools (L-Py / OpenAlea) | One `.lpy` grammar per species; turns and other tokens resolved to named constants, length as the first module parameter, rule parameters and conditions in L-Py's native syntax (#28) | built (syntax checked against the L-Py docs; its expansion of the conformance grammar is checked by a small reader of that subset; every build derives each written file and the canonical grammar and fails unless F and leaf lengths and turn angles match (#45); `npm run check:lpy` runs the conformance grammar and every plant in real L-Py and compares with that reader, but needs a conda-forge install of `openalea.lpy` and has not yet been run, #43) |
| `typescript` | TypeScript code (apps, scripts, generators) | `angles.ts`: one typed `export const` per angle parameter (degrees, unit, status, provenance issuer), an `AngleId` union and an `angles` map | built |
| `credits` | Anyone reusing a measured value | `CREDITS.md` and `credits.csv`: per measured image, rights holder and creator, licence with link, image IRI, GBIF occurrence link, and the tokens it contributed to (#48), then a section for the occurrence records (licence, rights holder or "not given by source", citation, CC BY rows with no rights holder flagged) and `occurrence-credits.csv` (#90); referenced from `dist/README.md`, measured design tokens (`$extensions.org.lsys.credits`) and L-Py headers | built |
| `graph` | People learning the data by looking; any graph tool | `graph.json`: layers (the driver layer is listed empty), nodes (kind, layer, status, how the value was obtained), edges (relation, from every explicit `{id}`), and groupings of the parts (depth, role, ontology term, what props describe, plant, evidence). `npm run dev` draws it at `/explore/` (#188) | built; `npm run check:explorer` checks that every edge joins two nodes |
| `cidoc-crm` | Museum / collections systems | CIDOC-CRM RDF | idea |

`core/dist/README.md` is generated from the target modules, so it always matches what was built.

## Adding a target
1. Create `core/build/targets/<id>.mjs`:
   ```js
   export default {
     id: 'my-target',
     audience: 'Who uses it and with which tools',
     formats: ['file.ext (what it is)'],
     run({ records, byId, ofKind, manifest, out }) { /* write files into out */ return ['file.ext']; },
   };
   ```
2. Add it to `TARGETS` in `core/build/build.mjs`.
3. Keep `status` and provenance in the output in whatever form the format allows, so an `unverified` value never looks like a measured one.
4. Write no timestamps or other run-dependent data: outputs must be identical when canonical is unchanged.

## Design tokens and other platforms
DTCG is itself platform-neutral. If a consumer needs a platform format (Android resources, Swift, Compose, CSS…), add a platform to the Style Dictionary config in `core/build/targets/design-tokens.mjs`; nothing upstream changes.
