#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Build/refresh the local autoresearch tool index from the two upstream awesome-lists.

Token-efficient design: this is the ONLY place the full lists are read. The result is a
compact local index (``index.json`` in the user cache) that ``query.py`` searches; the catalog is NEVER
loaded wholesale into an agent's context. Run on demand or via the weekly systemd timer.

Stdlib only (no pip deps). Records each upstream commit SHA in ``state.json`` so updates
can be tracked cheaply by ``check_updates.py``.

Sources:
  - alvinreal/awesome-autoresearch  (parsed from README.md; CC0)
  - yibie/awesome-autoresearch      (parsed from categories/*.md, auto-discovered)
"""

from __future__ import annotations

import datetime as dt
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import urllib.request


# Load the trusted sibling under python -I as well. No package installation needed.
sys.path.insert(0, str(Path(__file__).resolve().parent))
try:
    from _autoresearch_store import SOURCES, UA, cache_dir
finally:
    sys.path.pop(0)

DATA = cache_dir()

BADGE = re.compile(r"!\[[^\]]*\]\([^)]*\)")
LINK = re.compile(r"\[([^\]]+)\]\((https?://[^)\s]+)\)")
HEADER = re.compile(r"^(#{2,4})\s+(.*?)\s*#*$")
EMOJI = re.compile(r"[\U0001f000-\U0001faff☀-➿️]")
SKIP_NAMES = {"source", "contributing", "license", "prs welcome", "awesome", "back to top"}


def now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).isoformat()


def fetch(url: str, timeout: int = 30) -> str:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:  # noqa: S310 (trusted hosts)
        return r.read().decode("utf-8", "replace")


def raw_url(owner: str, repo: str, branch: str, path: str) -> str:
    return f"https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{path}"


def deemoji(s: str) -> str:
    return EMOJI.sub("", s).strip(" :#").strip()


def clean_desc(line: str) -> str:
    s = BADGE.sub("", line)
    s = LINK.sub("", s)
    s = s.strip().lstrip("-*|").strip()
    s = re.sub(r"^[—–-]\s*", "", s).strip()
    s = s.strip("|").strip()
    return re.sub(r"\s+", " ", s)[:280]


def parse(md: str, source: str, fixed_category: str | None = None) -> list[dict]:
    out: list[dict] = []
    section = fixed_category or "(general)"
    for line in md.splitlines():
        if fixed_category is None:
            h = HEADER.match(line)
            if h:
                section = deemoji(h.group(2)) or section
                continue
        for m in LINK.finditer(line):
            name, url = m.group(1).strip(), m.group(2).strip()
            name = re.sub(r"^[*_`\s]+|[*_`\s]+$", "", name)  # strip markdown bold/italic/code
            if "img.shields.io" in url or "awesome.re" in url or url.endswith("/badge.svg"):
                continue
            if not name or name.lower() in SKIP_NAMES:
                continue
            out.append({"name": name, "url": url, "category": section,
                        "source": source, "desc": clean_desc(line)})
    return out


def latest_sha(owner: str, repo: str, branch: str):
    try:
        url = f"https://api.github.com/repos/{owner}/{repo}/commits?sha={branch}&per_page=1"
        data = json.loads(fetch(url, timeout=20))
        sha = data[0]["sha"]
        if not re.fullmatch("[0-9a-f]{40}", sha):
            raise ValueError("unexpected upstream revision")
        return sha, data[0]["commit"]["committer"]["date"]
    except Exception as e:  # noqa: BLE001 (best-effort; rate limits expected)
        print(f"[warn] latest_sha {owner}/{repo}: {e}", file=sys.stderr)
        return None, None


def collect(src: dict) -> list[dict]:
    owner, repo, branch = src["owner"], src["repo"], src["branch"]
    entries: list[dict] = []
    if src["mode"] == "readme":
        entries = parse(fetch(raw_url(owner, repo, branch, "README.md")), src["key"])
    elif src["mode"] == "categories":
        readme = fetch(raw_url(owner, repo, branch, "README.md"))
        cats = sorted(set(re.findall(r"categories/([\w-]+\.md)", readme)))
        for c in cats:
            cmd = fetch(raw_url(owner, repo, branch, f"categories/{c}"))
            catname = c[:-3].replace("-", " ").title()
            entries += parse(cmd, src["key"], fixed_category=catname)
    # de-duplicate within a source by normalized URL
    seen, dedup = set(), []
    for e in entries:
        k = e["url"].rstrip("/").lower()
        if k in seen:
            continue
        seen.add(k)
        dedup.append(e)
    return dedup


# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
def save(name, data, indent=None):
    """Replace one complete file at a time. Preserve the last usable snapshot on fetch errors."""
    fd, tmp = tempfile.mkstemp(dir=DATA)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as out:
            json.dump(data, out, ensure_ascii=False, indent=indent)
        os.replace(tmp, os.path.join(DATA, name))
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def main() -> int:
    os.makedirs(DATA, mode=0o700, exist_ok=True)
    all_entries: list[dict] = []
    state = {"generated": now_iso(), "sources": {}}
    for src in SOURCES:
        sha, date = latest_sha(src["owner"], src["repo"], src["branch"])
        # Pin category and README reads to the recorded commit whenever available.
        try:
            entries = collect({**src, "branch": sha or src["branch"]})
        except Exception as e:  # noqa: BLE001
            print(f"[warn] {src['key']}: fetch/parse failed: {e}", file=sys.stderr)
            entries = []
        if not entries:
            print("[warn] incomplete refresh, retained previous index", file=sys.stderr)
            return 1
        state["sources"][src["key"]] = {
            "owner": src["owner"], "repo": src["repo"], "branch": src["branch"],
            "sha": sha[:12] if sha else None, "upstream_commit_date": date, "synced_at": now_iso(),
            "n_entries": len(entries), "url": f"https://github.com/{src['owner']}/{src['repo']}",
        }
        all_entries += entries
        print(f"[ok] {src['key']}: {len(entries)} entries  sha={sha}")
    index = {"generated": state["generated"], "n": len(all_entries),
             "sources": [s["key"] for s in SOURCES], "entries": all_entries}
    save("index.json", index)
    save("state.json", state, indent=2)
    print(f"[done] {len(all_entries)} total entries -> {os.path.join(DATA, 'index.json')}")
    return 0 if all_entries else 1


if __name__ == "__main__":
    sys.exit(main())
