# Catalog reports

Generated from `canonical/` by the `reports` target. Do not edit. Each report answers one question of `docs/PART-FIRST.md` section 7.

## Quality usage
Which parts and parameters use each quality.

| Quality | Part props | Parameters |
|---|---|---|
| quality.branching-mode | part.frond.branchingMode | 3 |
| quality.crown-azimuth | part.crown.spread | 1 |
| quality.derivation-depth | part.frond.length | 3 |
| quality.dissection | part.frond.dissection | 2 |
| quality.divergence-angle | (none) | 0 |
| quality.insertion-angle | part.pinna.insertion | 5 |
| quality.lateral-arrangement | (none) | 5 |
| quality.segment-length-ratio | part.frond.taper | 3 |

Used by no part prop: quality.divergence-angle, quality.lateral-arrangement. Used by nothing at all: quality.divergence-angle.

## Status by part
What each prop of each part rests on, per plant. `hand-set` is an unverified value with no measurement behind it.

| Plant | Part | Prop | Filled by | Basis |
|---|---|---|---|---|
| plant.polystichum-munitum | part.crown | frondCount | default | default |
| plant.polystichum-munitum | part.crown | spread | lsystem.polystichum-munitum.angle.crown-azimuth | measured |
| plant.polystichum-munitum | part.frond | branchingMode | lsystem.polystichum-munitum.descriptor.branching-mode | hand-set |
| plant.polystichum-munitum | part.frond | dissection | lsystem.polystichum-munitum.descriptor.dissection | hand-set |
| plant.polystichum-munitum | part.frond | length | lsystem.polystichum-munitum.iterations | hand-set |
| plant.polystichum-munitum | part.frond | taper | lsystem.polystichum-munitum.shrink | hand-set |
| plant.polystichum-munitum | part.pinna | insertion | lsystem.polystichum-munitum.angle.pinna-insertion | measured |

## Props with no quality, and numbers no part can type
Part props with no quality: part.crown.frondCount.

| Plant | Parameter (a number no part prop takes) | Status |
|---|---|---|
| plant.polystichum-munitum | lsystem.polystichum-munitum.probability.pinna-full | unverified |
| plant.polystichum-munitum | lsystem.polystichum-munitum.probability.pinna-missing | unverified |
| plant.polystichum-munitum | lsystem.polystichum-munitum.probability.pinna-short | unverified |
| plant.polystichum-munitum | lsystem.polystichum-munitum.widthRatio | unverified |
| plant.pseudotsuga-menziesii | lsystem.pseudotsuga-menziesii.widthRatio | unverified |
| plant.pteridium-aquilinum | lsystem.pteridium-aquilinum.widthRatio | unverified |

## Examples per part

| Part | Examples | Kinds |
|---|---|---|
| part.crown | 0 |  |
| part.frond | 2 | slotContent, instance |
| part.pinna | 0 |  |
| part.pinnule | 0 |  |
| part.rachis-axis | 0 |  |

## Variants coverage
Each state a state prop can take: is there a variant that switches on it, and an example that chooses it?

| Part | Prop | State | Variant | Examples | Gap |
|---|---|---|---|---|---|
| part.frond | branchingMode | state.branching-mode.monopodial | no | 0 | no variant, no example |
| part.frond | dissection | state.dissection.pinnate | yes | 1 |  |
| part.frond | dissection | state.dissection.bipinnate | yes | 0 | variant, no example |
