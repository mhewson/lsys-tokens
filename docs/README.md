# docs/

Project documentation: why the project is shaped as it is, and the rules a change has to keep. Not code, and nothing here is generated. Folder-level detail (what a folder holds, what not to read in it) lives in that folder's own `README.md`; `CLAUDE.md` at the root routes a task to the files it needs.

## Cold start
Reading order for someone (or a session) new to the project: [VISION](VISION.md) → the root [README](../README.md) → [ARCHITECTURE](ARCHITECTURE.md) → [SCHEMA](SCHEMA.md) → [DECISIONS](DECISIONS.md), reading only the decisions that touch your task (their titles are enough to choose).

## Index
Sizes are rough and checked by `npm run context-check`; update them when a doc grows.

| Doc | Read it when | Size |
|---|---|---|
| [VISION.md](VISION.md) | starting cold, or weighing whether a change moves the project toward its aims; hypotheses, not claims: the process-model aim, and the cross-field thesis "unify the architecture, not the vocabulary" with its axes, patterns and roadmap | ~12 KB |
| [ARCHITECTURE.md](ARCHITECTURE.md) | changing a stage, a source, the contract with consumers, or the run order | ~7 KB |
| [SCHEMA.md](SCHEMA.md) | changing the record shape, a kind, a validator rule, or descriptors | ~8 KB |
| [PART-FIRST.md](PART-FIRST.md) | reviewing the part-first schema design (#54); design only | ~16 KB |
| [GRAMMAR.md](GRAMMAR.md) | writing or changing an L-system grammar, the expression language, or a grammar evaluator (viewer, L-Py export) | ~6 KB |
| [GRAMMAR-STOCHASTIC.md](GRAMMAR-STOCHASTIC.md) | writing or changing stochastic rules (`probability` on a case), the seeded generator, or an evaluator's draws | ~4 KB |
| [PROFILES.md](PROFILES.md) | reading or changing a value that varies along an organ (`context.profile`), `profile()` / `sampled()`, or seeded variation from measured spread | ~4 KB |
| [GRAMMAR-CONTEXT.md](GRAMMAR-CONTEXT.md) | writing or changing context-sensitive rules (`left` / `right` on a case), or an evaluator's neighbour matching | ~4 KB |
| [MEASUREMENT.md](MEASUREMENT.md) | measuring an angle from images: selection, the landmark protocol, TPS files, how values are computed and aggregated | ~7 KB |
| [MEASUREMENT-SPECIES.md](MEASUREMENT-SPECIES.md) | why bracken and Douglas-fir angles are not measured yet, and what each needs (#51) | ~3 KB |
| [TARGETS.md](TARGETS.md) | adding or changing an output in `core/dist/` | ~3 KB |
| [DECISIONS.md](DECISIONS.md) | asking why something is the way it is; append a new one when a choice would surprise a reader | ~48 KB |
| [FINDINGS.md](FINDINGS.md) | adding a PR's finding, or reviewing what applying design-systems method to this data has shown: gaps, findings, where older process was better | ~12 KB |
| [PERSONAS.md](PERSONAS.md) | checking a PR against the reviewers who know where the work must go (design-systems lead and consultant, field botanist, standards body, plant modeller, frontier researcher, working scientist) | ~11 KB |
| [BACKLOG-BY-PERSONA.md](BACKLOG-BY-PERSONA.md) | choosing the next issue by persona need; which personas are underserved | ~4 KB |
| [START-HERE.md](START-HERE.md) | writing or checking the plain-language page for researchers who are not developers (persona 7): counts, downloads, licence, citation; update its numbers when data changes | ~7 KB |
| [RELEASING.md](RELEASING.md) | cutting a release, Zenodo archiving, wiring the DOI into CITATION.cff, README and START-HERE (owner steps marked) | ~2 KB |
| [LICENCES.md](LICENCES.md) | choosing or checking a licence, or reusing a record whose source licence matters (what is CC BY 4.0, what is not) | ~4 KB |
| [CHANGELOG.md](CHANGELOG.md) | writing the release note for your change (add at the top), or finding when something changed | ~39 KB |

## Conventions
- Decisions are append-only and numbered in order. A decision that is replaced stays, with a line "Superseded by NNNN" under its title.
- An issue names the docs it depends on in its "Read first" section (`.github/ISSUE_TEMPLATE/for-claude.md`).
- A new doc gets a row here, with its size.
