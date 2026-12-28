#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Compare local catalog revisions with GitHub. Exit 0 unchanged, 1 changed, 2 unknown."""

from __future__ import annotations

import json
from pathlib import Path
import re
import sys
import urllib.request

# Load the trusted sibling under python -I as well. No package installation needed.
sys.path.insert(0, str(Path(__file__).resolve().parent))
try:
    from _autoresearch_store import SOURCES, UA, load_index
finally:
    sys.path.pop(0)


def head_sha(owner: str, repo: str, branch: str) -> str:
    url = f"https://api.github.com/repos/{owner}/{repo}/commits?sha={branch}&per_page=1"
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as r:  # noqa: S310
        return json.loads(r.read())[0]["sha"][:12]


def checked_revisions():
    folder, index = load_index(Path(__file__).resolve().parents[1] / "data")
    state = json.loads((folder / "state.json").read_text(encoding="utf-8"))
    if (not isinstance(state, dict) or not index.get("generated")
            or index["generated"] != state.get("generated")):
        raise ValueError("snapshot mismatch")
    revisions = {}
    for src in SOURCES:
        key = src["key"]
        metadata = state["sources"][key]
        if (not isinstance(metadata, dict)
                or any(src[k] != metadata.get(k) for k in ("owner", "repo", "branch"))
                or not re.fullmatch("[0-9a-f]{12}", metadata.get("sha", ""))
                or not any(entry["source"] == key for entry in index["entries"])):
            raise ValueError("incomplete metadata")
        revisions[key] = metadata["sha"]
    return revisions


def main() -> int:
    try:
        revisions = checked_revisions()
    except (OSError, ValueError, TypeError, KeyError):
        print("UNKNOWN: missing or inconsistent index and revision metadata. "
              "Refresh only within scope via scripts/update_index.py.", file=sys.stderr)
        return 2
    stale = failed = False
    for src in SOURCES:
        key = src["key"]
        try:
            # Never derive network destinations from a cached file.
            cur = head_sha(src["owner"], src["repo"], src["branch"])
            if not re.fullmatch("[0-9a-f]{12}", cur):
                raise ValueError("unexpected upstream revision")
        except (OSError, ValueError, TypeError, KeyError, IndexError):
            print(f"{key}: UNKNOWN (upstream check failed)", file=sys.stderr)
            failed = True
            continue
        if cur != revisions[key]:
            print(f"{key:9s}: STALE     stored={revisions[key]}  upstream={cur}")
            stale = True
        else:
            print(f"{key:9s}: up-to-date ({cur})")
    if stale:
        print("Upstream changed. Refresh within scope via scripts/update_index.py.")
    return 2 if failed else int(stale)


if __name__ == "__main__":
    sys.exit(main())
