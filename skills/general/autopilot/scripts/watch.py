#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Report missed cycles and legacy failures locally. No wakeups or recovery calls."""
import json
import os
from pathlib import Path
import re
import sys
import time

from control import checked, cron, project_dir, save
from cycle_status import _now, compute

BASE = os.path.expanduser("~/.claude/autopilot")
STUCK_AFTER_S = 20 * 60
GRACE_S = 15 * 60
ALIVE_TRANSCRIPT_S = 15 * 60
HB_FRESH_S = 12 * 60
FREEZE_HARD_S = 40 * 60
RECOVER_CAP = 3  # Read-only compatibility with old recovery counters.


def _notice(directory, kind, key, message):
    """Write one short local finding per incident, even on frequent monitor ticks."""
    marker = checked(directory / "last-warning.json")
    record = {"kind": kind, "key": key}
    if marker.exists() and json.loads(marker.read_text()) == record:
        return
    with checked(directory/"watch.log").open("a") as log:
        print(time.strftime("%F %T"), message, file=log)
    with checked(directory/"playbook.jsonl").open("a") as out:
        print(json.dumps({"ts": time.time(), "sig": kind, "ctx": message}), file=out)
    save(marker, record)


def _home_transcript_mtime(directory):
    """Only stat the exact session file. Transcript contents are never read."""
    sid = cron(directory).get("home_session_id")
    if not isinstance(sid, str) or not re.fullmatch(r"[a-zA-Z0-9_-]+", sid):
        return 0.0
    files = (Path.home()/".claude/projects").glob(f"*/{sid}.jsonl")
    return max((p.stat().st_mtime for p in files if not p.is_symlink()), default=0.0)


def should_recover_cycle(proj, now):
    """Compatibility diagnostic returning (needs attention, reason, cycle)."""
    directory = project_dir(proj, BASE)
    status, _ = compute(proj, now=now, strict=True)
    cycle = status.get("cycle_ts")
    if status.get("state") == "unknown":
        return False, "no-cycle-info", None
    if status["state"] == "complete":
        return False, "complete", cycle
    if status["overdue_min"] * 60 < GRACE_S:
        return False, "within-grace", cycle
    updated = _home_transcript_mtime(directory)
    age = now - updated
    heartbeat = checked(directory / "run-heartbeat")
    fresh = False
    if heartbeat.exists():
        try:
            stamp, timestamp = heartbeat.read_text().split()
            fresh = int(stamp) == cycle and 0 <= now - float(timestamp) < HB_FRESH_S
        except ValueError:
            pass
    if 0 <= age < ALIVE_TRANSCRIPT_S or (fresh and (not updated or 0 <= age < FREEZE_HARD_S)):
        return False, "alive", cycle
    old = checked(directory / "recover-state.json")
    if old.exists():
        record = json.loads(old.read_text())
        if record.get("cycle_ts") == cycle and int(record.get("attempts", 0)) >= RECOVER_CAP:
            return False, "cap-reached", cycle
    return True, "overdue with no recent activity", cycle


def main(argv):
    if len(argv) != 2:
        return 2
    try:
        directory = project_dir(argv[1], BASE)
        if not directory.is_dir():
            return 0
        if checked(directory/"cron_state.json").exists():
            warn, reason, cycle = should_recover_cycle(argv[1], _now())
            if warn or reason == "cap-reached":
                _notice(directory, "overdue", cycle, f"Cycle {cycle} needs review ({reason}).")
            return 0
        def stamp(name):
            path = checked(directory/name)
            return path.stat().st_mtime if path.exists() else 0
        err, done, hb = map(stamp, ("last-error", "last-done", "heartbeat"))
        if err and err >= done and time.time() - err < 26 * 3600:
            _notice(directory, "failed_run", err, "FAILED/EMPTY RUN. Check the last verified result.")
        elif hb > done and time.time() - hb > STUCK_AFTER_S:
            _notice(directory, "stuck", hb, "STUCK. No recent heartbeat or completion marker.")
        return 0
    except (OSError, ValueError, TypeError, AttributeError):
        print("Cannot read or record monitor status safely.", file=sys.stderr)
        return 2


if __name__ == "__main__":
    os.umask(0o077)
    sys.exit(main(sys.argv))
