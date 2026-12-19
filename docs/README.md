# docs/

Project documentation: why the project is shaped as it is, and the rules a change keeps. Nothing here is generated. Folder detail lives in each folder's `README.md`; root `CLAUDE.md` routes a task to its files.

## Cold start
Reading order for a newcomer: [VISION](VISION.md) → the root [README](../README.md) → [ARCHITECTURE](ARCHITECTURE.md) → [SCHEMA](SCHEMA.md) → [DECISIONS](DECISIONS.md), reading only the decisions that touch your task (their titles are enough to choose).

## Index
Sizes are rough (`npm run context-check`).

| Doc | Read it when | Size |
|---|---|---|
| [VISION.md](VISION.md) | starting cold, or weighing whether a change moves the project toward its aims; hypotheses, not claims | ~12 KB |
| [ARCHITECTURE.md](ARCHITECTURE.md) | changing a stage, a source, the contract with consumers, or the run order | ~7 KB |
| [SCHEMA.md](SCHEMA.md) | changing the record shape, a kind, a validator rule, or descriptors | ~8 KB |
| [PART-FIRST.md](PART-FIRST.md) | reviewing the part-first schema design (#54); design only | ~16 KB |
| [GRAMMAR.md](GRAMMAR.md) | writing or changing an L-system grammar, the expression language, or a grammar evaluator (viewer, L-Py export) | ~6 KB |
| [GRAMMAR-STOCHASTIC.md](GRAMMAR-STOCHASTIC.md) | writing or changing stochastic rules (`probability` on a case), the seeded generator, or an evaluator's draws | ~4 KB |
| [PROFILES.md](PROFILES.md) | reading or changing a value that varies along an organ (`context.profile`), `profile()` / `sampled()`, or seeded variation | ~4 KB |
| [GRAMMAR-CONTEXT.md](GRAMMAR-CONTEXT.md) | writing or changing context-sensitive rules (`left` / `right` on a case), or an evaluator's neighbour matching | ~4 KB |
| [MEASUREMENT.md](MEASUREMENT.md) | measuring an angle from images: selection, landmarks, TPS files, aggregation | ~7 KB |
| [MEASUREMENT-SPECIES.md](MEASUREMENT-SPECIES.md) | why bracken and Douglas-fir angles are unmeasured (#51) | ~3 KB |
| [PHOTO-BRIEF.md](PHOTO-BRIEF.md) | asking for purpose-made photos, or screening found iNaturalist photos, when no pool image passes (#156) | ~8 KB |
| [TARGETS.md](TARGETS.md) | adding or changing an output in `core/dist/` | ~5 KB |
| [DECISIONS.md](DECISIONS.md) | asking why something is as it is; append when a choice would surprise a reader | ~72 KB |
| [FINDINGS.md](FINDINGS.md) | adding a PR's finding, or reviewing what applying design-systems method here has shown | ~29 KB |
| [PERSONAS.md](PERSONAS.md) | checking a PR against the seven reviewer personas | ~11 KB |
| [BACKLOG-BY-PERSONA.md](BACKLOG-BY-PERSONA.md) | choosing the next issue by persona need; which personas are underserved | ~4 KB |
| [START-HERE.md](START-HERE.md) | writing or checking the plain-language page for researchers who are not developers (persona 7); update its numbers when data changes | ~7 KB |
| [RELEASING.md](RELEASING.md) | cutting a release, Zenodo archiving, wiring the DOI into CITATION.cff, README and START-HERE (owner steps marked) | ~2 KB |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | proposing a change; versions, deprecation | ~3 KB |
| [LICENCES.md](LICENCES.md) | choosing or checking a licence, or reusing a record whose source licence matters (what is CC BY 4.0, what is not) | ~4 KB |
| [DRIVERS.md](DRIVERS.md) | how climate, soil, pests, fungi and life stage enter the model (#146, #161) | ~9 KB |
| [DRIVER-TEST.md](DRIVER-TEST.md) | the first driver test on held data | ~2 KB |
| [CORE-PROFILE.md](CORE-PROFILE.md) | core vs botany split (#66) | ~7 KB |
| [EXPLORER.md](EXPLORER.md) | reading the explorer page (`/explore/`): its tabs, colours and limits (#188) | ~4 KB |
| [CHANGELOG.md](CHANGELOG.md) | writing the release note for your change (add at the top), or finding when something changed | ~39 KB |

## Conventions
- Decisions are append-only and numbered in order. A decision that is replaced stays, with a line "Superseded by NNNN" under its title.
- An issue names the docs it depends on in its "Read first" section (`.github/ISSUE_TEMPLATE/for-claude.md`).
- A new doc gets a row here, with its size.
