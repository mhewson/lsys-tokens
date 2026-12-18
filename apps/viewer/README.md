# apps/viewer

First-party GUI for lsys-tokens: pick a species, adjust its angle tokens, and watch the plant regrow. A **consumer** of the core contract, not an output (docs/DECISIONS.md 0012).

- Stack: React, TypeScript, Tailwind CSS v4, [shadcn/ui](https://ui.shadcn.com) (components in `src/components/ui/`, on Radix), Vite.
- Data: `@lsys-tokens/core/dist/design-tokens/tokens.dtcg.json` and `@lsys-tokens/core/manifest.json`, via package exports only. `src/lib/tokens.ts` resolves `{references}` and checks `schemaVersion` (built for `0.22`; `test/schema.mjs` fails when it drifts from the manifest, bump it after checking what changed).
- Renderer: `src/lib/lsystem.ts`, ported unchanged in behaviour from the old `examples/web-viewer`.
- Grammar: `src/lib/grammar.ts` expands parametric grammars (docs/GRAMMAR.md). `npm run test -w apps/viewer` (also in the root `npm run all`) holds it to the shared conformance grammar, `@lsys-tokens/core/grammar-conformance.json`. A grammar whose rules stop by condition (sword fern) stops growing past its `iterations`, whatever the slider says.
- Downloads: a Download section links every `dist/tables/*.csv`, `LICENCE-AND-CITATION.txt` a client-side ZIP of all, and the other formats: `tokens.dtcg.json` and the Darwin Core `archive.zip` (`src/lib/downloads.ts`, `zip.ts`; decisions 0043, 0045). Files come from the package exports via Vite `?url`, so a new table in `dist/tables` must be added to `downloads.ts` (`npm run test -w apps/viewer` fails otherwise).

From the repo root:

```
npm install            # once
npm run dev            # viewer at / plus the rendered docs at /docs/ (scripts/dev.mjs)
npm run viewer:dev     # viewer dev server alone
npm run viewer:build   # typecheck + build to apps/viewer/dist/ (not committed)
```

Adding a shadcn component later: `npx shadcn@latest add <name>` from this folder (`components.json` is set up).
