# Catalog reports

Generated from `canonical/` by the `reports` target. Do not edit. Each report answers one question of `docs/PART-FIRST.md` section 7.

## Quality usage
Which parts and parameters use each quality.

| Quality | Part props | Parameters |
|---|---|---|
| quality.branching-mode | part.frond.branchingMode | 3 |
| quality.crown-azimuth | part.crown.spread | 1 |
| quality.derivation-depth | part.frond.length, part.leader.length | 3 |
| quality.dissection | part.frond.dissection | 2 |
| quality.divergence-angle | (none) | 0 |
| quality.insertion-angle | part.branch.insertion, part.needle.insertion, part.pinna.insertion, part.pinnule.insertion | 5 |
| quality.lateral-arrangement | (none) | 5 |
| quality.outcome-share | part.pinna.fullShare, part.pinna.missingShare, part.pinna.shortShare | 3 |
| quality.segment-length-ratio | part.frond.taper, part.leader.taper | 3 |
| quality.width-ratio | part.frond.widthRatio, part.leader.widthRatio | 3 |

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
| plant.polystichum-munitum | part.frond | widthRatio | lsystem.polystichum-munitum.widthRatio | hand-set |
| plant.polystichum-munitum | part.pinna | fullShare | lsystem.polystichum-munitum.probability.pinna-full | hand-set |
| plant.polystichum-munitum | part.pinna | insertion | lsystem.polystichum-munitum.angle.pinna-insertion | measured |
| plant.polystichum-munitum | part.pinna | missingShare | lsystem.polystichum-munitum.probability.pinna-missing | hand-set |
| plant.polystichum-munitum | part.pinna | shortShare | lsystem.polystichum-munitum.probability.pinna-short | hand-set |
| plant.pseudotsuga-menziesii | part.leader | length | lsystem.pseudotsuga-menziesii.iterations | hand-set |
| plant.pseudotsuga-menziesii | part.leader | taper | lsystem.pseudotsuga-menziesii.shrink | hand-set |
| plant.pseudotsuga-menziesii | part.leader | widthRatio | lsystem.pseudotsuga-menziesii.widthRatio | hand-set |
| plant.pseudotsuga-menziesii | part.branch | insertion | lsystem.pseudotsuga-menziesii.angle.branch-insertion | hand-set |
| plant.pseudotsuga-menziesii | part.needle | insertion | lsystem.pseudotsuga-menziesii.angle.needle-insertion | hand-set |
| plant.pteridium-aquilinum | part.frond | branchingMode | lsystem.pteridium-aquilinum.descriptor.branching-mode | hand-set |
| plant.pteridium-aquilinum | part.frond | dissection | lsystem.pteridium-aquilinum.descriptor.dissection | hand-set |
| plant.pteridium-aquilinum | part.frond | length | lsystem.pteridium-aquilinum.iterations | hand-set |
| plant.pteridium-aquilinum | part.frond | taper | lsystem.pteridium-aquilinum.shrink | hand-set |
| plant.pteridium-aquilinum | part.frond | widthRatio | lsystem.pteridium-aquilinum.widthRatio | hand-set |
| plant.pteridium-aquilinum | part.pinna | fullShare | default | default |
| plant.pteridium-aquilinum | part.pinna | insertion | lsystem.pteridium-aquilinum.angle.pinna-insertion | hand-set |
| plant.pteridium-aquilinum | part.pinna | missingShare | default | default |
| plant.pteridium-aquilinum | part.pinna | shortShare | default | default |
| plant.pteridium-aquilinum | part.pinnule | insertion | lsystem.pteridium-aquilinum.angle.pinnule-insertion | hand-set |

## Props with no quality, and numbers no part can type
Part props with no quality: part.crown.frondCount.

_none_

## Examples per part

| Part | Examples | Kinds |
|---|---|---|
| part.branch | 1 | slotContent |
| part.crown | 1 | slotContent |
| part.frond | 3 | instance, slotContent |
| part.leader | 1 | slotContent |
| part.needle | 0 |  |
| part.pinna | 1 | slotContent |
| part.pinnule | 0 |  |
| part.rachis-axis | 0 |  |

## Variants coverage
Each state a state prop can take: is there a variant that switches on it, and an example that chooses it?

| Part | Prop | State | Variant | Examples | Gap |
|---|---|---|---|---|---|
| part.frond | branchingMode | state.branching-mode.monopodial | no | 1 |  |
| part.frond | dissection | state.dissection.pinnate | yes | 1 |  |
| part.frond | dissection | state.dissection.bipinnate | yes | 1 |  |
