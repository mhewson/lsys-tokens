# leader (`part.leader`)

Generated from `canonical/` (schema 0.22, data 0.3.0) by the `parts` target. Do not edit; change `sources/parts/` and rebuild.

> The central stem of a tree, grown by its apex, that bears the branches.

Part version `0.1.0` · role axis · status **unverified** (hand-mapped: hand-mapping, 2026-12-19).

## Anatomy

**Ontology:** `PO:0025029` shoot axis ([PO](http://purl.obolibrary.org/obo/PO_0025029)), match `skos:closeMatch`.

> closeMatch only: a leader is the main shoot axis of a conifer; PO has no 'leader' term.

**Includes:** required none; optional [branch](branch.md); excluded on purpose none.

**Slots:**

| Slot | Accepts | Min | Max | Arrangement |
|---|---|---|---|---|
| `part.leader.slot.branches` | [branch](branch.md) | 0 | no limit | arrangement of lateral organs along an axis (`quality.lateral-arrangement`), whorled (`state.lateral-arrangement.whorled`) |

**Used in:** no slot accepts this part.

## Properties

What a plant may set. A property takes a shared quality; the value comes from the plant, never from the part.

| Prop | Quality | Type | Unit | Range / enum | Default | Meaning |
|---|---|---|---|---|---|---|
| length | `quality.derivation-depth` | integer | count | min 1 |  | Growth steps of the leader apex (grammar `iterations`) |
| taper | `quality.segment-length-ratio` | number | ratio | min 0, max 1 |  | Each growth step's length as a fraction of the one before |
| widthRatio | `quality.width-ratio` | number | ratio | min 0, max 1 |  | Each growth step's width as a fraction of the one before (grammar `widthRatio`; drawing width only) |

## Geometry

How each plant draws this part: the grammar module (from the binding) and the angle, ratio and count values that shape it, with the turn symbols that use them.

| Plant | Drawn as | Geometric prop | Value | Turn symbols | Status | Provenance |
|---|---|---|---|---|---|---|
| Douglas fir | `A` | length | 16 count | not a turn | unverified | hand-estimate, 2026-12-10 |
| Douglas fir | `A` | taper | 0.9 ratio | not a turn | unverified | hand-estimate, 2026-12-10 |
| Douglas fir | `A` | widthRatio | 0.7 ratio | not a turn | unverified | hand-estimate, 2026-12-10 |

## Behaviour

Variants switch slots on or off by a prop configuration; a slot may repeat or fan.

_none_


## Tokens

Every token a plant uses to fill a prop of this part: the value, its status and where it came from.

| Plant | Prop | Token | Value | Status | Provenance |
|---|---|---|---|---|---|
| Douglas fir | length | `lsystem.pseudotsuga-menziesii.iterations` | 16 count | unverified | hand-estimate, 2026-12-10 |
| Douglas fir | taper | `lsystem.pseudotsuga-menziesii.shrink` | 0.9 ratio | unverified | hand-estimate, 2026-12-10 |
| Douglas fir | widthRatio | `lsystem.pseudotsuga-menziesii.widthRatio` | 0.7 ratio | unverified | hand-estimate, 2026-12-10 |

## Uncertainty

How well founded each filled value is. `hand-set` means an unverified estimate with no measurement behind it; spread is the half interquartile range of per-image medians once there are 5 images (decision 0025).

| Plant | Prop | Basis | n | Median | Spread (IQR) | Range |
|---|---|---|---|---|---|---|
| Douglas fir | length | hand-set | 0 | 16 count | none | none |
| Douglas fir | taper | hand-set | 0 | 0.9 ratio | none | none |
| Douglas fir | widthRatio | hand-set | 0 | 0.7 ratio | none | none |

## Examples

| Example | Kind | Plant | Seed | Chooses | Status | Provenance |
|---|---|---|---|---|---|---|
| `example.leader.douglas-fir-whorls` | slotContent | Douglas fir |  | `part.leader.slot.branches` ← [branch](branch.md) | unverified | hand-mapping, 2026-12-19 |

- `example.leader.douglas-fir-whorls`: What the leader's branches slot holds: whorled branches, drawn in a side view as an opposite pair.

## History

Part version `0.1.0`, authored hand-mapping, 2026-12-19, status unverified. The part carries only its version here: what changed between versions is in [docs/CHANGELOG.md](../../../docs/CHANGELOG.md) and [docs/DECISIONS.md](../../../docs/DECISIONS.md), which targets do not read (they read canonical only).

---
Relationships on this page, as ids: includes part.branch; slots part.leader.slot.branches; used in none; plants plant.pseudotsuga-menziesii.
