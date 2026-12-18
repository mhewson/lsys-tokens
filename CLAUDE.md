# Notes for Claude (and any agent)

This file is the router: rules, budget, and what to read for each task. What a folder is, its contract and what not to read there live in that folder's `README.md`. Docs index and cold-start reading order: `docs/README.md`. Convention: docs/DECISIONS.md 0018.

## Budget
The owner is on a small plan: read only the files your task's row names (plus the issue), avoid big data pulls, no subagents, ask before anything expensive. Each row's must-read set stays under 40 KB; `npm run context-check` enforces it.

## Read first
The backlog is GitHub issues labelled `for-claude`; read the one you were given and the files its "Read first" names. GitHub GraphQL is blocked in Claude sessions, and `gh pr create`, `gh issue view` and most other `gh` subcommands use it, so they fail. Use REST through `gh api repos/mhewson/lsys-tokens/...`; open a PR with `gh api repos/mhewson/lsys-tokens/pulls -f title=... -f head=<branch> -f base=main -f body=...`.

| Task | Read |
|---|---|
| Any task | `README.md` |
| Record shape or a new kind | `docs/SCHEMA.md`, `core/canonical/README.md`, `core/canonical/schema.json` |
| New or changed source | `docs/ARCHITECTURE.md`, `core/intake/README.md`, `core/intake/<name>.py` |
| New or changed output target | `docs/TARGETS.md`, `docs/SCHEMA.md` (where a record keeps its unit, status, provenance), `core/build/README.md` (lists the `lib.mjs` helpers), `core/build/build.mjs`, `core/build/targets/tables.mjs` (a short target, as a model; read the one you change instead if it exists) |
| Measurement protocol, landmarks, computed angles | `docs/MEASUREMENT.md`, `core/intake/measurements.py`, `core/intake/angles.py`, `core/sources/measurements/selection.json` |
| Validator rule or its fixtures | `core/check/README.md`, `core/intake/validate.py`, `docs/SCHEMA.md` (grammar rules: also `docs/GRAMMAR.md`) |
| L-system values or aliases | `core/sources/README.md`, `core/sources/hand/*.json` (data, not code), `docs/GRAMMAR.md` (rule shape and expressions) |
| The viewer app | `apps/viewer/README.md`, `docs/ARCHITECTURE.md` (the contract) |
| Grammar language or an evaluator | `docs/GRAMMAR.md`, `core/intake/grammar.py`, `core/check/README.md` |
| Context rules (`left` / `right`) | `docs/GRAMMAR.md`, `docs/GRAMMAR-CONTEXT.md`, `core/intake/grammar.py` |
| Stochastic rules, seeds (`probability`) | `docs/GRAMMAR.md`, `docs/GRAMMAR-STOCHASTIC.md`, `core/intake/grammar.py` |
| Why something is the way it is | `docs/README.md`, then grep the `## NNNN:` headings of DECISIONS.md and read only the relevant entries |
| The explorer page or the graph | `docs/EXPLORER.md`, `scripts/explorer/README.md`, `core/build/targets/graph.mjs` |
| Repo conventions, routing, this file | `docs/README.md`, `core/check/context_check.py` |

## Don't read unless needed
`core/sources/po/po.obo` (1.3 MB) and `core/sources/dwc/dwc_terms.csv` (1.3 MB): grep them. `core/dist/` and `core/canonical/*.json` (except `schema.json`) are generated: inspect with a one-line script, not a full read.

