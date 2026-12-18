"""Check canonical/ against canonical/schema.json plus cross-record rules. Exit 1 on any error."""
import json, re, statistics, sys
from .common import CANON
from . import angles
from .predictions import predictions
from .parts import part_errors
from .plants import plant_errors
from .examples import example_errors
from .profiles import profile_call_errors, profile_errors
from .measurements import MIN_IMAGES, OPEN
from .grammar import GrammarError, arity_errors, context_errors, probability_errors, compile_rules, normalize_rules, parse_word, skeleton, walk

REF = re.compile(r"\{([a-z0-9.\-_]+)\}")
SHA256 = re.compile(r"[0-9a-f]{64}")
GRAMMAR_SAFE = set("[]'")  # non-turn symbols


def load():
    return [r for f in sorted(CANON.glob("*.json")) if f.stem not in ("manifest", "schema")
            for r in json.load(open(f, encoding="utf-8"))["records"]]


def run():
    records = load()
    errs = check(records)
    by_kind = {}
    for r in records: by_kind[r["kind"]] = by_kind.get(r["kind"], 0) + 1
    print(f"validate: {len(records)} records {by_kind}; {len(errs)} errors")
    for e in errs: print("  " + e)
    if errs: sys.exit(1)


def check(records):
    """Every rule, on a list of records in memory. Returns error strings; check/conformance.py tests each one."""
    rec = json.load(open(CANON / "schema.json", encoding="utf-8"))["$defs"]["record"]
    kinds, statuses = rec["properties"]["kind"]["enum"], rec["properties"]["status"]["enum"]
    errs, ids = [], {}
    for r in records:
        rid = r.get("id", "?")
        if rid in ids: errs.append(f"{rid}: duplicate id")
        ids[rid] = r
        errs += [f"{rid}: missing '{k}'" for k in rec["required"] if k not in r]
        if r.get("kind") not in kinds: errs.append(f"{rid}: unknown kind {r.get('kind')!r}")
        if r.get("status") not in statuses: errs.append(f"{rid}: unknown status {r.get('status')!r}")
        p = r.get("provenance", {})
        if not p.get("iss") or not p.get("iat"): errs.append(f"{rid}: provenance needs iss and iat")
        if r.get("status") == "active" and p.get("iss", "").startswith("hand"):
            errs.append(f"{rid}: hand-set values cannot be active")
    for r in records:  # every {reference} must point at a record
        for target in REF.findall(json.dumps([r["value"], r["context"]])):
            if target not in ids: errs.append(f"{r['id']}: reference to missing {{{target}}}")
    errs += grammars(records, ids)
    errs += profile_errors(records, ids)
    for r in records:  # no spread without a sample (#116)
        if r["kind"] == "parameter" and not r["context"].get("measurements") and set(r["context"]) & {"n", "min", "max", "q1", "q3", "iqr", "measuredMedian"}:
            errs.append(f"{r['id']}: a parameter with no measurements cannot carry n, spread or a measured median")
    for r in records:  # a measured parameter aggregates its counted measurements (docs/MEASUREMENT.md)
        if r["kind"] != "parameter" or (r["status"] != "active" and "measurements" not in r["context"]): continue
        ms = [ids.get(t) for t in REF.findall(json.dumps(r["context"].get("measurements", [])))]
        if not ms: errs.append(f"{r['id']}: active parameter needs context.measurements"); continue
        if any(m is None or m["kind"] != "measurement" or m["context"].get("parameter") != "{" + r["id"] + "}"
               or not m["context"].get("counted") for m in ms):
            errs.append(f"{r['id']}: context.measurements must be counted measurement records of this parameter"); continue
        by_image = {}
        for m in ms: by_image.setdefault(m["context"]["image"], []).append(m["value"])
        agg, c = angles.aggregate(by_image), r["context"]
        if (r["value"] if r["status"] == "active" else c.get("measuredMedian")) != agg["value"]:
            errs.append(f"{r['id']}: value is not the median of its per-image medians")
        if any(c.get(k) != agg.get(k) for k in angles.SPREAD):
            errs.append(f"{r['id']}: context n, min, max, q1, q3, iqr do not match its measurements"
                        f" (quartiles only from {angles.IQR_MIN} images)")
        if r["status"] == "active" and agg["n"] < MIN_IMAGES:
            errs.append(f"{r['id']}: active needs at least {MIN_IMAGES} counted images, has {agg['n']}")
    for r in records:
        if r["kind"] == "occurrence" and "by-nc" in str(r["context"].get("dwc", {}).get("license")):
            errs.append(f"{r['id']}: occurrence licence must be CC0 or CC BY")
        if r["kind"] == "measurement":
            if not any(o in r["context"].get("licence", "") for o in OPEN):
                errs.append(f"{r['id']}: image licence must be CC0 or CC BY 4.0")
            c = r["context"]
            who = [c.get("rightsHolder"), c.get("creator")]
            if not all(isinstance(v, str) for v in who) or not (any(v.strip() not in ("", "unknown") for v in who)
                    or ("unknown" in who and c.get("note", "").strip())):
                errs.append(f"{r['id']}: measurement needs a rightsHolder or creator (or \"unknown\" with a note)")
            if not re.match(r"https?://\S+$", c.get("licence") or ""):
                errs.append(f"{r['id']}: measurement licence must be an IRI")
            if not any(s["system"] == "image" for s in r["sources"]):
                errs.append(f"{r['id']}: measurement needs its image in sources")
            rd = r["context"].get("rendition") or {}  # image fingerprint (#49, docs/MEASUREMENT.md)
            printed = (isinstance(rd.get("sha256"), str) and SHA256.fullmatch(rd["sha256"])
                       and isinstance(rd.get("bytes"), int) and rd["bytes"] > 0 and rd.get("url") and rd.get("fingerprinted"))
            if not printed and not (isinstance(rd.get("unfingerprinted"), str) and rd["unfingerprinted"].strip()):
                errs.append(f"{r['id']}: measurement needs an image fingerprint (rendition url, bytes, sha256, "
                            "fingerprinted) or rendition.unfingerprinted saying why not")
            try: got = angles.compute(r["context"].get("quantity"), r["context"].get("landmarks") or {"landmarks": [], "curves": []})
            except (angles.ProtocolError, IndexError, TypeError) as e:
                errs.append(f"{r['id']}: landmarks do not follow the protocol: {e}"); continue
            if got["value"] != r["value"] or got["parts"] != r["context"].get("parts"):
                errs.append(f"{r['id']}: value does not match its landmarks (recomputed {got['value']})"); continue
            u = r["context"].get("uncertainty")  # #40
            if not isinstance(u, dict) or not isinstance(u.get("value"), (int, float)) or u.get("unit") != r["context"].get("unit") \
                    or u.get("method") != angles.UNCERTAINTY:
                errs.append(f"{r['id']}: measurement needs context.uncertainty {{value, unit (the record's), method: {angles.UNCERTAINTY}}}")
            elif u["value"] != angles.uncertainty(got["parts"]):
                errs.append(f"{r['id']}: uncertainty does not match its parts (recomputed {angles.uncertainty(got['parts'])})")
    for r in records:  # environment: grid-cell value, not a site measurement (#33, 0033)
        if r["kind"] != "environment": continue
        c = r["context"]
        if c.get("scope") != "grid-cell" or not all(c.get(k) for k in ("dataset", "resolution", "licence", "unit")):
            errs.append(f"{r['id']}: environment value needs scope grid-cell, dataset, resolution, licence and unit")
        oc = REF.findall(str(c.get("occurrence")))  # #103
        occ = ids.get(oc[0]) if len(oc) == 1 else None
        if not occ or occ["kind"] != "occurrence":
            errs.append(f"{r['id']}: context.occurrence must reference an occurrence record"); continue
        key = next((s["id"] for s in occ["sources"] if s["system"] == "GBIF"), None)
        ms = [ids.get(t) for t in REF.findall(json.dumps(c.get("measurements", [])))]
        gbif = lambda m: next((s["id"] for s in m["sources"] if s["system"] == "GBIF"), None)  # None: nothing to compare
        if not ms or any(m is None or m["kind"] != "measurement" or gbif(m) not in (None, key) for m in ms):
            errs.append(f"{r['id']}: context.measurements must be measurement records of occurrence {key}")
    return errs + predictions(records, ids) + descriptors(records, ids) + part_errors(records, ids) + plant_errors(records, ids) + example_errors(records, ids)


