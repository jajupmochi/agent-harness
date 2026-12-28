---
name: agent-update-watcher
description: "Check installed agents or skills against trusted version snapshots when an update review is requested."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# agent-update-watcher

Agent plugins, skills and CLIs change frequently. Checking them every turn wastes tokens and
network. This balances **availability / recency** against **cost** with a deterministic checker + a frequency
guard, and surfaces only real changes.

## Use

1. Copy `scripts/sources.example.json` to a local `sources.json`. List what to watch (`name`, `kind`,
   `current_version`, `url`) and set real current versions.
2. Provide latest versions as a `--snapshot {name: latest}` JSON (the thin fetch that turns each `url` into a
   latest version is caller-supplied — kept out of the deterministic checker so it stays testable/offline):
   ```
   python3 scripts/check_updates.py --config sources.json --state state.json --snapshot latest.json --min-interval-days 7
   ```
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

3. Count only comparable versions. Treat missing data as unknown. Check release notes for a reported change or downgrade. A new version can justify a targeted retest, never a new model ranking or an automatic install. Only a complete comparison starts a cooldown.
4. It prints one `UPDATE\t<kind>\t<name>\t<cur> -> <latest>\t<url>` line per higher numeric version. `DOWNGRADE` and `CHANGED` distinguish lower and opaque versions. After full coverage it records the
   check time in `state.json`, and **skips cheaply** if re-run within the interval (override with `--force`).

## Why deterministic + interval-guarded

Checking and diffing versions is pure code (no LLM). The interval guard is the token/network balance: a
weekly (default) check is enough for an ecosystem that moves in days, not seconds. The model only *decides
whether to adopt* an update — it never does the polling.

## Relation to autoresearch-toolfinder

`autoresearch-toolfinder` tracks ML-RESEARCH tools (awesome-lists). This watches the AGENT ecosystem itself
(the CLIs/plugins/skills you build on). Different domains, same "track + diff + report, don't reload" idea.

Status: v0.1 (config + interval-guarded diff, `--snapshot`-driven, tested `test_check_updates.py` 6/6). The
real release-feed fetch (url -> latest version) + a scheduled runner are the thin wrappers left to add.
