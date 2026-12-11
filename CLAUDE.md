# Notes for Claude

The owner is on a small plan: read only the files a task needs, avoid big data pulls, no subagents, ask before anything expensive.

## Read first, by task
- Any task: `README.md` (flow, changelog). The backlog is GitHub issues labelled `for-claude`; read the issue you were given. GitHub GraphQL is blocked in Claude sessions, so use `gh api repos/mhewson/lsys-tokens/...` (REST).
- Record shape or a new kind: `docs/SCHEMA.md`, `canonical/schema.json`.
- New or changed source: `docs/ARCHITECTURE.md`, the relevant `intake/<name>.py`.
- New or changed output: `docs/TARGETS.md`, `build/build.mjs`, one existing `build/targets/*.mjs` as a model.
- L-system values or aliases: `sources/hand/*.json` (data, not code).

## Don't read unless needed
`sources/po/po.obo` (1.3 MB) and `sources/dwc/dwc_terms.csv` (1.3 MB): grep them. `dist/` and `canonical/*.json` are generated: inspect with a one-line script, not a full read.

## Rules
- Flow is one way: sources → canonical → dist. Targets read only canonical.
- Every hand-set value stays `status: unverified` with provenance; the validator enforces it.
- Outputs must be deterministic: no timestamps in canonical or dist.
- No platform is the default (see docs/DECISIONS.md 0005).
- After changes: `npm run all`, update README changelog, close or comment on the issue, add a decision to `docs/DECISIONS.md` if a choice would surprise a reader.
- Don't run `npm run fetch -- po` or `dwc` (1.3 MB each) without asking.
