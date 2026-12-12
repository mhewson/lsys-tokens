"""Image fingerprints (#49, docs/MEASUREMENT.md). npm run check:images (root), or python3 -m check.images (core/).

Downloads every measured image's annotated rendition (annotations.json -> rendition.url) once, into a temporary
directory that is deleted afterwards, and compares it with the recorded fingerprint: SHA-256, byte size, pixel
width and height. Prints one line per annotation: ok, changed (what differs), missing (the download failed) or
unfingerprinted (with the recorded reason). Exit 1 if any image is changed or missing.

  --record   also fill in the fingerprint of annotations that have none yet (no sha256, no unfingerprinted),
             e.g. after a new annotation; the width and height must match the rendition already recorded.

Needs the network and every image host (CLAUDE.md, Network); not part of npm run all. It downloads every measured
image (tens of MB, mostly the herbarium scans), so ask the owner before running it. Never commit the images.
Standard library only: dimensions are read from the JPEG or PNG header."""
import datetime, hashlib, json, struct, subprocess, sys, tempfile
from pathlib import Path

ANNOTATIONS = Path(__file__).resolve().parent.parent / "sources" / "measurements" / "annotations.json"


def dimensions(b):
    """(width, height) from a JPEG or PNG header, or None."""
    if b[:8] == b"\x89PNG\r\n\x1a\n": return struct.unpack(">II", b[16:24])
    if b[:2] != b"\xff\xd8": return None
    i = 2
    while i + 9 < len(b):
        if b[i] != 0xFF: i += 1; continue
        m = b[i + 1]
        if m in (0xD8, 0x01) or 0xD0 <= m <= 0xD7 or m == 0xFF: i += 1 if m == 0xFF else 2; continue
        n = struct.unpack(">H", b[i + 2:i + 4])[0]
        if 0xC0 <= m <= 0xCF and m not in (0xC4, 0xC8, 0xCC):
            h, w = struct.unpack(">HH", b[i + 5:i + 9]); return w, h
        i += 2 + n
    return None


def fingerprint(b):
    w, h = dimensions(b) or (None, None)
    return {"width": w, "height": h, "bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()}


def download(url, dest):
    """Once, with one retry; None if it fails twice (a refusing host is reported, not worked around)."""
    for _ in range(2):
        if subprocess.run(["curl", "-sSfL", "--max-time", "300", "-o", str(dest), url]).returncode == 0:
            return dest.read_bytes()
    return None


def main(argv):
    record = "--record" in argv
    raw = json.loads(ANNOTATIONS.read_text(encoding="utf-8"))
    bad, changed_file = 0, False
    with tempfile.TemporaryDirectory() as tmp:
        for i, a in enumerate(raw["annotations"]):
            rd, name = a["rendition"], a["file"]
            if rd.get("unfingerprinted") and not rd.get("sha256"):
                print(f"unfingerprinted  {name}  ({rd['unfingerprinted']})"); continue
            if not rd.get("url"):
                print(f"missing          {name}  (no rendition.url)"); bad += 1; continue
            b = download(rd["url"], Path(tmp) / f"{i}.img")
            if b is None:
                print(f"missing          {name}  ({rd['url']} did not download)"); bad += 1; continue
            got = fingerprint(b)
            if not rd.get("sha256"):
                if record and (got["width"], got["height"]) == (rd["width"], rd["height"]):
                    rd.update(bytes=got["bytes"], sha256=got["sha256"], fingerprinted=datetime.date.today().isoformat())
                    changed_file = True; print(f"recorded         {name}")
                else:
                    print(f"unfingerprinted  {name}  (no sha256 recorded" + (
                        f"; downloaded {got['width']}x{got['height']}, rendition says {rd['width']}x{rd['height']})"
                        if record else "; run with --record)"))
                    bad += record
                continue
            diff = [f"{k} {rd.get(k)} -> {got[k]}" for k in ("sha256", "bytes", "width", "height") if rd.get(k) != got[k]]
            print(f"changed          {name}  ({'; '.join(diff)})" if diff else f"ok               {name}")
            bad += bool(diff)
    if changed_file:
        ANNOTATIONS.write_text(json.dumps(raw, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"images: {len(raw['annotations'])} annotations, {bad} changed or missing")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
