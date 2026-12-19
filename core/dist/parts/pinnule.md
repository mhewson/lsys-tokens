# pinnule (`part.pinnule`)

Generated from `canonical/` (schema 0.22, data 0.3.0) by the `parts` target. Do not edit; change `sources/parts/` and rebuild.

> A division of a pinna in a twice-divided frond.

Part version `0.1.0` · role organ · status **unverified** (hand-mapped: hand-mapping, 2026-12-17).

## Anatomy

**Ontology:** no term maps to this part.

> No direct PO term here: in bracken the pinnule is the ultimate segment, a PO leaflet, but the sword fern never draws it, and a part's mapping must hold for every plant. Mapping left open on purpose (#54, #186).

**Slots:**

_none_

**Used in:** [pinna](pinna.md) (`part.pinna.slot.pinnules`).

## Properties

What a plant may set. A property takes a shared quality; the value comes from the plant, never from the part.

| Prop | Quality | Type | Unit | Range / enum | Default | Meaning |
|---|---|---|---|---|---|---|
| insertion | `quality.insertion-angle` | number | deg |  |  | Angle between a pinnule and the pinna axis it grows from |

## Geometry

How each plant draws this part: the grammar module (from the binding) and the angle, ratio and count values that shape it, with the turn symbols that use them.

| Plant | Drawn as | Geometric prop | Value | Turn symbols | Status | Provenance |
|---|---|---|---|---|---|---|
| bracken | `P` | insertion | 55 deg | `<` (+) `>` (-) | unverified | hand-estimate, 2026-12-10 |

## Behaviour

Variants switch slots on or off by a prop configuration; a slot may repeat or fan.

_none_


## Tokens

Every token a plant uses to fill a prop of this part: the value, its status and where it came from.

| Plant | Prop | Token | Value | Status | Provenance |
|---|---|---|---|---|---|
| bracken | insertion | `lsystem.pteridium-aquilinum.angle.pinnule-insertion` | 55 deg | unverified | hand-estimate, 2026-12-10 |

## Uncertainty

How well founded each filled value is. `hand-set` means an unverified estimate with no measurement behind it; spread is the half interquartile range of per-image medians once there are 5 images (decision 0025).

| Plant | Prop | Basis | n | Median | Spread (IQR) | Range |
|---|---|---|---|---|---|---|
| bracken | insertion | hand-set | 0 | 55 deg | none | none |

## Examples

_none_


## History

Part version `0.1.0`, authored hand-mapping, 2026-12-17, status unverified. The part carries only its version here: what changed between versions is in [docs/CHANGELOG.md](../../../docs/CHANGELOG.md) and [docs/DECISIONS.md](../../../docs/DECISIONS.md), which targets do not read (they read canonical only).

---
Relationships on this page, as ids: includes none; slots none; used in part.pinna.slot.pinnules; plants plant.pteridium-aquilinum.
