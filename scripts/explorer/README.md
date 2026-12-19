# scripts/explorer/

The explorer page (#188), served by `npm run dev` at `/explore/`. Dev tooling for people: it reads the built graph `core/dist/graph/graph.json` (never `canonical/`) and one hand-written illustration file. Not a consumer app: nothing here is maintained as a product, and it has no build step or dependency.

| File | What |
|---|---|
| `server.mjs` | middleware mounted by `scripts/dev.mjs`; serves the files below and the graph |
| `explorer.html`, `explorer.js` | the page: six tabs (canvas, layers, parts and props, regroup, response chains, gaps), plain JS and SVG |
| `canvas.js` | the Canvas tab: boxes with property rows and ports, wires, drag, pan, zoom |
| `chains.json` | the response-chain illustrations. Hand-written, **not canonical data**; every `ref` must be a node in `graph.json` |
| `explorer.test.mjs` | `npm run check:explorer`: the graph is self-consistent, drivers are shown as a gap, every chain ref exists |

Reader's guide: `docs/EXPLORER.md`. The graph is built by `core/build/targets/graph.mjs`. Don't read `graph.json` in full (100 KB).
