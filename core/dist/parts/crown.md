# fern crown (`part.crown`)

Generated from `canonical/` (schema 0.23, data 0.3.0) by the `parts` target. Do not edit; change `sources/parts/` and rebuild.

> The clump of fronds growing from one rhizome tip.

Part version `0.1.0` · role assembly · status **unverified** (hand-mapped: hand-mapping, 2026-12-17).

## Anatomy

**Ontology:** no term maps to this part.

> No PO term: the clump of fronds on one rhizome tip. Owning the angle between fronds here, not on the frond, is the finding in docs/PART-FIRST.md section 3.

**Slots:**

| Slot | Accepts | Min | Max | Arrangement |
|---|---|---|---|---|
| `part.crown.slot.fronds` | [frond](frond.md) | 1 | no limit | fan by spread |

**Used in:** no slot accepts this part.

## Properties

What a plant may set. A property takes a shared quality; the value comes from the plant, never from the part.

| Prop | Quality | Type | Unit | Range / enum | Default | Meaning |
|---|---|---|---|---|---|---|
| frondCount | _none_ | integer |  | min 1 | 5 | Fronds in the clump. Today fixed by the axiom (five bracketed A), so a hidden prop with no quality. |
| spread | `quality.crown-azimuth` | number | deg |  |  | Angle between neighbouring fronds as they fan out from the rhizome |

## Geometry

How each plant draws this part: the grammar module (from the binding) and the angle, ratio and count values that shape it, with the turn symbols that use them.

| Plant | Drawn as | Geometric prop | Value | Turn symbols | Status | Provenance |
|---|---|---|---|---|---|---|
| western sword fern | no module of its own | spread | 33.7 deg | `<` (+) `>` (-) | active | lsys-tokens measurements (aggregate), 2026-12-12 |

## Behaviour

Variants switch slots on or off by a prop configuration; a slot may repeat or fan.

_none_

- `part.crown.slot.fronds`: repeats by prop `frondCount`.

## Tokens

Every token a plant uses to fill a prop of this part: the value, its status and where it came from.

| Plant | Prop | Token | Value | Status | Provenance |
|---|---|---|---|---|---|
| western sword fern | spread | `lsystem.polystichum-munitum.angle.crown-azimuth` | 33.7 deg | active | lsys-tokens measurements (aggregate), 2026-12-12 |

Props filled by no plant (default applies): `frondCount`.

## Uncertainty

How well founded each filled value is. `hand-set` means an unverified estimate with no measurement behind it; spread is the half interquartile range of per-image medians once there are 5 images (decision 0025).

| Plant | Prop | Basis | n | Median | Spread (IQR) | Range |
|---|---|---|---|---|---|---|
| western sword fern | spread | measured | 16 | 33.7 deg | 14.1 deg | 18.7 to 60.5 |

Props with no quality (a gap in the contract): `frondCount`.

## Examples

| Example | Kind | Plant | Seed | Chooses | Status | Provenance |
|---|---|---|---|---|---|---|
| `example.crown.sword-fern-fan` | slotContent | western sword fern |  | `part.crown.slot.fronds` ← [frond](frond.md) | unverified | hand-mapping, 2026-12-19 |

- `example.crown.sword-fern-fan`: What the crown's fronds slot holds: a frond, repeated frondCount times and fanned out by the spread angle.

## History

Part version `0.1.0`, authored hand-mapping, 2026-12-17, status unverified. The part carries only its version here: what changed between versions is in [docs/CHANGELOG.md](../../../docs/CHANGELOG.md) and [docs/DECISIONS.md](../../../docs/DECISIONS.md), which targets do not read (they read canonical only).

---
Relationships on this page, as ids: includes none; slots part.crown.slot.fronds; used in none; plants plant.polystichum-munitum.
