"""Landmarks -> angles: pure functions, no I/O (docs/MEASUREMENT.md, #22).

Points are (x, y) pairs in any one Cartesian frame. Every angle here is unsigned, so it is the same in
image pixels (y down) and in TPS coordinates (y up): a reflection does not change it.
`compute(quantity, landmarks)` is the only entry point normalize and the validator use."""
import math, statistics

POSITIONS = (0.1, 0.3, 0.5, 0.7, 0.9)  # pinna-insertion: relative positions along the rachis, base -> apex
SIDES = ("a", "b")                      # the two sides of the rachis; which is which does not matter
TOLERANCE = 0.05                        # a pinna base must lie within this of its protocol position
MIN_FRONDS = 6                          # frond-spread: fewer fronds and the gaps say more about what is hidden


class ProtocolError(ValueError):
    """Landmarks that do not follow docs/MEASUREMENT.md."""


def bearing(p, q):
    """Direction from p to q in degrees, [0, 360)."""
    return math.degrees(math.atan2(q[1] - p[1], q[0] - p[0])) % 360


def between(u, v):
    """Unsigned angle between two direction vectors, [0, 180]."""
    nu, nv = math.hypot(*u), math.hypot(*v)
    if not nu or not nv: raise ProtocolError("zero-length vector")
    c = (u[0] * v[0] + u[1] * v[1]) / (nu * nv)
    return math.degrees(math.acos(max(-1.0, min(1.0, c))))


def arc(curve):
    """Cumulative arc length at each vertex of a polyline."""
    out = [0.0]
    for a, b in zip(curve, curve[1:]): out.append(out[-1] + math.dist(a, b))
    return out


def project(curve, p):
    """Nearest point of a polyline to p -> (relative arc position 0..1, tangent vector toward the curve's end)."""
    s, best = arc(curve), None
    for i, (a, b) in enumerate(zip(curve, curve[1:])):
        d = (b[0] - a[0], b[1] - a[1])
        L2 = d[0] ** 2 + d[1] ** 2
        if not L2: continue
        t = max(0.0, min(1.0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / L2))
        q = (a[0] + t * d[0], a[1] + t * d[1])
        dist = math.dist(p, q)
        if best is None or dist < best[0]: best = (dist, (s[i] + t * (s[i + 1] - s[i])) / s[-1], d)
    if best is None: raise ProtocolError("rachis has no length")
    return best[1], best[2]


def frond_spread(centre, fronds):
    """Median gap between neighbouring frond bearings around the crown -> (value, [gaps])."""
    if len(fronds) < MIN_FRONDS: raise ProtocolError(f"frond-spread needs at least {MIN_FRONDS} fronds, got {len(fronds)}")
    b = sorted(bearing(centre, f) for f in fronds)
    gaps = [(b[(i + 1) % len(b)] - b[i]) % 360 for i in range(len(b))]
    return statistics.median(gaps), gaps


def pinna_insertion(rachis, pinnae):
    """rachis: polyline base -> apex. pinnae: {(position, side): (costa base, costa midpoint)}, missing ones left out.
    Angle between the costa and the rachis tangent toward the apex at the costa base -> (value, {(pos, side): angle})."""
    if len(rachis) < 2: raise ProtocolError("rachis needs at least 2 points")
    out = {}
    for (pos, side), (base, mid) in sorted(pinnae.items()):
        at, tangent = project(rachis, base)
        if abs(at - pos) > TOLERANCE:
            raise ProtocolError(f"pinna {pos}{side}: base lies at {at:.2f} of the rachis, protocol position {pos}")
        out[(pos, side)] = between(tangent, (mid[0] - base[0], mid[1] - base[1]))
    if len(out) < 3: raise ProtocolError(f"pinna-insertion needs at least 3 pinnae, got {len(out)}")
    return statistics.median(out.values()), out


