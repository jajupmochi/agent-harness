#!/usr/bin/env python3
# agent-update-watcher · version: 0.1.0
"""Watch the agent ecosystem (CLIs / plugins / skills) for updates, with a frequency guard (overhaul task 6).

Balances availability/recency against token+network cost: it only checks when the configured minimum interval
has elapsed, and it compares against a stored `current_version` so it reports ONLY what actually changed —
the agent then decides whether to adopt (LLM-as-component; the checking is deterministic code).

    check_updates.py --config sources.json [--state state.json] [--min-interval-days 7]
                     [--snapshot latest.json] [--force] [--now-days N]

`sources.json`: {"sources": [{"name": "...", "kind": "cli|plugin|skill", "current_version": "1.2.3", "url": "..."}]}
`--snapshot`  : {"<name>": "<latest_version>", ...} — supply latest versions WITHOUT network (used by tests and
                for a two-step "fetch then check" flow). Without it, no network fetch is attempted here (the
                real release-feed fetch is a thin wrapper left to the caller); missing latest => "unknown".
`--now-days`  : integer "today" (days since epoch) for deterministic tests; default = real today.
Exit 0 always (reporting tool). Prints one line per source with an update; a summary to stderr.
"""
import argparse
import datetime
import json
import os
import sys
import re


def _today_days(args):
    if args.now_days is not None:
        return args.now_days
    return (datetime.date.today() - datetime.date(1970, 1, 1)).days


def _load(path, default):
    if path and os.path.isfile(path):
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    return default


# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
def _version(v):
    if not isinstance(v, str) or not re.fullmatch(r"v?[0-9]{1,10}(?:[.][0-9]{1,10}){1,3}", v):
        return None
    parts = tuple(map(int, v.lstrip("v").split(".")))
    return parts + (0,) * (4 - len(parts))


def main(argv=None):
    ap = argparse.ArgumentParser(prog="check_updates.py")
    ap.add_argument("--config", required=True)
    ap.add_argument("--state", default=None)
    ap.add_argument("--snapshot", default=None)
    ap.add_argument("--min-interval-days", type=int, default=7)
    ap.add_argument("--now-days", type=int, default=None)
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args(argv)

    today = _today_days(args)
    state = _load(args.state, {})
    last = state.get("last_check_days")

    # Frequency guard: skip (cheap) unless forced or the interval has elapsed.
    if not args.force and last is not None and 0 <= (today - last) < args.min_interval_days:
        print(f"[agent-update-watcher] skipped: checked {today - last}d ago (< {args.min_interval_days}d). Use --force to override.", file=sys.stderr)
        return 0

    cfg = _load(args.config, {"sources": []})
    latest_map = _load(args.snapshot, {})
    unknown = updates = 0
    sources = cfg.get("sources", [])
    for s in sources:
        name = s.get("name")
        cur = s.get("current_version")
        latest = latest_map.get(name) if isinstance(latest_map, dict) else None
        if any(not isinstance(v, str) or not v.strip() or
               v.strip().lower() in ("unknown", "none", "null", "latest", "n/a")
               or not v.isprintable() for v in (name, cur, latest)):
            unknown += 1
            continue
        a, b = _version(cur), _version(latest)
        if cur == latest or (a is not None and a == b):
            continue
        if a is None or b is None:
            label = "CHANGED"
        elif b > a:
            label = "UPDATE"
            updates += 1
        else:
            label = "DOWNGRADE"
        print(f"{label}\t{s.get('kind', '')}\t{name}\t{cur} -> {latest}\t{s.get('url', '')}")
    print(f"[agent-update-watcher] {updates} update(s) of {len(sources)} source(s), "
          f"{unknown} unknown.", file=sys.stderr)

    if args.state and sources and not unknown:
        state["last_check_days"] = today
        with open(args.state, "w", encoding="utf-8") as f:
            json.dump(state, f)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
