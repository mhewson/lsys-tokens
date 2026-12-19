# pinna (`part.pinna`)

Generated from `canonical/` (schema 0.22, data 0.3.0) by the `parts` target. Do not edit; change `sources/parts/` and rebuild.

> A primary division of a fern frond, borne on the rachis.

Part version `0.1.0` · role organ · status **unverified** (hand-mapped: hand-mapping, 2026-12-17).

## Anatomy

**Ontology:** `PO:0020049` leaflet ([PO](http://purl.obolibrary.org/obo/PO_0020049)), match `skos:closeMatch`; our name for it: "pinna".

> closeMatch only: in bracken a pinna is not an ultimate segment, so not a PO leaflet (aliases.json, #8).

**Slots:**

| Slot | Accepts | Min | Max | Arrangement |
|---|---|---|---|---|
| `part.pinna.slot.pinnules` | [pinnule](pinnule.md) | 0 | no limit |  |

**Used in:** [frond](frond.md) (`part.frond.slot.pinnae`).

## Properties

What a plant may set. A property takes a shared quality; the value comes from the plant, never from the part.

| Prop | Quality | Type | Unit | Range / enum | Default | Meaning |
|---|---|---|---|---|---|---|
| fullShare | `quality.outcome-share` | number | probability | min 0, max 1 | 1 | Share of pinna positions that grows a full pinna (two segments). Default 1: a plant that draws no stochastic outcome grows every position the same way; the three shares of a stochastic plant sum to 1 |
| insertion | `quality.insertion-angle` | number | deg |  |  | Angle between a pinna and the rachis it grows from |
| missingShare | `quality.outcome-share` | number | probability | min 0, max 1 | 0 | Share of pinna positions that grows no pinna (a gap in the rachis). Default 0: a plant that draws no stochastic outcome grows every position the same way; the three shares of a stochastic plant sum to 1 |
| shortShare | `quality.outcome-share` | number | probability | min 0, max 1 | 0 | Share of pinna positions that grows a short pinna (one segment). Default 0: a plant that draws no stochastic outcome grows every position the same way; the three shares of a stochastic plant sum to 1 |

## Geometry

How each plant draws this part: the grammar module (from the binding) and the angle, ratio and count values that shape it, with the turn symbols that use them.

| Plant | Drawn as | Geometric prop | Value | Turn symbols | Status | Provenance |
|---|---|---|---|---|---|---|
| western sword fern | `P` | insertion | 74.3 deg | `+` (+) `-` (-) | active | lsys-tokens measurements (aggregate), 2026-12-16 |
| bracken | `B` | insertion | 55 deg | `+` (+) `-` (-) | unverified | hand-estimate, 2026-12-10 |

## Behaviour

Variants switch slots on or off by a prop configuration; a slot may repeat or fan.

_none_


## Tokens

Every token a plant uses to fill a prop of this part: the value, its status and where it came from.

| Plant | Prop | Token | Value | Status | Provenance |
|---|---|---|---|---|---|
| western sword fern | insertion | `lsystem.polystichum-munitum.angle.pinna-insertion` | 74.3 deg | active | lsys-tokens measurements (aggregate), 2026-12-16 |
| western sword fern | fullShare | `lsystem.polystichum-munitum.probability.pinna-full` | 0.8 probability | unverified | hand-estimate, 2026-12-10 |
| western sword fern | shortShare | `lsystem.polystichum-munitum.probability.pinna-short` | 0.15 probability | unverified | hand-estimate, 2026-12-10 |
| western sword fern | missingShare | `lsystem.polystichum-munitum.probability.pinna-missing` | 0.05 probability | unverified | hand-estimate, 2026-12-10 |
| bracken | insertion | `lsystem.pteridium-aquilinum.angle.pinna-insertion` | 55 deg | unverified | hand-estimate, 2026-12-10 |

## Uncertainty

How well founded each filled value is. `hand-set` means an unverified estimate with no measurement behind it; spread is the half interquartile range of per-image medians once there are 5 images (decision 0025).

| Plant | Prop | Basis | n | Median | Spread (IQR) | Range |
|---|---|---|---|---|---|---|
| western sword fern | insertion | measured | 12 | 74.3 deg | 12.3 deg | 65.3 to 93.6 |
| western sword fern | fullShare | hand-set | 0 | 0.8 probability | none | none |
| western sword fern | shortShare | hand-set | 0 | 0.15 probability | none | none |
| western sword fern | missingShare | hand-set | 0 | 0.05 probability | none | none |
| bracken | insertion | hand-set | 0 | 55 deg | none | none |

## Examples

| Example | Kind | Plant | Seed | Chooses | Status | Provenance |
|---|---|---|---|---|---|---|
| `example.pinna.bracken-pinnules` | slotContent | bracken |  | `part.pinna.slot.pinnules` ← [pinnule](pinnule.md) | unverified | hand-mapping, 2026-12-19 |

- `example.pinna.bracken-pinnules`: What a bracken pinna's pinnules slot holds: pinnules, opposite along the pinna axis. The slot is switched on because the frond is bipinnate.

## History

Part version `0.1.0`, authored hand-mapping, 2026-12-17, status unverified. The part carries only its version here: what changed between versions is in [docs/CHANGELOG.md](../../../docs/CHANGELOG.md) and [docs/DECISIONS.md](../../../docs/DECISIONS.md), which targets do not read (they read canonical only).

---
Relationships on this page, as ids: includes none; slots part.pinna.slot.pinnules; used in part.frond.slot.pinnae; plants plant.polystichum-munitum, plant.pteridium-aquilinum.