# --- parametric grammars (#28, docs/GRAMMAR.md) ---

LITERALS = {0, 1, 2}  # structural constants; every other number in a grammar is a {token}


def grammars(records, ids):
    """Per species: rules and axiom parse, arities match, {tokens} are numbers, literals 0/1/2 only, turns bound, contexts exist."""
    errs = []
    for r in records:
        if r["kind"] != "parameter" or not r["id"].endswith(".rules"): continue
        sp, rid = r["id"][:-len(".rules")], r["id"]
        try:
            compiled = compile_rules(r["value"])
        except (GrammarError, KeyError, TypeError, AttributeError) as e:
            errs.append(f"{rid}: does not parse: {e}"); continue
        axiom_rec = ids.get(sp + ".axiom")
        words = [(rid + f" rule {s}", w, cond) for s, (_, cases) in compiled.items() for cond, w, *_ in cases]
        if axiom_rec:
            try: words.append((sp + ".axiom", parse_word(axiom_rec["value"]), None))
            except GrammarError as e: errs.append(f"{sp}.axiom: does not parse: {e}")
        bound = set((ids.get(sp + ".turns") or {"value": {}})["value"])
        for where, w, cond in words:
            errs += arity_errors(w, compiled, where)
            trees = [a for _, args in w for a in args] + ([cond] if cond else [])
            for node in (n for t in trees for n in walk(t)):
                if node[0] == "num" and node[1] not in LITERALS:
                    errs.append(f"{where}: use a token for {node[1]}; only 0, 1, 2 may be literals")
                if node[0] == "call" and node[1] in ("profile", "sampled"): errs += profile_call_errors(where, node, ids)
                if node[0] == "ref":
                    t = ids.get(node[1])
                    if t and not (t["kind"] == "parameter" and t["type"] == "number"):
                        errs.append(f"{where}: {{{node[1]}}} is not a number token")
            loose = {s for s, _ in w if not s.isalnum() and s not in GRAMMAR_SAFE} - bound
            if loose: errs.append(f"{where}: turn symbols {sorted(loose)} not bound in {sp}.turns")
        errs += context_errors(compiled, words, rid)
        errs += probability_errors(compiled, ids, rid)
    return errs


