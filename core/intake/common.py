"""Shared helpers for intake adapters. Standard library only."""
import datetime, json, pathlib, subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCES, CANON = ROOT / "sources", ROOT / "canonical"


def now():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def ref(rid):
    """A reference to another canonical record, written the DTCG way: {id}."""
    return "{" + rid + "}"


def record(rid, label, kind, value=None, vtype=None, definition="", sources=(), iss="", iat="",
           retrieved=None, status="active", context=None):
    """The one canonical shape. Provenance borrowed from JWT (iss/iat);
    context borrowed from OpenFeature's evaluation context. See docs/SCHEMA.md."""
    return {"id": rid, "label": label, "kind": kind, "value": value, "type": vtype,
            "definition": definition, "sources": list(sources),
            "provenance": {"iss": iss, "iat": iat, "retrieved": retrieved},
            "status": status, "context": context or {}}


def manifest(name):
    return json.load(open(SOURCES / name / "source.json", encoding="utf-8"))


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


def write_manifest(name, **fields):
    write_json(SOURCES / name / "source.json", {"name": name, **fields})


def http_get(url, dest=None):
    """GET with curl (works behind the proxy). Returns the body, or writes it to dest."""
    args = ["curl", "-sSfL", "--max-time", "120", url] + (["-o", str(dest)] if dest else [])
    out = subprocess.run(args, capture_output=True, text=True, check=True).stdout
    return out
