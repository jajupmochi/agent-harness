---
name: autopilot
description: "Configure a recurring project run or inspect an existing schedule. A one-time autorun needs no timer."
disable-model-invocation: true
version: 0.2.0
license: MIT
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# Autopilot

Resolve this directory before opening sibling files. Use the current host,
permissions and model. A one-time task runs here until its stated objective
or limit is reached. Use `PROMPT.md` as guidance. No timer, separate client,
minimum duration or automatic follow-up is needed.

## Explicit scheduling

1. Inspect any existing schedule. Confirm only missing decisions about the
   project, exact work, time zone, cadence, end condition, permitted tools,
   costs and delivery. An existing timer grants no extra permissions.
2. Use the host's scheduling feature when available. Make one authorized
   change, verify its next run and explain how to pause or cancel it. Do
   not duplicate timers across hosts. If scheduling is unavailable, say so.
3. For a Claude daily schedule using the optional helpers, keep the approved
   daily cron expression (minute and hour lists, then three wildcards), the
   host job identifier and any pause date in the project's private
   `~/.claude/autopilot/<project>/cron_state.json`. Match the machine's time
   zone. Use an identifier starting with a letter or digit and containing
   only ASCII letters, digits, underscores, dots or hyphens. Keep the actual
   task scope and budget with the authorized host job.
4. Before scheduled work, check the live job, approval expiry and remaining
   budget. Run `python3 scripts/cycle_status.py <project>` for the local
   daily helper. Skip completed or paused cycles (0). Proceed only for a
   valid incomplete cycle (1). Investigate unknown state (2) without running.
   Mark `last-done` with the Unix completion time only after verification.
   On failure, record the time in `last-error` and report what remains.
   Never retry, extend, reinstall or switch models on the authority of a hook.

## Inspect, pause and resume

Check the actual host schedule for its status. In the optional daily helper,
`bash scripts/skip.sh <project> status` reads the local pause. Use `today`,
`until YYYY-MM-DD` (exclusive) or `resume` only as requested. These commands
set a local guard. Pause or cancel the actual host job when requested to
prevent scheduled invocations and their cost. Session and restart checks
only report status. The optional elapsed-time tracker defaults to zero
and never starts work.

## Separate opt-ins

- `bash scripts/install.sh <project>` previews two local systemd user timers.
  After approval for both, append `--enable-monitor` to install a status
  check and a local summary. These run no model. The optional
  `config.yaml` settings are `watch_min` (default 10) and quoted
  `run_time` (default "03:00" local). The project config must exist.
  Check both timers after installation. Existing conflicting files stop
  installation. Review older timers separately.
- Only if the user explicitly chooses a separate Claude invocation and
  approves its cost, run `bash scripts/run.sh <project> --approve-claude-once`
  once in the foreground. First verify the client, trusted project, active
  settings and `~/.claude/autopilot/<project>/config.yaml`. Required fields
  are an absolute `repo` and a short approved `role_scope`. The file accepts
  JSON or safe YAML with PyYAML installed. No schedule is required. A
  current pause still applies. Optional `timeout_seconds` defaults to 900.
  Pass `model`, `effort`, `max_turns` or `max_budget_usd` only when explicitly
  chosen and supported. The client's cost estimate can differ from billing.
  The launcher records only the process outcome and elapsed time in
  `last-once.json`. Verify the deliverable separately.
