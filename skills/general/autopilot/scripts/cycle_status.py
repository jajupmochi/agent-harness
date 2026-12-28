#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Daily cycle check. Exit 0 complete/paused, 1 incomplete, 2 unknown (stop)."""
import datetime
import json
import os
from pathlib import Path
import re
import sys
import time

from control import checked, cron, pause_date, positive, project_dir


def _now():
    value = os.environ.get("CYCLE_NOW")
    return float(value) if value else time.time()


def parse_fire_times(schedule):
    """Accept only daily schedules with one or more explicit minutes and hours."""
    parts = schedule.split() if isinstance(schedule, str) else []
    if len(parts) != 5 or parts[2:] != ["*", "*", "*"]:
        raise ValueError("unsupported schedule")
    def values(field, limit):
        items = field.split(",")
        if len(items) > limit or not all(re.fullmatch(r"[0-9]{1,2}", value) for value in items):
            raise ValueError("invalid clock field")
        numbers = set(map(int, items))
        if max(numbers) >= limit:
            raise ValueError("clock field out of range")
        return sorted(numbers)
    minutes, hours = values(parts[0], 60), values(parts[1], 24)
    return [(h, m) for h in hours for m in minutes]


def most_recent_fire(fires, now):
    """Use yesterday's fire for a run that crosses midnight."""
    dt = datetime.datetime.fromtimestamp(now)
    candidates = []
    for offset in (0, 1):
        day = dt.date() - datetime.timedelta(days=offset)
        for h, m in fires:
            local = datetime.datetime(day.year, day.month, day.day, h, m)
            stamp = local.timestamp()
            if stamp <= now and datetime.datetime.fromtimestamp(stamp) == local:
                candidates.append(stamp)
    return max(candidates) if candidates else None


def compute(proj, now=None, *, strict=False):
    """Legacy direct callers may inspect the old empty-schedule fallback.

    All execution checks, including the CLI, monitor and heartbeat, use strict mode.
    """
    try:
        if now is None:
            now = _now()
        directory = project_dir(proj, Path.home()/".claude/autopilot")
        data = cron(directory)
        schedule = data.get("schedule")
        if not strict and schedule == "":
            schedule = "0 22 * * *"
        cycle = most_recent_fire(parse_fire_times(schedule), now)
        if cycle is None:
            raise ValueError("missing fire")
        last = checked(directory/"last-done")
        done = int(float(last.read_text().strip())) if last.exists() else 0
        if done < 0 or done > now:
            raise ValueError("invalid completion marker")
        until = pause_date(data)
        paused = until and datetime.datetime.fromtimestamp(cycle).date() < until
        complete = done >= cycle or bool(paused)
        result = {"state":"complete" if complete else "incomplete", "cycle_ts":int(cycle),
                  "last_done":done, "overdue_min":int((now - cycle) / 60), "schedule":schedule}
        if paused:
            result.update(skipped=True, paused_until=until.isoformat())
        return result, 0 if complete else 1
    except (ValueError, TypeError, OSError, OverflowError):
        return {"state":"unknown", "reason":"invalid-or-missing-state"}, 2


def heartbeat(proj):
    """Optional bounded foreground heartbeat. Stop on a pause, new cycle or error."""
    interval = positive(int(os.environ.get("AUTOPILOT_HB_INTERVAL", "300")), 3600)
    count = positive(int(os.environ.get("AUTOPILOT_HB_MAX_TICKS", "18")), 180)
    marker = checked(project_dir(proj)/"run-heartbeat")
    cycle = None
    written = None
    try:
        for _ in range(count):
            result, code = compute(proj, strict=True)
            if code != 1:
                return code
            if cycle is not None and cycle != result["cycle_ts"]:
                return 0
            cycle = result["cycle_ts"]
            written = f"{cycle} {int(time.time())}\n"
            checked(marker).write_text(written)
            time.sleep(interval)
        return 0
    finally:
        if written and checked(marker).exists() and marker.read_text() == written:
            marker.unlink()


def main(argv):
    if len(argv) == 3 and argv[2] == "--heartbeat":
        try:
            return heartbeat(argv[1])
        except (OSError, ValueError):
            return 2
    if len(argv) != 2:
        print('{"state":"unknown","error":"usage: cycle_status.py <proj>"}')
        return 2
    result, code = compute(argv[1], strict=True)
    print(json.dumps(result))
    return code


if __name__ == "__main__":
    os.umask(0o077)
    sys.exit(main(sys.argv))
