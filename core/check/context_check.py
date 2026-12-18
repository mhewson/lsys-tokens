"""Context check (#64): the repo's routing and context files still match the repo. python3 core/check/context_check.py

Fails if
  - a folder that needs a context file lacks one (core/, apps/, examples/, docs/ and each folder directly under core/, apps/, examples/);
  - a context file grows past CONTEXT_MAX bytes;
  - a path named in CLAUDE.md doesn't exist;
  - a task row in CLAUDE.md's "Read first" table names a generated file, or its must-read set (plus the "Any task" row) exceeds TASK_BUDGET bytes;
  - docs/README.md misses a doc, or states a size more than 50% (and 2 KB) off;
  - decision numbers in docs/DECISIONS.md are not 0001, 0002, ... in order (append-only), except one trailing `## 0NEXT:` heading a PR may leave for `npm run stamp` (#170);
  - docs/CHANGELOG.md has a `vNEXT` entry anywhere but first, or more than one.
Reads only small markdown files and file sizes, never file contents of data."""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONTEXT_NAMES = ("README.md", "AGENTS.md", "CONTEXT.md")
CONTEXT_MAX = 4096
TASK_BUDGET = 40_000
GENERATED = (re.compile(r"^core/dist/"), re.compile(r"^core/canonical/(?!schema\.json$)[^/]+\.json$"))
TICK = re.compile(r"`([^`\s]+)`")


def context_folders():
    tops = [ROOT / n for n in ("core", "apps", "examples", "docs")]
    subs = [d for t in tops[:3] if t.is_dir() for d in sorted(t.iterdir())
            if d.is_dir() and not d.name.startswith((".", "_")) and d.name != "node_modules"]
    return tops + subs


def resolve(token):
    """Files a CLAUDE.md path token names: <placeholder> means one file (the largest counts), * means all."""
    path = token.split("#")[0].rstrip("/")
    if "<" in path:
        files = sorted(ROOT.glob(re.sub(r"<[^>]+>", "*", path)), key=lambda f: f.stat().st_size)
        return files[-1:] or None
    files = list(ROOT.glob(path)) if "*" in path else ([ROOT / path] if (ROOT / path).exists() else [])
    return files or None


def size(files):
    return sum(f.stat().st_size if f.is_file() else 0 for f in files)


def main():
    errs, report = [], []
    for d in context_folders():
        rel = d.relative_to(ROOT).as_posix()
        found = [d / n for n in CONTEXT_NAMES if (d / n).is_file()]
        if not d.is_dir() or not found: errs.append(f"{rel}/: no context file ({' or '.join(CONTEXT_NAMES)})"); continue
        n = found[0].stat().st_size
        report.append(f"{rel}/{found[0].name} {n / 1024:.1f} KB")
        if n > CONTEXT_MAX: errs.append(f"{rel}/{found[0].name}: {n} bytes, over {CONTEXT_MAX}; move detail into docs/")

    router = (ROOT / "CLAUDE.md").read_text(encoding="utf-8")
    for tok in sorted(set(TICK.findall(router))):
        if "/" not in tok or tok.startswith(("@", "http", "/")) or "..." in tok: continue
        if resolve(tok) is None: errs.append(f"CLAUDE.md names {tok}, which doesn't exist")
    section = router.split("## Read first", 1)[-1].split("\n## ", 1)[0]
    rows = [line.split("|")[1:3] for line in section.splitlines() if line.startswith("|") and not line.startswith("|---")][1:]
    rows = [(task.strip(), [t for t in TICK.findall(paths) if "/" in t or t.endswith(".md")]) for task, paths in rows]
    base = next((size(f for t in toks for f in resolve(t) or []) for task, toks in rows if task.lower().startswith("any task")), 0)
    for task, toks in rows:
        for t in toks:
            if any(g.match(t.split("#")[0]) for g in GENERATED): errs.append(f"CLAUDE.md task '{task}': {t} is generated, not a must-read")
        total = size(f for t in toks for f in resolve(t) or []) + (0 if task.lower().startswith("any task") else base)
        report.append(f"task '{task}': {total / 1024:.1f} KB")
        if total > TASK_BUDGET: errs.append(f"CLAUDE.md task '{task}': must-read set is {total} bytes, over {TASK_BUDGET}")

    index = (ROOT / "docs/README.md").read_text(encoding="utf-8")
    for doc in sorted((ROOT / "docs").glob("*.md")):
        if doc.name == "README.md": continue
        m = re.search(rf"\]\({re.escape(doc.name)}\)[^\n]*?~(\d+) KB", index)
        if not m: errs.append(f"docs/README.md: no entry with '~N KB' for {doc.name}"); continue
        stated, actual = int(m.group(1)), doc.stat().st_size / 1024
        if abs(actual - stated) > max(2, stated / 2): errs.append(f"docs/README.md: {doc.name} listed ~{stated} KB, is {actual:.0f} KB")

    text = (ROOT / "docs/DECISIONS.md").read_text(encoding="utf-8")
    nums = [int(n) for n in re.findall(r"^## (\d{4}):", text, re.M)]
    if nums != list(range(1, len(nums) + 1)): errs.append(f"docs/DECISIONS.md: numbers not 1..{len(nums)} in order (append-only)")
    heads = re.findall(r"^## (\d{4}|0NEXT):", text, re.M)  # a PR may leave one 0NEXT, last, for the stamp step (#170)
    if heads.count("0NEXT") > 1 or ("0NEXT" in heads and heads[-1] != "0NEXT"): errs.append("docs/DECISIONS.md: at most one 0NEXT heading, and it must be last")
    entries = re.findall(r"^- \*\*(v[\d.]+|vNEXT)\*\*", (ROOT / "docs/CHANGELOG.md").read_text(encoding="utf-8"), re.M)
    if entries.count("vNEXT") > 1 or ("vNEXT" in entries and entries[0] != "vNEXT"): errs.append("docs/CHANGELOG.md: at most one vNEXT entry, and it must be first")

    print(f"context-check: {len(report)} sizes checked; {len(errs)} errors")
    for line in report: print("  " + line)
    for e in errs: print("  ERROR " + e)
    if errs: sys.exit(1)


if __name__ == "__main__":
    main()