def first_cases(rules):
    """{symbol: bare successor of its first case}: what the descriptor checks read (docs/GRAMMAR.md)."""
    try: return {s: skeleton(r["cases"][0]["successor"]) for s, r in normalize_rules(rules).items()}
    except (KeyError, TypeError, AttributeError, IndexError): return {}


# --- named states (#55): a descriptor names a state; the grammar must draw what it claims ---

def nodes(body):
    """Top-level lateral groups of a rule body, split into nodes at each F: [[(turn symbol, laterals)], ...]."""
    out, cur, depth, group = [], [], 0, ""
    for c in body:
        if c == "[":
            depth += 1
            if depth == 1: group = ""; continue
        if c == "]":
            depth -= 1
            if depth == 0:
                cur.append((group[:1], {x for x in group if x.isalpha() and x != "F"})); continue
        if depth: group += c
        elif c == "F":
            if cur: out.append(cur)
            cur = []
    if cur: out.append(cur)
    return out


def degree(sym, rules, seen=()):
    """Pinnation degree: how many levels of lateral-bearing axes hang below this rule."""
    if sym not in rules or sym in seen: return 0
    lats = {x for node in nodes(rules[sym]) for _, ls in node for x in ls}
    return 1 + max((degree(x, rules, seen + (sym,)) for x in lats), default=-1) if lats else 0


