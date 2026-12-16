# Measurement protocol

How a measured angle is made, from a GBIF query to a canonical parameter (#22). Only screening and landmark placement are human (or model) work; selection, computation and aggregation are code in `core/intake/` and are re-run by `npm run all`. Why it is built this way: [DECISIONS.md](DECISIONS.md) 0011 and 0022.

Protocol version: **1** (unchanged by #51, which placed no landmarks). An annotation names the version it followed (`annotations.json`, `protocol`); a change to what is placed or where gets a new version.

## 1. Select
- **Pool:** the still images in `core/sources/measurements/candidates_*.json`, a fixed GBIF query (`source.json` → `query`): georeferenced, openly licensed images from across the native range, sampled as a grid of coastal latitude bands plus the inland range so no one region fills the pool (#39), alongside the frozen Washington-only v0.6 pool.
- **Order:** for each quantity, images are screened in the order of SHA-256 of `seed/quantity/IRI`, with `seed` from `selection.json`. `python3 -m intake select` (from `core/`) prints the queue. A later fetch that adds candidates slots them in without moving the images already screened.
- **Exclusion criteria** are written in `selection.json` → `criteria`. Code applies the ones it can: licence (CC0 or CC BY 4.0), hosts that refuse downloads, pressed specimens for frond-spread, and one image per occurrence (later images of a counted occurrence are skipped). A screener applies the rest by eye and logs each rejection in `rejections.json` with the criterion it fails.
- **Walk:** an image counts only if every image before it in the order is counted or rejected. The first unscreened image stops the walk: annotations after it are kept and computed but do not count. An image on a host this session may not reach stays unscreened, so the walk waits for it rather than skipping it.

## 2. Landmarks, per quantity
Coordinates are pixels of the rendition named in `annotations.json` (`rendition`: name, url, width, height).

**Fingerprint (#49).** Images are not committed, and remote images change (iNaturalist photos are deleted or replaced, herbaria re-host). So each `rendition` also records the file measured: `bytes`, `sha256` and the date they were taken (`fingerprinted`), or, if that is impossible, `unfingerprinted` with the reason; the validator requires one or the other. After annotating a new image, `npm run check:images -- --record` fills in its fingerprint; without `--record` it re-downloads every image and reports any that changed or went missing. It needs the network and downloads every measured image, so it is not part of `npm run all`; ask the owner first. A changed image means its landmarks no longer belong to the file a re-measurer would get: re-annotate it or record the change.

### frond-spread
Angle between neighbouring fronds around the crown, seen from above.
1. **Crown centre:** where the rachises converge.
2. **One point per frond:** on the rachis, about a third of the way out, where it is still straight and clearly that frond's. Every frond that can be followed back to the crown gets one; at least 6.

Value: bearings of the frond points from the centre, sorted around the crown; the median gap between neighbours. Fronds hidden under others widen gaps, so the value depends on how many fronds can be followed; perspective is not corrected.

### pinna-insertion
Angle between a pinna and the rachis it grows from, on the side toward the frond apex.
1. **Rachis curve:** traced from the lowest pinna pair to the apex, base first, at least 4 points.
2. **Pinnae at five positions:** 0.1, 0.3, 0.5, 0.7, 0.9 of the rachis length, measured along the curve from the base. At each, on each side (a = image left, b = image right), the pinna whose base is nearest: the **costa base** (where the costa meets the rachis) and the **costa midpoint** (halfway along the pinna). A pinna that cannot be seen is left missing. Its base must lie within 0.05 of its position.

Value: at each costa base, the angle between the costa (base → midpoint) and the rachis tangent toward the apex; the median over the pinnae placed (at least 3). Each pinna's angle is kept in `context.parts` as `"<position><side>"`, because the angle changes along the frond (#20's 68° and 94° came from its upper and lower parts).

## 3. Annotate
- **Format:** TPS, the morphometrics format of tpsDig: `LM=` fixed landmarks in the order above, `CURVES=`/`POINTS=` for the rachis, `IMAGE=`, `ID=`, `COMMENT=`. y counts up from the bottom of the rendition, as in tpsDig; a missing landmark is `-1 -1`. Angles are unsigned, so they do not depend on which way y runs.
- **Files:** `core/sources/measurements/landmarks/<quantity>/<image>.<annotator>.tps`, one per image per annotator, listed in `annotations.json`. Raw landmarks only: no angle is typed in anywhere.
- **Annotators are interchangeable:** a person in tpsDig, Claude placing points on a gridded copy, or later an automatic detector all write the same file.

## 4. Compute
`core/intake/angles.py`: pure functions, landmarks → value, unit-tested on synthetic shapes of known angle (`core/check/test_angles.py`). `normalize` computes every measurement record from its landmarks; the record keeps the landmarks (`context.landmarks`) and the per-part angles (`context.parts`), and the validator recomputes them and rejects a mismatch.

Each measurement also gets an **uncertainty** (`context.uncertainty`, #40): half the interquartile range of its parts, in degrees, with `method: half-iqr-of-parts`. It is the within-image spread, robust to the one wide gap an occluded frond leaves; it does not include landmark placement error or perspective. Protocol 1 annotators recorded none, so for them it was estimated after the fact from the stored landmarks (`note`). Why: DECISIONS.md 0025.

## 5. Aggregate
One rule, `angles.aggregate`: the median of each image's annotations, then the median across images, rounded to one decimal at the end. Spread is reported in the parameter's context as `n`, `min` and `max` of the per-image medians and, from 5 images (`angles.IQR_MIN`), `q1`, `q3` and `iqr` (inclusive quartiles). A parameter turns `active` only from **5** counted images (`MIN_IMAGES`); below that it stays `unverified` with its hand value, and the measured median sits in `context.measuredMedian`.

## 6. Agreement
An image may be annotated by more than one annotator (one file each). Where any image has more than one annotation, the parameter's `context.agreement` gives how many such images there are and the median and largest range between annotators.

## 7. Other species
`measurements.TARGETS` lists (species, quantity) pairs; a quantity is a protocol that two species may share. Bracken and Douglas-fir angles are not measured yet, and why is in [MEASUREMENT-SPECIES.md](MEASUREMENT-SPECIES.md) (#51).
