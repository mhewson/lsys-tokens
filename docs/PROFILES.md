# Profiles: a value along an organ, and seeded variation from it (v0.47, #24)

A single number per structure draws a uniform plant. Real values change along the organ (a sword fern's lowest pinnae stand at a wider angle to the rachis than its upper ones) and differ between individuals. A **profile** keeps that: a measured value at several relative positions along its parent axis, with the spread at each. Why this shape: docs/DECISIONS.md 0048.

## In canonical
A number parameter measured at several positions carries `context.profile`; its `value` stays the single aggregate, so a reader that knows no profiles still gets the median (the DTCG `$value` is that median, the profile rides in `$extensions`).

```json
"profile": {"over": "relative position along the parent axis: 0 at its base, 1 at its apex", "interpolation": "linear", "points": [{"position": 0.1, "median": 102.8, "n": 4, "min": 85.1, "max": 110.9}, {"position": 0.3, "median": 82.0, "n": 5, "min": 65.2, "max": 103.4, "q1": 77.3, "q3": 85.2, "iqr": 7.9}, "..."]}
```
- A point has the field names of a parameter's own spread (docs/SCHEMA.md): `n` images, `min`, `max`, and `q1`, `q3`, `iqr` only from 5 images (`angles.IQR_MIN`, #40). A point from fewer than 5 images (the sword fern's first, at 0.1, has 4: the lowest pinnae are often hidden) says so by `n` and has no quartiles; nothing is filled in.
- Positions are measured, not chosen: the pinna-insertion protocol (docs/MEASUREMENT.md) reads 0.1, 0.3, 0.5, 0.7, 0.9 of the rachis. A point's value in one annotation is the median of its two sides; the point then aggregates like a parameter (median of per-image medians). `intake/angles.py` `profile()` computes it, and the validator recomputes it from the measurements' `parts` (rule `profile`, with the order, range and quartile checks: positions strictly increasing within 0-1, `n` at least 1, min <= q1 <= median <= q3 <= max, quartiles together and only from 5 images).

## Reading a profile
Linear in position between the two points around it; **outside the measured positions the nearest end point holds** (no extrapolation: the base of the rachis below 0.1 reads as 0.1).

- `profile({token}, t)` is the median at relative position `t`: `lerp(a.median, b.median, w)`, with `lerp(x, y, w) = x + (y - x) * w` and `w` the weight of the later point.
- `sampled({token}, t)` is one random value at `t` and uses the step's next seeded draw `u` (docs/GRAMMAR-STOCHASTIC.md): the **quantile function** at `t`, piecewise linear through (0, min), (0.25, q1), (0.5, median), (0.75, q3), (1, max), each level's value interpolated in position as above. Where either neighbouring point has no quartiles, the levels are min, median and max only. A sample never leaves the measured range, and half of all samples fall between q1 and q3, as the data say. Only `+ - * /` are used, so Python, JavaScript and L-Py agree to the last bit.
- `sampled()` draws once per call, left to right, in word order: after a stochastic rule's own pick, and not at all in the axiom. A turn symbol may take one argument, `+(x)` or `-(x)`: it turns by `x` degrees instead of the bound angle.

The sword fern's rachis rule draws each pinna's angle from the measured profile at the pinna's relative position `i / iterations`, so lower pinnae stand wider, each plant differs by seed, and the same seed gives byte-identical output (`npm run all` checks the canonical grammar against the generated L-Py at seeds 1-3, and the viewer against the shared conformance grammar's `profiles` section).

## Honesty
A profile from five annotated images is a thin estimate, and the sample draws only within it. A point's `n` is what the viewer and the L-Py file show. The profile is the *between-image* spread at a position (which includes real differences between plants and the annotator's placement error); it does not say how pinnae vary within one frond except through the two sides, which are averaged. The draws are model variation, labelled as such; they are not a fit to a distribution.

## Not yet
The L-Py file's helpers (`_median`, `_sample`) and left-to-right evaluation of a production's arguments are from memory of L-Py's docs and unchecked until `check:lpy` runs (#43, #100). Only `pinna-insertion` has a profile: frond-spread is one number per frond; more positions and more species need more annotated images (#39, #51).
