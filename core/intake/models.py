"""Published process models, as pure functions (#72, docs/DECISIONS.md 0036). Used by hand.py to compute a
prediction record's value and by validate.py to recompute it; no network, deterministic."""
import math

DIGITS = 1  # a prediction is stored to a tenth of a degree, like a measurement


def weiskittel_2007_branch_angle(i):
    """Weiskittel, Maguire & Monserud 2007, Forest Ecol. Manag. 245:96-109, Table 5 model 3: branch angle (deg from
    vertical) from tree height HT (m), DBH (cm), site index SI (m), branch height BHT (m), relative branch height
    BHTrel (BHT/HT) and branch diameter BD (mm)."""
    return ((92.2171 - 7.2944 * i["HT"] / i["DBH"])
            * (1 - math.exp(-0.1114 * i["BHT"] + 2.4781 * i["BHTrel"] - 0.0683 * i["SI"])) ** math.exp(0.0146 * i["BD"]))


MODELS = {"weiskittel-2007-branch-angle": {"inputs": ("HT", "DBH", "SI", "BHT", "BHTrel", "BD"), "unit": "deg",
                                           "fn": weiskittel_2007_branch_angle}}


def predict(model, inputs):
    """The model's output for these input values ({name: number}), rounded. KeyError for an unknown model or input."""
    m = MODELS[model]
    return round(m["fn"]({k: inputs[k] for k in m["inputs"]}), DIGITS)
