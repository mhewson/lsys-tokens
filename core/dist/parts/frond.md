# frond (`part.frond`)

Generated from `canonical/` (schema 0.23, data 0.3.0) by the `parts` target. Do not edit; change `sources/parts/` and rebuild.

> The compound leaf of a fern: a rachis bearing pinnae.

Part version `0.1.0` · role organ · status **unverified** (hand-mapped: hand-mapping, 2026-12-17).

## Anatomy

**Ontology:** `PO:0020043` compound leaf ([PO](http://purl.obolibrary.org/obo/PO_0020043)), match `skos:broadMatch`; our name for it: "frond".

**Includes:** required [rachis axis](rachis-axis.md); optional [pinna](pinna.md); excluded on purpose `part.sorus`.
> part.sorus (spore clusters) is named so a reviewer can see it was left out on purpose: no grammar or measurement uses it.

**Slots:**

| Slot | Accepts | Min | Max | Arrangement |
|---|---|---|---|---|
| `part.frond.slot.pinnae` | [pinna](pinna.md) | 0 | no limit | arrangement of lateral organs along an axis (`quality.lateral-arrangement`), alternate (`state.lateral-arrangement.alternate`), distichous (180 deg) (`state.divergence-angle.distichous`) |

**Used in:** [fern crown](crown.md) (`part.crown.slot.fronds`).

## Properties

What a plant may set. A property takes a shared quality; the value comes from the plant, never from the part.

| Prop | Quality | Type | Unit | Range / enum | Default | Meaning |
|---|---|---|---|---|---|---|
| branchingMode | `quality.branching-mode` | state |  | monopodial | monopodial (`state.branching-mode.monopodial`) | Whether the rachis apex keeps growing while laterals branch off |
| dissection | `quality.dissection` | state |  | pinnate (once-pinnate), bipinnate | pinnate (once-pinnate) (`state.dissection.pinnate`) | How many levels of lateral-bearing axes the frond has; selects which sub-parts exist (variants.json) |
| length | `quality.derivation-depth` | integer | count | min 1 |  | Growth steps of the rachis apex (grammar `iterations`) |
| taper | `quality.segment-length-ratio` | number | ratio | min 0, max 1 |  | Each growth step's length as a fraction of the one before |
| widthRatio | `quality.width-ratio` | number | ratio | min 0, max 1 |  | Each growth step's width as a fraction of the one before (grammar `widthRatio`; drawing width only) |

## Geometry

How each plant draws this part: the grammar module (from the binding) and the angle, ratio and count values that shape it, with the turn symbols that use them.

| Plant | Drawn as | Geometric prop | Value | Turn symbols | Status | Provenance |
|---|---|---|---|---|---|---|
| western sword fern | by its sub-parts: `A` (rachis axis) | length | 14 count | not a turn | unverified | hand-estimate, 2026-12-10 |
| western sword fern | by its sub-parts: `A` (rachis axis) | taper | 0.93 ratio | not a turn | unverified | hand-estimate, 2026-12-10 |
| western sword fern | by its sub-parts: `A` (rachis axis) | widthRatio | 0.7 ratio | not a turn | unverified | hand-estimate, 2026-12-10 |
| bracken | by its sub-parts: `A` (rachis axis) | length | 9 count | not a turn | unverified | hand-estimate, 2026-12-10 |
| bracken | by its sub-parts: `A` (rachis axis) | taper | 0.85 ratio | not a turn | unverified | hand-estimate, 2026-12-10 |
| bracken | by its sub-parts: `A` (rachis axis) | widthRatio | 0.7 ratio | not a turn | unverified | hand-estimate, 2026-12-10 |

## Behaviour

Variants switch slots on or off by a prop configuration; a slot may repeat or fan.

| When | Slot | Then | Note |
|---|---|---|---|
| dissection = pinnate (once-pinnate) | `part.pinna.slot.pinnules` | excluded |  |
| dissection = bipinnate | `part.pinna.slot.pinnules` | included | Bracken's case. Switching it on brings in part.pinnule, whose insertion prop the plant fills; nothing else changes. |

- `part.frond.slot.pinnae`: may be empty.

## Tokens

Every token a plant uses to fill a prop of this part: the value, its status and where it came from.

| Plant | Prop | Token | Value | Status | Provenance |
|---|---|---|---|---|---|
| western sword fern | dissection | `lsystem.polystichum-munitum.descriptor.dissection` | pinnate (once-pinnate) (`state.dissection.pinnate`) | unverified | hand-estimate, 2026-12-11 |
| western sword fern | branchingMode | `lsystem.polystichum-munitum.descriptor.branching-mode` | monopodial (`state.branching-mode.monopodial`) | unverified | hand-estimate, 2026-12-11 |
| western sword fern | length | `lsystem.polystichum-munitum.iterations` | 14 count | unverified | hand-estimate, 2026-12-10 |
| western sword fern | taper | `lsystem.polystichum-munitum.shrink` | 0.93 ratio | unverified | hand-estimate, 2026-12-10 |
| western sword fern | widthRatio | `lsystem.polystichum-munitum.widthRatio` | 0.7 ratio | unverified | hand-estimate, 2026-12-10 |
| bracken | dissection | `lsystem.pteridium-aquilinum.descriptor.dissection` | bipinnate (`state.dissection.bipinnate`) | unverified | hand-estimate, 2026-12-11 |
| bracken | branchingMode | `lsystem.pteridium-aquilinum.descriptor.branching-mode` | monopodial (`state.branching-mode.monopodial`) | unverified | hand-estimate, 2026-12-11 |
| bracken | length | `lsystem.pteridium-aquilinum.iterations` | 9 count | unverified | hand-estimate, 2026-12-10 |
| bracken | taper | `lsystem.pteridium-aquilinum.shrink` | 0.85 ratio | unverified | hand-estimate, 2026-12-10 |
| bracken | widthRatio | `lsystem.pteridium-aquilinum.widthRatio` | 0.7 ratio | unverified | hand-estimate, 2026-12-10 |

## Uncertainty

How well founded each filled value is. `hand-set` means an unverified estimate with no measurement behind it; spread is the half interquartile range of per-image medians once there are 5 images (decision 0025).

| Plant | Prop | Basis | n | Median | Spread (IQR) | Range |
|---|---|---|---|---|---|---|
| western sword fern | dissection | hand-set | 0 | pinnate (once-pinnate) (`state.dissection.pinnate`) | none | none |
| western sword fern | branchingMode | hand-set | 0 | monopodial (`state.branching-mode.monopodial`) | none | none |
| western sword fern | length | hand-set | 0 | 14 count | none | none |
| western sword fern | taper | hand-set | 0 | 0.93 ratio | none | none |
| western sword fern | widthRatio | hand-set | 0 | 0.7 ratio | none | none |
| bracken | dissection | hand-set | 0 | bipinnate (`state.dissection.bipinnate`) | none | none |
| bracken | branchingMode | hand-set | 0 | monopodial (`state.branching-mode.monopodial`) | none | none |
| bracken | length | hand-set | 0 | 9 count | none | none |
| bracken | taper | hand-set | 0 | 0.85 ratio | none | none |
| bracken | widthRatio | hand-set | 0 | 0.7 ratio | none | none |

## Examples

| Example | Kind | Plant | Seed | Chooses | Status | Provenance |
|---|---|---|---|---|---|---|
| `example.frond.bracken-bipinnate` | instance | bracken |  | dissection = bipinnate; branchingMode = monopodial; `part.frond.slot.pinnae` ← plant default | unverified | hand-mapping, 2026-12-19 |
| `example.frond.pinnae-default-draw` | slotContent | western sword fern |  | `part.frond.slot.pinnae` ← [pinna](pinna.md) | unverified | hand-mapping, 2026-12-18 |
| `example.frond.sword-fern-seed-7` | instance | western sword fern | 7 | dissection = pinnate (once-pinnate); `part.frond.slot.pinnae` ← plant default | unverified | hand-mapping, 2026-12-18 |

- `example.frond.bracken-bipinnate`: A bracken frond: twice divided, so the pinnae slot brings in pinnules; one growing apex, no stochastic draw.
- `example.frond.pinnae-default-draw`: What the frond's pinnae slot holds by default: a pinna at each alternate position, drawn full, short or missing by the plant's three hand-estimated shares.
- `example.frond.sword-fern-seed-7`: One frond grown with the stochastic pinna draw, to show the gaps and short pinnae the shares produce.

## History

Part version `0.1.0`, authored hand-mapping, 2026-12-17, status unverified. The part carries only its version here: what changed between versions is in [docs/CHANGELOG.md](../../../docs/CHANGELOG.md) and [docs/DECISIONS.md](../../../docs/DECISIONS.md), which targets do not read (they read canonical only).

---
Relationships on this page, as ids: includes part.rachis-axis, part.pinna; slots part.frond.slot.pinnae; used in part.crown.slot.fronds; plants plant.polystichum-munitum, plant.pteridium-aquilinum.
