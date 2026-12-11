# Notes for Claude

The owner is on a small plan: read only the files a task needs, avoid big data pulls, no subagents, ask before anything expensive.

## Read first, by task
- Any task: `README.md` (flow, changelog). The backlog is GitHub issues labelled `for-claude`; read the issue you were given. GitHub GraphQL is blocked in Claude sessions, so use `gh api repos/mhewson/lsys-tokens/...` (REST).
- Record shape or a new kind: `docs/SCHEMA.md`, `core/canonical/schema.json`.
- New or changed source: `docs/ARCHITECTURE.md`, the relevant `core/intake/<name>.py`.
- New or changed output: `docs/TARGETS.md`, `core/build/build.mjs`, one existing `core/build/targets/*.mjs` as a model.
- L-system values or aliases: `core/sources/hand/*.json` (data, not code).

## Don't read unless needed
`core/sources/po/po.obo` (1.3 MB) and `core/sources/dwc/dwc_terms.csv` (1.3 MB): grep them. `core/dist/` and `core/canonical/*.json` are generated: inspect with a one-line script, not a full read.

## Rules
- Layout: `core/` (data platform), `apps/*` (maintained consumers), `examples/*` (demo consumers), `docs/` at the root. npm workspaces; run scripts from the root.
- Flow is one way: sources → canonical → dist. Targets read only canonical.
- Consumers (`apps/`, `examples/`) use only the contract via `@lsys-tokens/core/...` package exports, never relative paths into `core/` or its code.
- Every hand-set value stays `status: unverified` with provenance; the validator enforces it.
- Outputs must be deterministic: no timestamps in canonical or dist.
- No platform is the default (see docs/DECISIONS.md 0005).
- After changes: `npm run all`, update README changelog, close or comment on the issue, add a decision to `docs/DECISIONS.md` if a choice would surprise a reader.
- Don't run `npm run fetch -- po` or `dwc` (1.3 MB each) without asking.

## Network
A session's shell reaches only hosts on the owner's claude.ai allowed-domains list. If a host is refused, ask the owner to add it (the setting wants the bare host name, e.g. `ipt.pnwherbaria.org`, no `https://` or path); don't hunt for another host serving the same thing.
- Used by adapters: `api.gbif.org` (gbif, measurements metadata), `ipt.pnwherbaria.org` (dwca archive), `purl.obolibrary.org` (po, ask first), `raw.githubusercontent.com` (dwc terms, ask first).
- Lookups: `www.ebi.ac.uk` (OLS ontology search, `/ols4/api/search`; worked 2026-12-11, can return 403 on bursts, so pause between calls).
- Measurement images: `inaturalist-open-data.s3.amazonaws.com` (iNaturalist), `media01.symbiota.org` (VT and other SEINet herbaria). Use smaller renditions (iNat `medium`, herbarium `_lg`).
- Known to refuse direct downloads with HTTP 403 (2026-12): `biorepo.neonscience.org` (NEON), UCHT images under symbiota's sernec path. Skip these when selecting images rather than retrying.
