---
name: long-running-tasks
description: "Coordinate a long job with a specific completion condition, resumable state or a monitoring need."
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Resolve this skill directory to its real path before opening sibling files.

# long-running-tasks

Use the host's existing job or terminal if it has a reliable completion signal.
If monitoring, cancellation or resumption is unclear, consult
`../general/long-running-tasks/SKILL.md` and these conditional mappings.

- Claude background Bash -> Codex background `exec_command` session.
- Claude Monitor -> periodic `write_stdin` polling or explicit status command.
- Claude subagent -> Codex subagent only if authorized, available and useful. Otherwise use
  a focused plan and background terminal.
- Claude "ask before long run" -> Codex approval when the run needs network,
  writes outside the workspace, high cost, or destructive side effects.

Workflow:

1. Estimate duration and side effects.
2. Reuse a pending session before launching anything. If needed, start an authorized
   background job and retain its handle for the life of the session.
3. Wait for events or poll at a reasonable interval. Check exit status and the expected artifact.
4. Respect cancellation and existing sessions. Clean up only temporary resources you own.
5. If resumption is needed, record only an approved, sanitized checkpoint and next check.
   A long job alone never grants permission to schedule, delegate or keep retrying.
