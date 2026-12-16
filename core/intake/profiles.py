"""Validator rule `profile` (docs/PROFILES.md, #24), kept out of validate.py so that file stays within the context budget."""
import json, re
from . import angles

REF = re.compile(r"\{([a-z0-9.\-_]+)\}")


def profile_errors(records, ids):
    """A parameter's context.profile (docs/PROFILES.md, #24): points ordered by position within 0-1, each with n >= 1 and
    min <= q1 <= median <= q3 <= max (quartiles both or neither, iqr = q3 - q1)."""
    errs = []
    for r in records:
        p = r["context"].get("profile") if isinstance(r.get("context"), dict) else None
        if p is None: continue
        rid, pts = r["id"], p.get("points")
        if r["kind"] != "parameter" or r["type"] != "number": errs.append(f"{rid}: only a number parameter can have a profile"); continue
        errs += profile_matches(r, [ids.get(t) for t in REF.findall(json.dumps(r["context"].get("measurements", [])))])
        if p.get("interpolation") != "linear": errs.append(f"{rid}: profile interpolation must be 'linear'")
        if not isinstance(pts, list) or not pts: errs.append(f"{rid}: profile needs points"); continue
        pos = [q.get("position") for q in pts]
        if not all(isinstance(x, (int, float)) and 0 <= x <= 1 for x in pos): errs.append(f"{rid}: profile positions must be numbers within 0-1"); continue
        if any(b <= a for a, b in zip(pos, pos[1:])): errs.append(f"{rid}: profile positions must increase strictly (base to apex)")
        for q in pts:
            at = f"{rid} profile at {q['position']}"
            if not (isinstance(q.get("n"), int) and q["n"] >= 1): errs.append(f"{at}: n must be a whole number of at least 1"); continue
            if ("q1" in q) != ("q3" in q): errs.append(f"{at}: q1 and q3 come together"); continue
            chain = [q.get(k) for k in ("min", "q1", "median", "q3", "max") if k in q]
            if "min" not in q or "max" not in q or "median" not in q: errs.append(f"{at}: needs median, min and max"); continue
            if any(b < a for a, b in zip(chain, chain[1:])): errs.append(f"{at}: min, q1, median, q3, max must not decrease")
            if "q1" in q and (q["n"] < angles.IQR_MIN or abs(q.get("iqr", q["q3"] - q["q1"]) - (q["q3"] - q["q1"])) > 0.11):
                errs.append(f"{at}: quartiles need n >= {angles.IQR_MIN} and iqr = q3 - q1")
    return errs


def profile_matches(r, ms):
    """A measured parameter's profile is recomputed from its counted measurements' parts; a mismatch is an error."""
    items = [(m["context"]["image"], m["context"]["parts"]) for m in ms if isinstance(m["context"].get("parts"), dict)]
    got = r["context"]["profile"]["points"] if "profile" in r["context"] else None
    if got == (angles.profile(items) if items else None): return []
    return [f"{r['id']}: context.profile does not match its measurements' parts (position, median, n, spread per protocol position)"]


def profile_call_errors(where, node, ids):
    """profile({t}, x) and sampled({t}, x) need a number parameter that has a profile; sampled() draws, so not in the axiom."""
    t, errs = ids.get(node[2][0][1]), []
    if not (t and t["kind"] == "parameter" and t["type"] == "number" and (t.get("context") or {}).get("profile")):
        errs.append(f"{where}: {node[1]}({{{node[2][0][1]}}}, ...) needs a number parameter that has a context.profile")
    if node[1] == "sampled" and where.endswith(".axiom"): errs.append(f"{where}: sampled() draws a random number, so it cannot be used in the axiom")
    return errs
