---
name: long-running-tasks
description: "Coordinate a long job with a specific completion condition, resumable state or a monitoring need."
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# /long-running-tasks

Start from the job's completion condition, cost and cancellation path. If the host can
run and check it directly, use that. A lack of progress calls for a bounded status check,
not a duplicate launch. No elapsed time grants permission to delegate or schedule.

## Decision tree

```
Is an existing run active?
├─ Yes → reuse its handle and verify progress against the expected output
└─ No → choose a supported mechanism
   ├─ Within the host timeout → run synchronously, check status
   ├─ Likely to exceed it → start a monitored job if available
   ├─ Independent reasoning needed → delegate only where authorized
   └─ Restart risk → keep a safe checkpoint and verify it on resumption
```

If support is needed, identify the process, inspect its last progress marker, check its
exit code, then validate the artifact. Distinguish a timeout, a job failure and a lost
connection. Respect cancellation. Stop only owned work and preserve user processes.
Use the following examples only for matching available interfaces.

## Tool reference

### `Bash` with `run_in_background: true`

For a shell command that could outlive the foreground call, adapt this timeout to the task.

```python
Bash(command="<long-running-cmd>", run_in_background=True, timeout=600000)
```

Returns control immediately. Use `Monitor` (or `BashOutput`) to check status.

### `Monitor` tool

Watch for an event if the host supports it. Check timeouts and metering for this host.

```python
Monitor(...)
```

Wakes the agent only when an event of interest occurs. Use for "wait for build to finish" / "watch a log file for an error pattern".

### Background subagent (`Task` with `run_in_background: true`)

For an authorized, independent reasoning task with a clear handoff. Inherit model and effort.

```python
Task(
  description="<one-line>",
  subagent_type="general-purpose",
  prompt="<self-contained prompt — the agent has no context from this conversation>",
  run_in_background=True,
)
```

Verify how this host reports completion and whether jobs survive a turn. Do not assume persistence.

### Explicit timeout in subagent prompts

When a ten-minute deadline is appropriate, an example for an owned test job is

> If this hasn't completed in 10 minutes, interrupt and report the current status.

Use real timeout and cancellation controls where available. A prompt alone cannot enforce a deadline.

## Anti-patterns

- Avoid tight status loops and unfiltered logs. Prefer event notifications or bounded polling.
- A ten-minute foreground call can block independent work. Use a background job only when helpful.
- Four independent five-minute commands may run concurrently within the resource budget.
  Shared state, conflicting writes or missing delegation permission call for another plan.
- Reuse a valid completion event before polling `BashOutput` again.

## When the task is fundamentally too long

If the current host cannot keep one session alive for the whole job, consider these options.

- **Split it** — break into checkpointable sub-tasks that can survive a session restart
- **Recurring work** — use a verified scheduler such as `CronCreate` only on an explicit recurring request with scope, budget and stop conditions
- **Handoff** — first exhaust authorized options. If blocked, preserve the last verified state and identify the missing access or next check.

## Companion

Pair with `output-brevity` rule (no polling-loop output) and `tool-proactivity` rule (announce before firing a long-running task so the user can interrupt).
