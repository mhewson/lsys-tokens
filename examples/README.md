# examples/

Small demo consumers of the core contract, one npm workspace each (`examples/*`). Empty at present: the old web viewer became `apps/viewer` (v0.7). Unlike `apps/`, examples are not maintained products; they show how a tool reads `core/dist/`.

## Contract with neighbours
Same as `apps/`: read only `@lsys-tokens/core/...` package exports, never paths into `core/`. See `docs/ARCHITECTURE.md` (the contract).

## Before adding one
A folder with its own `package.json` and a `README.md` (context-check requires it). Keep it small and say which `dist/` target it reads.
