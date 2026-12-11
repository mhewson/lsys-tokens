# apps/

Maintained consumers of the core contract, each its own npm workspace (`apps/*`) with its own dependencies. Not part of the platform: nothing here is read by `core/`, and no app's dependencies reach it.

| App | What |
|---|---|
| `viewer/` | React + shadcn/ui GUI: pick a species, adjust its angle tokens, watch it regrow. See its README |

## Contract with neighbours
Read only `@lsys-tokens/core/...` package exports (`dist/*`, `schema.json`, `manifest.json`), never relative paths into `core/`. Check `manifest.json` `schemaVersion` and refuse to run against one the app wasn't built for. See `docs/ARCHITECTURE.md` (the contract) and `docs/DECISIONS.md` 0009, 0012.

## Before changing
The app's own README. A new app: a folder with `package.json` and a `README.md` (context-check requires it), and a build step in `.github/workflows/build.yml`.

## Don't read
`*/node_modules/`, `*/dist/` (build output, not committed).