## Rules
- Layout: `core/` (data platform), `apps/*` (maintained consumers), `examples/*` (demo consumers), `docs/` at the root. npm workspaces; run scripts from the root.
- Flow is one way: sources → canonical → dist. Targets read only canonical.
- Consumers (`apps/`, `examples/`) use only the contract via `@lsys-tokens/core/...` package exports, never relative paths into `core/` or its code.
- Every hand-set value stays `status: unverified` with provenance; the validator enforces it.
- Outputs must be deterministic: no timestamps in canonical or dist.
- No platform is the default (see docs/DECISIONS.md 0005).
- A new folder under `core/`, `apps/` or `examples/` gets a `README.md` context file; a new doc gets a line in `docs/README.md`; a new validator rule gets fixtures in `core/check/fixtures/`.
- Every PR adds an entry to `docs/FINDINGS.md` (gap, finding, or where older process beat design-systems process; "none" with a reason is allowed) and is checked against the checklists in `docs/PERSONAS.md`: name the persona it serves and the one it neglects in the PR body. Docs-only PRs that change no canonical or dist value need no CHANGELOG entry.
- After changes: `npm run all` (runs context-check and conformance too), add a `docs/CHANGELOG.md` entry at the top, written as `vNEXT`, with any new decision headed `## 0NEXT:` (the owner runs `npm run stamp` after merging; CONTRIBUTING.md; schema, data and core versions stay hand-bumped) (read only its first 3 lines, `head -3`, which give the format; entries are very long lines), close or comment on the issue, file follow-up issues (see below), add a decision to `docs/DECISIONS.md` if a choice would surprise a reader (append only; mark superseded ones, don't edit them).
- Follow-ups: before finishing, open a `for-claude` issue (from `.github/ISSUE_TEMPLATE/for-claude.md`, via `gh api repos/mhewson/lsys-tokens/issues`) for each piece of work the task surfaced but didn't do: a gap, a limitation you noted, a deferred part. If an open issue already covers it, comment there instead. List them under "Follow-ups" in the PR body and the closing comment; say "none" if there are none. Don't file wishes or restate the issue's own non-goals.
- Backlog sweep, last step of every task, so the backlog never goes stale behind the work. One `gh api` call lists open issues with their bodies; grep them for the files, record kinds, rules and issue numbers you touched, rather than reading every issue. Answer each in the PR body under "Backlog sweep":
  1. **What did I update?** Files, record kinds, rules, outputs, decisions.
  2. **Which issues need updating?** Open issues whose "Read first", steps or acceptance now name something you changed, moved or replaced: edit the body, adding a dated line saying what changed and why (`> Updated YYYY-MM-DD after #N: …`).
  3. **Which issues have changed?** Now unblocked, newly blocked, partly done, overlapping, duplicated or superseded: change the body or labels to match, link the issue that changed it, and close a superseded one with a comment pointing at what replaced it.
  4. **Which issues need adding?** The follow-ups above.
  5. **What's next?** Choose the next open issue to work on (prefer `next`, unblocked, and the one that unblocks the most) and end the chat reply with a ready-to-paste prompt for it, e.g. `Work on issue #N in mhewson/lsys-tokens. Read CLAUDE.md first and follow its budget rules. Open a PR when done.`, plus anything to approve first (downloads, installs).
- Don't run `npm run fetch -- po` or `dwc` (1.3 MB each) without asking.

## Network
A session's shell reaches only hosts on the owner's claude.ai allowed-domains list. If a host is refused, ask the owner to add it (the setting wants the bare host name, e.g. `ipt.pnwherbaria.org`, no `https://` or path); don't hunt for another host serving the same thing.
- Used by adapters: `api.gbif.org` (gbif, measurements metadata), `ipt.pnwherbaria.org` (dwca archive), `purl.obolibrary.org` (po, ask first), `raw.githubusercontent.com` (dwc terms, ask first).
- Environment covariates (#33, owner approved point queries only, 2026-12-12): `rest.isric.org` (SoilGrids 2.0 point query; at most 5 calls a minute) and `climate-api.open-meteo.com` (CMIP6 climate API; free daily request limit, which a 30-year daily series per point uses up quickly: `fetch -- environment` resumes, asking only for points still missing). No whole rasters.
- Lookups: `www.ebi.ac.uk` (OLS ontology search, `/ols4/api/search`; worked 2026-12-11, can return 403 on bursts, so pause between calls).
- Measurement images: `inaturalist-open-data.s3.amazonaws.com` (iNaturalist), `media01.symbiota.org` (VT and other SEINet herbaria), `was.tacc.utexas.edu` (TEX) and `web.corral.tacc.utexas.edu` (BRIT); allowed 2026-12-12. TACC serves only full scans (9–13 MB each). Use smaller renditions (iNat `medium`, herbarium `_lg`).
- Known to refuse direct downloads with HTTP 403 (2026-12): `biorepo.neonscience.org` (NEON), UCHT images under symbiota's sernec path, `sweetgum.nybg.org` (NYBG; allowed, but its server answers 403 over HTTPS and times out over HTTP). Skip these when selecting images rather than retrying.
