#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Optional elapsed-time check. A target does not authorize extra work or another call."""
import json
import os
import sys
import time
from control import checked, project_dir, save


def main(argv):
    if len(argv) < 3:
        print("floor.py <project> start|elapsed|check|set <minutes>")
        return 2
    directory = project_dir(argv[1])
    path = checked(directory/"floor.json")
    state = json.loads(path.read_text()) if path.exists() else {"floor_min": 0, "start": None}
    cmd = argv[2]
    if cmd in {"set", "start"}:
        if cmd == "set":
            if len(argv) != 4 or not argv[3].isdecimal():
                return 2
            state["floor_min"] = int(argv[3])
        else:
            state["start"] = time.time()
        directory.mkdir(mode=0o700, parents=True, exist_ok=True)
        save(path, state)
        print(f"floor={state['floor_min']}min")
        return 0
    if cmd not in {"elapsed", "check"}:
        return 2
    if state.get("start") is None:
        print("no run started")
        return 1
    elapsed = max(0, time.time() - state["start"]) / 60
    target = state.get("floor_min", 0)
    print(f"{elapsed:.1f}" if cmd == "elapsed" else f"elapsed={elapsed:.1f}min floor={target}min")
    return int(cmd == "check" and elapsed < target)


if __name__ == "__main__":
    os.umask(0o077)
    try:
        sys.exit(main(sys.argv))
    except (OSError, ValueError, TypeError, AttributeError):
        sys.exit(2)
