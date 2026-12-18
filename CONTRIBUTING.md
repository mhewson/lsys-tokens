# Contributing

Proposed process (decision 0057); the owner decides and may change any of it. It describes what already happens, written for people as well as agents. Agents also follow [CLAUDE.md](CLAUDE.md).

## Propose
Open an issue from `.github/ISSUE_TEMPLATE/for-claude.md`: the goal, the files to read first, what "done" looks like. Ideas not yet work can be a plain issue without the `for-claude` label.

## Change
One issue per pull request, branched from the latest `main` (never stacked on another PR). Before opening it:
- `npm run all` passes. It rebuilds `core/canonical/` and `core/dist/`, so commit what it changes.
- Hand-set values stay `status: unverified` with provenance. Outputs have no timestamps.
- Add a [docs/FINDINGS.md](docs/FINDINGS.md) entry and a [docs/CHANGELOG.md](docs/CHANGELOG.md) entry (docs-only changes that alter no value need no changelog line). Add a [docs/DECISIONS.md](docs/DECISIONS.md) entry if a choice would surprise a reader (append only).
- In the PR body, name the persona from [docs/PERSONAS.md](docs/PERSONAS.md) the change serves and the one it neglects.

## Review and merge
The owner reviews and merges, oldest PR first. Nobody else merges. CI must be green. Changes to CI, licences, or the contract (below) are the owner's call, not a contributor's.

## Who owns what
| Area | Decides |
|---|---|
| Schema, `dist/` layout, package exports, versions | owner |
| Hand-set values in `core/sources/hand/` | owner, on evidence in the PR |
| Measured values | whoever measures, per [docs/MEASUREMENT.md](docs/MEASUREMENT.md); owner reviews |
| Licences, release, DOI | owner ([docs/RELEASING.md](docs/RELEASING.md), [docs/LICENCES.md](docs/LICENCES.md)) |

## Versions: what a number promises
Core's `version` and `schemaVersion` (while 0.x, the minor part stands in for major):
| Bump | Meaning for core and `dist/` |
|---|---|
| major (minor while 0.x) | schema, `dist/` layout or package exports changed; `schemaVersion` moves too. A consumer may need to change. |
| minor (patch while 0.x) | new records or values; layout unchanged. Code keeps working, numbers may differ. |
| patch | fixes and docs; no output change. |

## Deprecation
A field, record kind or `dist/` file is deprecated by saying so in its CHANGELOG entry and in `core/dist/README.md`, and it keeps being built, unchanged, for at least one further breaking release (one minor while 0.x) before removal. Removal is itself a breaking change and bumps `schemaVersion`. The consumer is told in the changelog of both releases. Nothing has been deprecated yet, so the notice format is untested.

## Version numbers across parallel PRs
A PR writes its CHANGELOG entry as `vNEXT` and its decision heading as `## 0NEXT:` (referring to it as `decision 0NEXT`). After merging, the owner runs `npm run stamp` on `main` and commits: it gives them the next free changelog version and decision number. Schema, data and core versions are not stamped (they appear in generated files): bump those by hand, checking `main` and open PRs. `npm run stamp -- --dry-run` shows what it would change.
