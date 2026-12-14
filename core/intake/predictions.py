"""Validator rules for prediction records (#72, docs/DECISIONS.md 0036); called from validate.check."""
import json, re
from . import models

REF = re.compile(r"\{([a-z0-9.\-_]+)\}")


def predictions(records, ids):
    """A prediction cites its model, names every input as a number with unit and cited source, equals what the model
    gives for them, points at a parameter, and is unverified; and no parameter takes its value from a prediction."""
    errs = []
    for r in records:
        if r["kind"] != "prediction": continue
        rid, c = r["id"], r["context"]
        m, inputs = c.get("model") or {}, c.get("inputs")
        spec = models.MODELS.get(m.get("id"))
        if spec is None or not all(isinstance(m.get(k), str) and m[k].strip() for k in ("citation", "equation")) \
                or not any(s["system"] == "literature" and s["iri"].startswith("http") for s in r["sources"]):
            errs.append(f"{rid}: prediction must cite a known model (id, citation, equation, and a literature source IRI)"); continue
        if r["status"] != "unverified": errs.append(f"{rid}: a prediction is always unverified")
        bad = not isinstance(inputs, dict) or set(inputs) != set(spec["inputs"]) or any(
            not isinstance(v, dict) or isinstance(v.get("value"), bool) or not isinstance(v.get("value"), (int, float))
            or not v.get("unit") or not str(v.get("source", "")).strip() for v in inputs.values())
        if bad:
            errs.append(f"{rid}: inputs must be exactly {list(spec['inputs'])}, each a number with a unit and a cited source"); continue
        if c.get("unit") != spec["unit"]: errs.append(f"{rid}: unit must be {spec['unit']}")
        want = models.predict(m["id"], {k: v["value"] for k, v in inputs.items()})
        if r["value"] != want: errs.append(f"{rid}: value is not what the model gives for its inputs (recomputed {want})")
        target = ids.get((c.get("parameter") or "")[1:-1])
        if not target or target["kind"] != "parameter": errs.append(f"{rid}: context.parameter must reference a parameter")
    preds = {r["id"] for r in records if r["kind"] == "prediction"}
    for r in records:  # a prediction never sets a value: no parameter reads one
        if r["kind"] == "parameter" and any(t in preds for t in REF.findall(json.dumps(r["value"]))):
            errs.append(f"{r['id']}: a parameter never takes its value from a prediction")
    return errs
