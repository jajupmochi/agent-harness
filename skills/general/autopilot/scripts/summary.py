#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Collect local run counts and status. Never read or forward private run text."""
import os
import sys
import time
from control import checked, project_dir, save


def main(argv):
    if len(argv) != 3 or argv[2] not in {"emit", "reviewed"}:
        return 2
    directory = project_dir(argv[1])
    marker = checked(directory/"reviewed.marker")
    if argv[2] == "reviewed":
        save(marker, time.time())
        print("marked reviewed")
        return 0
    reviewed = marker.stat().st_mtime if marker.exists() else 0
    runs = directory/"runs"
    count = 0
    if runs.is_dir() and not runs.is_symlink():
        count = sum(1 for p in runs.iterdir() if not p.is_symlink() and p.is_file()
                    and p.stat().st_mtime > reviewed)
    print(f"{count} legacy run records since last review.")
    for name in ("last-done","last-error","last-warning.json","last-once.json"):
        path = checked(directory/name)
        if path.exists():
            print(name, time.strftime("%F %T", time.localtime(path.stat().st_mtime)))
    return 0


if __name__ == "__main__":
    os.umask(0o077)
    try:
        sys.exit(main(sys.argv))
    except (OSError, ValueError):
        sys.exit(2)
