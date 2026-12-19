# Props as narrowing: family, component, plant

**Status:** design note and audit only (thread on #188, owner's request of 2026-12-19). No `core/` change; every shape is a proposal. Companion to `docs/CROWN-BEARINGS.md`.

## 1. The rule
The owner's model, borrowed from colour in a design system: a **family** holds every option, a **semantic** layer culls it to what a use supports, and the user picks from what is left. Applied to a prop, and applied again to the parts a prop is made of ("sub-atomic values follow the same rule"):

| Layer | Colour example | Here (crown spread) | Says |
|---|---|---|---|
| Family | the colour scale, all hues | `quality.crown-azimuth`: any angle, 0 to 360 degrees | what the thing is, and everything it could be |
| Semantic | "action colour" culls the scale | `part.crown` prop `spread`: what a crown with its fronds can support | what this component allows |
| Choice | a brand picks one | `plant.polystichum-munitum` fills it with 33.7 degrees | what this plant uses, inside the semantic range |
Evidence sits beside the choice (the measured min and max, n), not inside the rule: it says what real plants do, not what is allowed.

## 2. Audit: what the data narrows today
Every prop of the five parts, and the quality it rests on (checked in `part.json`, `quality.json`, `state.json`):

| Prop | Family (quality) | Semantic limit on the prop | Plant choice | Verdict |
|---|---|---|---|---|
| `crown.spread` | crown-azimuth: continuous, deg | none (only `required`) | 33.7 deg, measured (16 images, 18.7 to 60.5) | family only; no semantic layer |
| `crown.frondCount` | none (no quality) | `minimum 1`, default 5 | fixed by the axiom | no family; one static limit |
| `frond.dissection` | dissection: 4 states (simple, pinnate, bipinnate, tripinnate) | enum culled to pinnate, bipinnate | pinnate | **all three layers present**; the model case |
| `frond.branchingMode` | branching-mode: 2 states | enum culled to monopodial | monopodial | all three layers |
| `frond.length` | derivation-depth: count | `minimum 1` | 14, hand-set | family and one limit |
| `frond.taper` | segment-length-ratio: ratio | 0 to 1 | 0.93, hand-set | family and a static range |
| `pinna.insertion` | insertion-angle: continuous, deg | none (only `required`) | 74.3 deg, measured (12) | family only |
| `pinnule` | none | no props yet | none | empty |
| `rachis-axis` | none | no props yet | none | empty |

**Reading:** categorical props (states) already follow the rule fully, because a state list is a family and `enum` is the cull. Continuous props (angles, ratios) do not: they hold a family and a choice, with no semantic layer between. Two parts (pinnule, rachis axis) have no props, and `frondCount` has no family at all.

## 3. Proposed shape (not built)
- **A family on every quality**, stating its whole range: unit, scale, and for a continuous one its `domain` (for an angle, 0 to 360). Categorical qualities already have it as their states.
- **A semantic limit on a part prop**, written as `range` (continuous) or `enum` (categorical), next to `minimum` and `maximum`. A range may be **derived** from siblings: `spread * frondCount <= 360` for a full ring, or a width-based packing limit. Each limit carries its basis (geometry, literature, hand-set) and a status, so a guessed limit is `unverified`.
- **A plant's choice is checked against both** the semantic range and its own measured spread; the validator fails a value outside the first and warns on one outside the second.
- **Sub-atomic values:** a prop made of values (a crown's fronds' bearings, a frond's pinna angles at five positions, `context.parts` today) is the same rule one level down: the whole is constrained by what its members allow, and the members by their own family. The note `CROWN-BEARINGS.md` is the worked example.

## 4. What would break or be learned
- #215 would have been caught: `spread` of 33.7 with two turns between fronds gives a 270 degree fan, outside a stated limit.
- A state list that has more members than any part allows (dissection lists `simple` and `tripinnate`; no part allows them) becomes visible as an unused option, not a silent one.
- Props with no quality (`frondCount`, and the numbers #182 found no part can hold) have no family to narrow, so they are listed as gaps.

## 5. Open questions for the owner
1. Which props first? Suggest `crown.spread` (angle, measured) and `frond.taper` (ratio, hand-set).
2. May a semantic limit be a derived formula (a constraint between props), which is a schema feature, or only a static range for now?
3. Where does the family live for a prop with no quality (`frondCount`): a new quality, or stay a plain integer?

## 6. Function categories as the semantic layer (owner's proposal, 2026-12-19)
The semantic layer need not be written prop by prop. **Categories by function** (growth, reproduction, defence, nutrition, structure and support) can be the semantic groups themselves, as an "action colour" group culls the colour scale for every use at once:

| Layer | Colour | Plant props |
|---|---|---|
| Family | the full scale | a quality: every value it could take |
| Semantic group | action, danger, surface | a **function category**: which qualities serve it, and the range each allows |
| Choice | a brand's value | a plant's value, inside its function group's range |

- A quality carries a `function` tag; a part prop inherits its group's limits unless it states tighter ones. Defence would gather toxicity (a chemical trait of a named tissue), spines (a modified leaf), hairs and toughness, and disease resistance (an interaction with a named pathogen, not a prop; see `docs/DRIVERS.md`).
- The same tag drives the explorer's Regroup tab, so "by function" is a view of the data, not a second list to maintain.
- Cautions: a conifer needle is mainly a photosynthetic leaf, not a defence, so the tag belongs to a quality of a part, never to the word "needle". Traits vary by tissue and by consumer, so each needs its tissue and, for toxicity or resistance, its partner named.
- Not built. Suggested first step: tag the eight existing qualities (all structural or growth) and see whether any group is empty or crowded. Related: the trait model in `research/ets-fit.md` (Ecological Traitdata Standard).
