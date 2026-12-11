"""Hand-authored source: values we set ourselves. Always status=unverified."""
import json
from .common import SOURCES, record, ref

NAME = "hand"


def load():
    d = SOURCES / NAME
    return {f.stem: json.load(open(f, encoding="utf-8")) for f in sorted(d.glob("*.json")) if f.stem != "source"}


def normalize(hand):
    L, out = hand["lsystem"], []
    meta = dict(iss=L["iss"], iat=L["authored"], status="unverified")
    for sp, p in L["species"].items():
        tx = {"taxon": ref("taxon." + sp)}
        for k in ("axiom", "rules", "iterations", "shrink"):
            out.append(record(f"lsystem.{sp}.{k}", k, "parameter", value=p[k],
                vtype="number" if k in ("iterations", "shrink") else "grammar",
                definition=p["note"], context=tx, **meta))
        for name, deg in p["angles"].items():
            desc, structure = L["angleDefs"][name]
            out.append(record(f"lsystem.{sp}.angle.{name}", f"angle.{name}", "parameter", value=deg,
                vtype="number", definition=desc,
                context=tx | {"unit": "deg", "structure": ref(structure)}, **meta))
        turns = {}
        for left, name in p["turns"].items():
            a = ref(f"lsystem.{sp}.angle.{name}")
            turns[left], turns[L["turnPairs"][left]] = {"angle": a, "sign": 1}, {"angle": a, "sign": -1}
        out.append(record(f"lsystem.{sp}.turns", "turns", "parameter", value=turns, vtype="grammar",
            definition="Turn symbol -> angle token it rotates by (sign +1 left, -1 right)", context=tx, **meta))
    return out
