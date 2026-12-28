#!/usr/bin/env python3
# autopilot-stamp · version: 0.1.0 · created: 2026-06-27 · updated: 2026-06-27
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Report installed version drift for manual review.

Exit 10 means the configured version differs. Exit 0 covers a match or an
unknown comparison. Neither result authorizes changing timers or running work.
"""
from __future__ import annotations

import os
import sys
import re

from control import cron, project_dir

SKILL = os.path.expanduser("~/.claude/skills/autopilot")
BASE = os.path.expanduser("~/.claude/autopilot")


def _read_version() -> str:
    for p in (os.path.join(SKILL, "VERSION"), os.path.join(BASE, "bin", "VERSION")):
        try:
            with open(p, encoding="utf-8") as f:
                v = f.read().strip()
            if re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,63}", v):
                return v
        except OSError:
            continue
    return ""


def _configured_version(proj: str) -> str:
    try:
        v = str(cron(project_dir(proj, BASE)).get("configured_with_version", "")).strip()
        return v if re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,63}", v) else ""
    except (OSError, ValueError):
        return ""


def main(argv) -> int:
    try:
        project_dir(argv[1], BASE)
    except (IndexError, ValueError):
        print("usage: update_check.py <proj>", file=sys.stderr)
        return 0
    proj = argv[1]
    cur = _read_version()
    cfg = _configured_version(proj)
    if not cur:
        print("unknown (no installed VERSION)")
        return 0
    if not cfg:
        print(f"unknown (no configured_with_version for {proj}; current {cur})")
        return 0
    if cur != cfg:
        print(f"UPDATED {cfg} -> {cur}")
        return 10
    print("current")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