def descriptors(records, ids):
    errs = []
    deref = lambda v: ids.get(v[1:-1]) if isinstance(v, str) and v.startswith("{") else None
    for r in records:
        if r["kind"] == "state" and (deref(r["context"].get("quality")) or {}).get("kind") != "quality":
            errs.append(f"{r['id']}: state must belong to a quality record")
        if r["kind"] != "parameter" or r["type"] != "state": continue
        rid, c = r["id"], r["context"]
        claim = deref(r["value"])
        if not claim or claim["kind"] != "state": errs.append(f"{rid}: value must reference a state"); continue
        if claim["context"]["quality"] != c.get("quality"):
            errs.append(f"{rid}: state {claim['id']} belongs to another quality"); continue
        drawn = deref(c["drawnAs"]) if "drawnAs" in c else claim
        if drawn is not claim and (drawn is None or drawn["context"]["quality"] != c["quality"]):
            errs.append(f"{rid}: drawnAs must be a state of the same quality"); continue
        if drawn is not claim and not c.get("note"):
            errs.append(f"{rid}: drawing something other than the claim needs context.note")
        sp = rid.split(".descriptor.")[0]
        rules = first_cases((ids.get(sp + ".rules") or {}).get("value") or {})
        turns = (ids.get(sp + ".turns") or {}).get("value") or {}
        q = c["quality"][1:-1].split(".", 1)[1]
        for sym in [c["rule"]] if "rule" in c else c.get("rules", []):
            if sym not in rules: errs.append(f"{rid}: rule {sym!r} not in {sp}.rules")
        if errs and errs[-1].startswith(rid + ": rule"): continue
        if q == "dissection":
            got = degree(c["rule"], rules)
            if got != drawn["value"]:
                errs.append(f"{rid}: grammar nests {got} level(s) below {c['rule']}, {drawn['id']} needs {drawn['value']}")
        elif q == "branching-mode":
            for sym in c["rules"]:
                cont = rules[sym].rstrip("'").endswith(sym)
                if cont != drawn["value"]:
                    errs.append(f"{rid}: rule {sym} {'ends' if cont else 'does not end'} with its own apex, so it is not {drawn['label']}")
        elif q == "lateral-arrangement":
            lat = c["lateral"]
            per = [[t for t, ls in node if lat in ls] for node in nodes(rules[c["rule"]])]
            per = [n for n in per if n]
            want = drawn["value"]
            if not per: errs.append(f"{rid}: rule {c['rule']} bears no {lat}"); continue
            if any((len(n) < want) if drawn["context"].get("minimum") else (len(n) != want) for n in per):
                errs.append(f"{rid}: rule {c['rule']} has {[len(n) for n in per]} {lat} per node, {drawn['id']} needs {want}")
            sign = lambda t: (turns.get(t) or {}).get("sign")
            if want == 2 and any(sorted(sign(t) for t in n) != [-1, 1] for n in per):
                errs.append(f"{rid}: an opposite pair must turn to both sides")
            div = deref(c.get("divergence"))
            if "divergence" in c:
                if not div or div["context"]["quality"] != "{quality.divergence-angle}":
                    errs.append(f"{rid}: divergence must be a divergence-angle state"); continue
                if want == 1 and div["value"] == 180:  # distichous drawn in 2D: successive laterals on alternating sides
                    signs = [sign(n[0]) for n in per]
                    if any(a == b for a, b in zip(signs, signs[1:])):
                        errs.append(f"{rid}: {div['id']} needs successive {lat} on alternating sides, grammar turns {signs}")
                elif not c.get("note"):
                    errs.append(f"{rid}: {div['id']} cannot be drawn in 2D; say so in context.note")
    return errs
