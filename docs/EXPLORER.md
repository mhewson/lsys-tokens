# The explorer: how to read it

*For anyone learning the data by looking at it. Open it with `npm run dev`, then go to `/explore/` (the "Explorer" link at the top of every page on that server). It draws `core/dist/graph/graph.json`, which is built only from the records in `core/canonical/`, so it cannot show a link the data does not hold.*

## The idea in one paragraph
Everything in the data is a **record**, and records point at each other by id. A plant says which **parts** it uses; a part has **props** (settings it can have); a **token** (a named value, like the angle between pinnae) fills a prop; a token rests on a **measurement** or on nothing but a hand estimate; and the words they use (an angle, a leaflet, pinnate) come from a shared **vocabulary**. The explorer draws those pointers.

## The six tabs
| Tab | Question it answers |
|---|---|
| **Canvas** (opens first) | What does it look like as connected boxes? Each record is a box with its properties as rows, in the style of Token Studio or a node editor: environment values and measurements feed tokens, tokens plug into the props of parts, parts nest and are used by plants. Wire colour is how the value was obtained. Drag boxes by their title, drag the background to pan, scroll to zoom, click a box for its links; tick the box to add the quality each prop states. Empty props are red; the drivers box is dashed and empty. |
| **Layers** | What is stacked on what? Plants and parts on top, tokens, vocabulary and evidence below. Click a box and its links are drawn to everything it points at or is pointed at by; the side panel says each link in words. The top band, **Drivers**, is empty on purpose: it is where climate, soil, pests and fungi will sit (docs/DRIVERS.md), so the picture shows what is missing as well as what is there. |
| **Parts and props** | How do parts nest and what fills each prop? Each part is a card inside the part that includes it. Each prop row shows the token that fills it (or says that nothing does). The table underneath shows what each plant imports: which parts it uses and which tokens it supplies. |
| **Regroup** | What if I sort the same parts a different way? Choose a grouping (by role, by botanical term, by what the props describe, by plant, by what the props rest on, by depth), optionally crossed with a second. A part that sits in several boxes, or a box whose parts land in different boxes of the other grouping, is a crossover. |
| **Response chains** | If something changes, what responds? An **illustration**, not data: see below. |
| **Gaps** | What is empty? Counts computed from the graph each time: plants with no parts, props nothing fills, tokens that are only hand-set. |

## What the colours mean
Colour is **how the value was obtained**, not whether it looks important. Green is measured (5 or more images). Amber is provisional (some images, fewer than 5; none today). Dashed grey is hand-set and unverified: a guess someone wrote down and nobody has measured. Blue is from a public source (an ontology term, a taxon name, a specimen record). Teal is a grid-cell value read from a dataset, not taken at the site. Purple is a model's prediction. Dotted red is a proposal that no record backs. Today **2 of 37 tokens are measured**, and the page says so under Gaps.

## Response chains: read with care
The "more sun on a frond" chain shows what the *question* would touch: a cause (light, which is not yet a recorded driver), a part, some candidate tokens. Nothing in the data says light changes any of them, and every arrow says so ("no data"). The chains for #139 (a signal up the rachis) and #118 (a what-if run) are sketches of issues that are not built. The file behind them is `scripts/explorer/chains.json`; every record it names is checked to exist by `npm run check:explorer`. If a chain ever becomes real, it should become records and leave that file.

## What it cannot do yet
- **Regrouping by a broader botanical class** (leaf, organ, shoot) needs the Plant Ontology's own is-a tree, which is not in the data; only the term each part maps to is. Tracked as a follow-up.
- **Only five parts exist, for one plant.** The regrouping machinery works, but five parts cannot show much. Bracken and Douglas fir have no parts yet (#186).
- It is read-only. Nothing here edits a record.
