# apps/viewer

First-party GUI for lsys-tokens: pick a species, adjust its angle tokens, and watch the plant regrow. A **consumer** of the core contract, not an output (docs/DECISIONS.md 0012).

- Stack: React, TypeScript, Tailwind CSS v4, [shadcn/ui](https://ui.shadcn.com) (components in `src/components/ui/`, on Radix), Vite.
- Data: `@lsys-tokens/core/dist/design-tokens/tokens.dtcg.json` and `@lsys-tokens/core/manifest.json`, via package exports only. `src/lib/tokens.ts` resolves `{references}` and checks `schemaVersion` (built for `0.4`).
- Renderer: `src/lib/lsystem.ts`, ported unchanged in behaviour from the old `examples/web-viewer`.

From the repo root:

```
npm install            # once
npm run viewer:dev     # dev server
npm run viewer:build   # typecheck + build to apps/viewer/dist/ (not committed)
```

Adding a shadcn component later: `npx shadcn@latest add <name>` from this folder (`components.json` is set up).
