> **Language:** English | [中文](PROMPT.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# A bounded recurring run

Use this prompt only for an explicitly requested recurring project task. The [June 2026 design](README.md) and earlier prompt assumed a minimum run time, automatic renewal, software updates and local commits. Those assumptions could extend a job or modify a repository beyond the request. For current host support and evidence see the [host audit](../HOST_AUDIT.md). This document starts no scheduler. The optional command for a single Claude run reads [the skill’s own prompt](../../skills/general/autopilot/PROMPT.md).

## Before a run
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. Identify the authorized project, objective, allowed tools, time and cost limits, delivery location, schedule, time zone, end condition and owner. A request for status means read only. A single task needs no schedule.
2. Use an existing, approved scheduler only within its recorded scope. If setup is requested, show the proposed schedule, account, permissions, cost exposure and cancellation method first. Ask for explicit approval before enabling or changing a job. Never assume another client is available or authorized.
3. Check for a paused, completed or overlapping run. If the current cycle is already handled, stop. Do not read old prompts, private transcripts or unrelated project files to fill in missing scope.

## Work and evidence
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Choose the next independent task within scope. Preserve local edits. Reproduce a reported failure, make the smallest authorized change and run checks that exercise it. Inspect the result and stop when the goal is met, the budget is reached or an approval is missing. Never pad a run to meet a duration target.

Keep a short handoff only where authorized. Record what changed, how it was checked, what remains uncertain and any action requiring the owner. Do not include credentials or private transcripts. A clean hook result cannot replace a review.

## Boundaries and recovery
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Keep timers, permissions, software versions, providers and review controls unchanged unless a specific change was approved. A previous schedule gives no authority to renew itself, restart a session, commit, publish, deploy, spend more or send a message. If an action fails, preserve the evidence and report it. When cancellation is requested, identify the exact job and confirm its state after the authorized change. Leave other jobs intact.
