# Crown bearings: from one median gap to frond bearings, gaps and hidden fronds

**Status:** design note only (thread on #188, owner's questions of 2026-12-19). Nothing here changes `core/`, a schema or an output; every shape below is a proposal for the owner to accept. Read with `docs/MEASUREMENT.md` (frond-spread) and `docs/PART-FIRST.md` (section 3, the crown).

## 1. Short answer
The crown's angle should be built from its fronds, not stated once. Most of what is needed is **already stored**: each frond-spread measurement keeps its list of gaps (`context.parts`) and the landmark points it was computed from (`context.landmarks`), so per-frond bearings can be recomputed with no new photographs. What is not stored is a bearing per frond, a flag for a suspicious gap, or any estimate of a frond that cannot be seen. This note proposes those three, each with its own evidence class so a guess never reads as a measurement.

## 2. What exists (checked on the 16 counted sword fern images)
- `parameter.crown-azimuth` = 33.7° is the median of the images' median gap between neighbouring fronds (n=16).
- Each measurement stores `context.parts`: that image's gaps in degrees (154 gaps in all, 6 to 17 per image), and the landmarks (centre plus one point per frond).
- 11 of the 154 gaps (in 8 of the 16 images) are more than 1.8 times their image's median gap. Examples: 117, 136 and 149 degrees beside medians in the 30s. Decision 0025 already treats these as the "one wide gap an occluded frond leaves", which is why the median is used.

## 3. Three layers, three evidence classes
1. **Frond bearing (measured, derived).** The angle of each frond point from the crown centre, computed from the stored landmarks, sorted around the crown. Gaps are the differences. Evidence class: measurement. No new data, only a derivation.
2. **Gap flag (derived).** A gap well above the image's typical gap is marked as one of two readings, never silently resolved: **(a) hidden fronds** (one or more fronds under others or out of frame) or **(b) a real open sector** (a crown that fans over part of a circle, or a pressed sheet that shows one side). The photograph decides, and only a person looking can say. Evidence class: derived, with the reading left unset until someone sets it.
3. **Hidden-frond estimate (inferred).** If a gap is read as hidden fronds, the number of fronds is about gap / typical gap minus 1 and their bearings are spaced evenly inside it. Evidence class: inferred, `status: unverified`, never counted in `n`, never used to compute the measured gap median. It exists so a crown's frond count and fan width can be stated with a visible lower and upper bound.

## 4. What it would give
- **Frond count per image:** visible fronds, plus inferred ones, shown as a range.
- **Fan width:** from first to last frond, a measured lower bound when gaps are open, with the estimate stated beside it.
- **A cleaner typical gap:** the median of gaps that are not flagged, next to today's all-gap median, so the effect of occlusion is a number and not a worry.
- **A drawn crown that can be checked** against a bearing list instead of one angle (#215 is the first example: the grammar spaces fronds two turns apart, the measurement says one gap).

## 5. Fronds beneath fronds
A frond under another has a bearing that is only **bounded** by the gap it hides in, and a vertical position that no 2D photograph gives. Elevation, overlap and layering are 3D posture (#26, #21: crown azimuth versus frond elevation). Proposal: record them only as hand-set, unverified props on the frond part (`elevation`, `layer`), with no value until a protocol exists. Do not infer them from a flat image.

## 6. Proposed shapes (none built)
- **Stage 1, no schema change:** a script derives bearings and flags from the stored landmarks and writes a report (like `dist/reports/`), so the owner can see the 154 gaps and the 11 flagged before anything is stored.
- **Stage 2, after acceptance:** `context.bearings` (sorted degrees from the first frond, derived) and `context.gapReadings` (per flagged gap: `hidden` or `open`, with who set it) on the measurement record; a `frond` part with an `azimuth` prop that the crown's `spread` is computed from, with the crown holding `frondCount` and the range. The validator would refuse an inferred bearing counted in `n`.
- **Rejected for now:** storing inferred fronds as `measurement` records. They are not measurements.

## 7. Limits
Perspective is not corrected, so bearings from a tilted photograph are distorted. A pressed sheet is flat, so its crown reads wider than a living one. Fronds hidden under others cannot be seen, only reasoned about. 16 images of one species is a pilot set, not a distribution.

## 8. Open questions for the owner
1. Is stage 1 (a report from stored landmarks, nothing stored yet) the right first step?
2. Should an "open sector" reading change what the crown means (a fan, not a rosette) in the part page?
3. Who sets a gap's reading: only a person looking at the photo, or a rule with a stated threshold, flagged as such?
4. Frond elevation and layering: wait for a 3D protocol (#26), or record a hand estimate now?
