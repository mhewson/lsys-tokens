"""Read and write landmark files in TPS, the morphometrics format of tpsDig (docs/MEASUREMENT.md, #22).

One file per image per annotator, one specimen per file:
  LM=n            then n lines "x y"     fixed landmarks, in the order the protocol lists them
  CURVES=k        then per curve POINTS=m and m lines "x y"
  IMAGE=, ID=, COMMENT=
Coordinates follow tpsDig: pixels of the stated rendition, origin at the bottom-left (y up). A missing
landmark is written "-1 -1", the usual TPS convention, and read back as None."""
MISSING = (-1.0, -1.0)


def _num(s):
    return float(s)


def parse(text):
    """TPS text -> {"landmarks": [(x, y) | None], "curves": [[(x, y)]], "image", "id", "comment"}."""
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    out, i = {"landmarks": [], "curves": [], "image": None, "id": None, "comment": None}, 0

    def pts(n):
        nonlocal i
        got = []
        for _ in range(n):
            x, y = lines[i].split()[:2]; i += 1
            p = (_num(x), _num(y))
            got.append(None if p == MISSING else p)
        return got

    while i < len(lines):
        key, _, val = lines[i].partition("="); key = key.upper(); i += 1
        if key == "LM": out["landmarks"] = pts(int(val))
        elif key == "CURVES":
            for _ in range(int(val)):
                k, _, m = lines[i].partition("="); i += 1
                if k.upper() != "POINTS": raise ValueError(f"TPS: expected POINTS=, got {lines[i - 1]!r}")
                c = pts(int(m))
                if any(p is None for p in c): raise ValueError("TPS: curve points cannot be missing")
                out["curves"].append(c)
        elif key in ("IMAGE", "ID", "COMMENT"): out[key.lower()] = val
        elif key == "SCALE": pass
        else: raise ValueError(f"TPS: unknown line {lines[i - 1]!r}")
    return out


def fmt(p):
    x, y = MISSING if p is None else p
    return f"{x:g} {y:g}"


def write(landmarks, curves=(), image="", id="", comment=""):
    """The inverse of parse, as text."""
    out = [f"LM={len(landmarks)}"] + [fmt(p) for p in landmarks]
    if curves:
        out.append(f"CURVES={len(curves)}")
        for c in curves: out += [f"POINTS={len(c)}"] + [fmt(p) for p in c]
    out += [f"IMAGE={image}", f"ID={id}"] + ([f"COMMENT={comment}"] if comment else [])
    return "\n".join(out) + "\n"


def from_pixels(points, height):
    """Image pixels (y down, as viewers show them) -> TPS coordinates (y up)."""
    return [None if p is None else (p[0], height - p[1]) for p in points]
