# Findings

A running log of what applying design-systems method (tokens, kinds, status, provenance, versioned contract, consumers) to plant and L-system data has shown. This repo is partly an experiment; this file is its notebook. Every PR adds an entry (CLAUDE.md → Rules). Newest first within each section. Format: `- YYYY-MM-DD · #issue / PR · one or two sentences.` Say what happened and what it implies; don't restate the PR.

Entries below were seeded on 2026-12-14 from the merged PR descriptions and `docs/DECISIONS.md`; the owner should correct any reading that is wrong.

## Gaps
Things the design-systems model had no place for, or that were missing and had to be added.

- 2026-12-14 · #104 / this PR · Darwin Core has no way to mark a value as describing a grid cell rather than the specimen's site: the extension row looks like any other measurement. We put the caveat in free-text `measurementMethod` and `measurementRemarks` and keep the `environment.` id prefix as the only machine-readable split (decision 0039). A design-systems token would carry that as a typed `scope`; the target format cannot, so a consumer that ignores remarks could mistake a 10 km model value for a field measurement.
- 2026-12-14 · #72 / PR 109 · Tokens have values; they have no concept of *a model's output with fit statistics*. Douglas-fir branch insertion has a hand estimate (72°, n=0) and a published regression (78.9°, R² 0.30, RSE 17°), and neither is a measurement. Fix: a `prediction` record kind (decision 0036). Open: a token system needs a uniform way to say "how much to trust this" (#116).
- 2026-12-14 · #72 / PR 109 · No source gave a gravitropic set-point or sensitivity, only an empirical regression, so the plant-process model the vision wants was not available from literature. The paper does not state HT/DBH units (#110).
- 2026-12-14 · #88 / PR 112 · One "rights" field with a fallback blurred the photographer and the rights holder. Credits could name the wrong party. Split into `creator` and `rightsHolder`, no fallback between them.
- 2026-12-14 · #90 / PR 113 · Occurrence records (specimens) were used but not credited. When added, 41 rows appeared, one CC BY record with no rights holder (a NEON record), and a CC BY-NC licence that the data licence (#42) must answer.
- 2026-12-14 · #106 / PR 108, 111 · The analysis data package was validated only by this repo's own code against this repo's own schema, which cannot catch a shared misreading. An outside validator (Frictionless) was missing.
- 2026-12-14 · #42 · The dataset carried credits and licences from sources but no licence of its own and no citation file until the owner chose MIT (code) and CC BY 4.0 (data) on 2026-12-14. The implementation is still open.
- 2026-12-14 · this PR · Nobody owns governance: no contributor guide, deprecation rule or version-numbering rule for people (#114), and no persistent-identifier policy (#115).

## Findings
Things learned that are true regardless of what we do next.

- 2026-12-14 · #103 · A token pipeline assumes every record is a token, so a reference to a non-token record (an occurrence) broke Style Dictionary's reference resolution in the DTCG target, though the canonical validator accepted it. Reference integrity is checked twice, by our validator and by the token tool, and they disagree about what exists; the DTCG target now emits a bare id (decision 0038).
- 2026-12-14 · PR 112, 113 · A new *output file* counts as a contract change, so even a credits CSV bumped SCHEMA_VERSION (0.14). Versioning the contract at file level is strict and cheap to check, but every small target change costs a bump.
- 2026-12-14 · decision 0026 · Carrying rights per row exactly as received, even when it disagrees with the dataset, kept #88 and #90 simple. Provenance-as-received is a good default; reconciling is a separate, visible step.
- 2026-12-14 · #72 · Forcing every hand-set value to `unverified` with provenance made the n=0 case honest: the hand estimate stayed in place and the model sat beside it, neither promoted.
- 2026-12-14 · #33, decision 0033 · Environment covariates are grid-cell values from a model, not measurements at the specimen. Naming that in the record (and not calling it "climate at the site") is the kind of semantics a token system is for.
- 2026-12-14 · PR 112 · The 40 KB context budget is enforced by a script, which worked, but the cost fell on an unrelated file (comments trimmed from `validate.py`). Budgets bound a task's reading set; they tax whatever file happens to sit near the limit.
- 2026-12-14 · #121 · Finding: every number a scientist wants on the landing page (species, record and measurement counts, which values are measured) is already in the data, yet the page had to be written by hand and will go stale. Token and design-system practice generates docs from the tokens; here the generated glossary and credits exist but the front page does not use them. Follow-up filed.

## Where existing process beat design-systems process
Cases where an ordinary, non-design-systems practice would have done better. These are the most useful entries for the experiment.

- 2026-12-14 · stale "blocked by" text · On 2026-12-14, 11 open issues (#106, #103, #104, #90, #44, #75, #24, #25, #26, #29, #30) still said "blocked" after #28, #41, #48, #74, #95 merged. Dependencies were prose in issue bodies, so they went stale silently. A tracker with real dependency links, or a derived list, would have stayed right. The "backlog sweep" rule is a manual patch; it cost a PR section each time.
- 2026-12-14 · PR 112 vs 109/111 · Version numbers (SCHEMA_VERSION, CHANGELOG, core semver) are written into files, so parallel PRs collided and one was renumbered. Ordinary release practice assigns the version at merge or release. The project rule "one thread at a time" is a workaround for a design choice.
- 2026-12-14 · #88 · The standards that already exist (Darwin Core / GBIF media: `creator`, `rightsHolder`, `license`) kept these apart. The repo's own record shape had merged them. Starting from the domain standard's fields would have been right the first time.
- 2026-12-14 · #106 · The Frictionless Data Package spec existed as an outside check. Declaring a package schema by hand and checking it with our own code was weaker than adopting the standard validator from the start.
- 2026-12-14 · #72 · Forestry already has the right artefact for a quantity that depends on tree size: a fitted regression with R², residual error and a stated range of validity. Forcing it into "a token with a value" lost that; the `prediction` kind had to re-add it.
- 2026-12-14 · #94 · Controlled measurement type and unit identifiers already exist (NERC, ETS, eMoF). Inventing local ones would be worse; the work is blocked on allowing the host, not on design.
- 2026-12-14 · persona 7 (#121 to #124) · Gap: six personas, all developers or domain specialists, so nothing in the backlog served a scientist who has never used GitHub. Open-data and research-software practice (Zenodo DOI, landing page, plain CSV, a citation to copy) already covers this, and a design-systems method that starts from consumers-as-developers misses it. Adding a persona with an acceptance test surfaced four issues at once.
- 2026-12-14 · #42 · Gap: design-systems practice has no licence story for a token set that re-exports other people's records; token libraries are usually single-author. Open-data practice already has one (per-record licence, rights holder and citation travel with the row; a dataset licence covers only the compilation), and the GBIF/DwC fields for it existed. Applying it found six CC BY-NC rows and an uncertain climate licence that a blanket "CC BY 4.0" would have hidden. Not decided silently: listed in `docs/LICENCES.md`.
- 2026-12-14 · #121 · Open-data practice (a README with what, download, licence, cite, plus a DOI) was ahead of the design-systems method, which documents tokens for makers of interfaces. The page leads with `status` in plain words (measured vs guessed) because that is what a scientist asks first, which design-system docs rarely foreground.