def compute(quantity, lm):
    """landmarks (as landmarks.parse gives them) -> {"value", "parts"}: the annotation's value and what it is the median of."""
    if quantity == "frond-spread":
        v, gaps = frond_spread(lm["landmarks"][0], lm["landmarks"][1:])
        return {"value": round(v, 1), "parts": [round(g, 1) for g in gaps]}
    if quantity == "pinna-insertion":
        pts, pinnae = lm["landmarks"], {}
        if len(pts) != 2 * len(POSITIONS) * len(SIDES):
            raise ProtocolError(f"pinna-insertion needs {2 * len(POSITIONS) * len(SIDES)} landmarks, got {len(pts)}")
        for i, (pos, side) in enumerate((p, s) for p in POSITIONS for s in SIDES):
            base, mid = pts[2 * i], pts[2 * i + 1]
            if base is not None and mid is not None: pinnae[(pos, side)] = (base, mid)
        if len(lm["curves"]) != 1: raise ProtocolError("pinna-insertion needs exactly one curve, the rachis")
        v, per = pinna_insertion(lm["curves"][0], pinnae)
        return {"value": round(v, 1), "parts": {f"{p}{s}": round(a, 1) for (p, s), a in per.items()}}
    raise ProtocolError(f"no protocol for {quantity!r}")


def quartiles(xs):
    """(q1, q3), inclusive method: the same numbers a spreadsheet's QUARTILE.INC gives."""
    if len(xs) < 2: return (xs[0], xs[0])
    q = statistics.quantiles(xs, n=4, method="inclusive")
    return (q[0], q[2])


IQR_MIN = 5  # quartiles of fewer images say little, so the IQR is reported only from this many (#40)
UNCERTAINTY = "half-iqr-of-parts"  # the only method so far for a measurement's uncertainty (#40)


def uncertainty(parts):
    """A measurement's within-image uncertainty: half the interquartile range of the angles it is the median of
    (context.parts: frond gaps, or pinna angles), in the measurement's unit. Robust to an occluded frond's wide gap."""
    xs = sorted(parts.values() if isinstance(parts, dict) else parts)
    q1, q3 = quartiles(xs)
    return round((q3 - q1) / 2, 1)


def aggregate(by_image):
    """{image: [annotation values]} -> per-image median, then median across images, with spread: n, min, max,
    and from IQR_MIN images q1, q3, iqr. The one aggregation rule (docs/MEASUREMENT.md); rounding to one
    decimal happens only at the end."""
    per = {k: statistics.median(v) for k, v in by_image.items() if v}
    xs = sorted(per.values())
    out = {"value": round(statistics.median(xs), 1), "n": len(xs), "min": round(xs[0], 1), "max": round(xs[-1], 1)}
    if len(xs) >= IQR_MIN:
        q1, q3 = quartiles(xs)
        out |= {"q1": round(q1, 1), "q3": round(q3, 1), "iqr": round(q3 - q1, 1)}
    return out


SPREAD = ("n", "min", "max", "q1", "q3", "iqr")  # the aggregate's spread keys, as a parameter's context carries them


PROFILE_OVER = "relative position along the parent axis: 0 at its base, 1 at its apex"


def profile(items):
    """[(image, parts)] of counted pinna-insertion annotations (parts keyed '<position><side>') -> the profile's points,
    one per protocol position, base to apex (#24). A position's value in one annotation is the median of its sides;
    each point then aggregates like a parameter does: median of per-image medians, with n, min, max and, from
    IQR_MIN images, q1, q3, iqr, so a point is exactly as well supported as its n says."""
    at = {}
    for image, parts in items:
        here = {}
        for key, v in parts.items(): here.setdefault(float(key[:-1]), []).append(v)
        for pos, vs in here.items(): at.setdefault(pos, {}).setdefault(image, []).append(statistics.median(vs))
    out = []
    for pos in sorted(at):
        agg = aggregate(at[pos])
        out.append({"position": pos, "median": agg["value"]} | {k: agg[k] for k in SPREAD if k in agg})
    return out


def agreement(by_image):
    """Between-annotator spread for images annotated more than once: {images, medianRange, maxRange}, or None."""
    ranges = [max(v) - min(v) for v in by_image.values() if len(v) > 1]
    if not ranges: return None
    return {"images": len(ranges), "medianRange": round(statistics.median(ranges), 1), "maxRange": round(max(ranges), 1)}
