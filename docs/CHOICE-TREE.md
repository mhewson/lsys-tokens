# The choice tree: which choices narrow which plants

**Status:** design note (thread on #188, owner's request of 2026-12-19). Nothing here changes `core/`, a schema or an output. Companion to `docs/PROP-NARROWING.md` (the rule) and `docs/CROWN-BEARINGS.md`.

## 1. The question
Why are frond, leaf and needle different words, and at which choice does picking something filter out the plants that could be built (pick "frond", lose apple and fir)? The owner's reading, which this note adopts: the lower choices are **buckets that each offer a subset of options to the higher-level parts**. A choice is a **gate**: it decides what the next level may offer.

## 2. What the Plant Ontology (PO) says, checked in the held snapshot
- `leaf` (PO:0025034) is a phyllome that is not tied to a reproductive structure. `vascular leaf` (PO:0009025) is a leaf in a vascular plant.
- `simple leaf` (PO:0020042, undivided lamina) and `compound leaf` (PO:0020043, two or more leaflets) are both `is_a` vascular leaf. `leaflet` (PO:0020049) is a `part_of` compound leaf.
- **PO gives `frond` and `needle-like leaf` only as NARROW synonyms of vascular leaf**, with no term or is-a link of their own. So in PO, frond and needle are not separate structures. They are everyday words for a vascular leaf with a certain form, used for certain groups of plants. The repo's `alias.frond` goes one step further and maps frond to compound leaf (decision recorded with the alias).
- **PO does not hold the lineage** (spore plant versus seed plant). It is an anatomy ontology; lineage is taxonomy (the project already holds GBIF taxa).

## 3. The gates, in order
Sources: PO ids where PO says it, "general botany" where it does not (those rows need a citation before anything is stored).

| # | Gate (choice) | Offers next | Filters out | Source |
|---|---|---|---|---|
| 1 | vascular plant | shoots, leaves, vascular tissue | mosses and liverworts | general botany |
| 2 | seed plant or spore plant | seed plants: cones or flowers, simple or compound leaves; spore plants: sporangia, fronds and (in other groups) microphylls | the other lineage (the step that separates fern from apple and fir) | general botany; taxon records |
| 3 | a lateral organ on a shoot axis | leaf, branch, stem | | PO (shoot axis, branch, leaf) |
| 4 | leaf form: simple or compound; if compound, how many times divided | arrangement and branching props; leaflets (part_of compound leaf) | simple-leaf plants lose `leaflet`, `pinnule` | PO (0020042, 0020043, 0020049) |
| 5 | arrangement along the axis | alternate, opposite, whorled, spiral | the other patterns | repo states (`lateral-arrangement`) |
| 6 | a named part, such as `frond` | the props that part defines, narrowed again by the part (decision `PROP-NARROWING`) | everything the part does not offer | repo part records |

**Reading:** "leaf" (gate 3) removes nothing. "Frond" removes most seed plants, but only because the word bundles gate 4 (compound) with gate 2 (fern lineage). The word hides two gates.

## 4. Where it is not a clean tree
Some choices cross: deciduous or evergreen and the leaf's arrangement both shape a crown without one containing the other; "needle" fits gate 4 (simple, narrow) and a group of conifers, not a gate of its own. So the structure is a set of gates with some crossings. `docs/PART-FIRST.md` already holds the part side; the gates above would sit in the vocabulary layer.

## 5. What would change in the data (proposal, not built)
- **A gate is a vocabulary record** (a new kind or a typed `structure` relation) that says: given this choice, these options are offered. Its basis is a PO term, a taxon, or general botany, with status `unverified` where no source is held.
- **The explorer's Canvas** would draw a gate as a box and the options it allows as its wires, so picking `frond` visibly removes branches.
- **A part's props are narrowed by the gates above it**, which makes the family, component, plant rule of `PROP-NARROWING.md` one chain: lineage, leaf form, part, plant.
- **#205** (the PO is-a tree in canonical) is the first dependency: it gives gates 3 and 4 a held source.

## 6. Limits
Gates 1, 2 and 5 are from general botany, not a source held here, so they are drawn as proposals until cited. Fern groups differ (some ferns have simple fronds), and "needle" is also used outside conifers. A choice tree of this kind is a teaching model, not a classification.

## 7. Open questions for the owner
1. Is a gate a new record kind, or a relation between existing ones? Suggest a relation, to avoid a new kind.
2. Which lineage source: GBIF taxa already held, or a separate trait source (ETS, `docs/DRIVERS.md`)?
3. Start with the fern branch only (gates 1 to 6 for the sword fern), or draw all three held plants?
