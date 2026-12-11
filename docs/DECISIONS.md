# Decisions

Short records of choices that shape the project. Newest last. Add one when a choice would surprise someone reading the code.

## 0001: Canonical is the source of truth, not an output (v0.3)
Outputs are built only from `canonical/`; nothing builds from `sources/` directly. Canonical is committed and reviewed in diffs, so every change in meaning is visible in one place before it reaches any consumer. Before v0.3 it sat in `out/` beside the exports, and occurrences skipped it entirely.

## 0002: Our own record shape, not DTCG, for canonical (v0.3)
Canonical holds things that are not design tokens (occurrences, ontology mappings) and needs provenance and status on everything. DTCG is one view of it, produced by a target. We borrow DTCG's `{reference}` syntax because it is simple and already understood by token tools.

## 0003: Fetch and normalize are separate steps (v0.3)
Only `fetch()` touches the network, and it saves responses unchanged. `normalize()` is offline and repeatable. Builds are reproducible from the repo alone, and refreshing a source is a deliberate act that shows up as a diff in `sources/` and then `canonical/`.

## 0004: Hand values are a source, and never active (v0.3)
Values we set ourselves live in `sources/hand/` as data, not in code, and go through normalize like everything else. The validator rejects a hand value marked `active`; it only becomes active when replaced by a measured value with real provenance.

## 0005: Targets by consumer, not by platform (v0.3)
Each target exists because a kind of consumer reads that format with their own tools. No platform is built in as the default. The web viewer is an example under `examples/`, not part of the build.

## 0006: Style Dictionary for tokens only (v0.3)
Style Dictionary transforms the design-tokens output and is where other token platforms get added. Record-shaped outputs (Darwin Core, linked data, tables) use small plain exporters, because forcing records through a token pipeline would bend both.

## 0007: Python for intake, Node for build (v0.3)
Intake stays in the Python standard library (no install needed to normalize). Build uses Node because Style Dictionary is a Node package. Each runtime touches only its own stage, joined by canonical JSON.

## 0008: dist/ is committed (v0.3)
Outputs are deterministic (no build timestamps), so committing them costs only real diffs, and consumers can take files without installing anything. CI fails if `dist/` is out of date.

## 0009: Monorepo with a published contract; GUI stays in-repo for now (v0.4)
The data platform moved to `core/`; consumers live in `apps/` (maintained) and `examples/` (demos), joined by plain npm workspaces (no Turborepo/Nx at this size). Consumers read only the contract, `core/dist/` plus `canonical/schema.json` versioned by `manifest.json` `schemaVersion`, through `@lsys-tokens/core` package exports, so a relative path into `core/` or an import of its code fails. The GUI (#3) starts in `apps/viewer` and moves to its own repository only once the contract is stable; until then one repo keeps contract changes and their consumers in the same PR. Source paths inside `core/` (`intake/`, `build/`) did not change, so their `ROOT` constants needed no edit.

## 0010: L-Py export carries length as a parameter, not `'` (v0.5)
Our grammars use `'` to shrink the length of what follows. L-Py has no documented primitive for that, and its docs don't say whether its scale primitives (`@Di`, `@Dd`) change `F` length, so the `plant-modelling` target rewrites every rule parametrically: `A` becomes `A(l)`, `F` becomes `F(l)`, and `'A` becomes `A(l*SHRINK)`. Drawn lengths are identical to the web viewer's (checked by deriving both). Angles are written as named constants (`FROND_SPREAD = 14`) holding the resolved token value, so the file stays readable and traceable to its token while the turn itself is explicit. `L` maps to L-Py's predefined leaf `~l`; turns stay in one plane, as in the viewer. Branch width is not exported.

## 0011: A parameter is active only as the median of measurement records (v0.6)
Measured values come from a new source, `sources/measurements/`: GBIF media metadata (fetched, no images) plus `measurements.json`, edited by whoever measures, one entry per image with its licence, the points measured and the method. Each becomes a `measurement` record, a new kind, so every number has its own provenance and can be checked or dropped. The parameter's value is the median of its measurements, not the mean, because a few photos with perspective or pressing distortion should not drag it. The hand estimate is kept in `context.handEstimate` so the change shows in diffs. Images are not committed, only their IRIs; only CC0 and CC BY 4.0 images count. Measurement records are kept in the design-tokens output (unlike occurrences): a measured angle's `$extensions` reference them, and DTCG references must resolve.
