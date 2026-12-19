# needle (`part.needle`)

Generated from `canonical/` (schema 0.23, data 0.3.0) by the `parts` target. Do not edit; change `sources/parts/` and rebuild.

> A needle-shaped leaf borne on a branch.

Part version `0.1.0` · role organ · status **unverified** (hand-mapped: hand-mapping, 2026-12-19).

## Anatomy

**Ontology:** `PO:0025034` leaf ([PO](http://purl.obolibrary.org/obo/PO_0025034)), match `skos:broadMatch`.

> broadMatch: PO's leaf covers any leaf; the needle is the conifer case.

**Slots:**

_none_

**Used in:** [branch](branch.md) (`part.branch.slot.needles`).

## Properties

What a plant may set. A property takes a shared quality; the value comes from the plant, never from the part.

| Prop | Quality | Type | Unit | Range / enum | Default | Meaning |
|---|---|---|---|---|---|---|
| insertion | `quality.insertion-angle` | number | deg |  |  | True 3D angle between needle axis and twig axis (unchanged by turning the twig; not a projection). Drawn as turn `<` |

## Geometry

How each plant draws this part: the grammar module (from the binding) and the angle, ratio and count values that shape it, with the turn symbols that use them.

| Plant | Drawn as | Geometric prop | Value | Turn symbols | Status | Provenance |
|---|---|---|---|---|---|---|
| Douglas fir | `L` | insertion | 72 deg | `<` (+) `>` (-) | unverified | hand-estimate, 2026-12-10 |

## Behaviour

Variants switch slots on or off by a prop configuration; a slot may repeat or fan.

_none_


## Tokens

Every token a plant uses to fill a prop of this part: the value, its status and where it came from.

| Plant | Prop | Token | Value | Status | Provenance |
|---|---|---|---|---|---|
| Douglas fir | insertion | `lsystem.pseudotsuga-menziesii.angle.needle-insertion` | 72 deg | unverified | hand-estimate, 2026-12-10 |

## Uncertainty

How well founded each filled value is. `hand-set` means an unverified estimate with no measurement behind it; spread is the half interquartile range of per-image medians once there are 5 images (decision 0025).

| Plant | Prop | Basis | n | Median | Spread (IQR) | Range |
|---|---|---|---|---|---|---|
| Douglas fir | insertion | hand-set | 0 | 72 deg | none | none |

## Examples

_none_


## History

Part version `0.1.0`, authored hand-mapping, 2026-12-19, status unverified. The part carries only its version here: what changed between versions is in [docs/CHANGELOG.md](../../../docs/CHANGELOG.md) and [docs/DECISIONS.md](../../../docs/DECISIONS.md), which targets do not read (they read canonical only).

---
Relationships on this page, as ids: includes none; slots none; used in part.branch.slot.needles; plants plant.pseudotsuga-menziesii.
