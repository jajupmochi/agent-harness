---
name: system-cleanup
description: "Diagnose Linux disk usage and assess cleanup candidates. Destructive cleanup requires authorization."
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Resolve this skill directory to its real path before opening sibling files.

# system-cleanup

Codex wrapper for `skills/general/system-cleanup/SKILL.md`.

Use a read-only space summary for a simple question. If diagnosis stalls, inspect the largest directory on the affected filesystem only. Resolve relevant references relative to this wrapper.

- `../general/system-cleanup/SKILL.md`
- `../general/system-cleanup/cleanup.sh` if the user wants the interactive script

Report measured space and risks. Verify exact targets, ownership and authorization before any deletion or privileged command. Measure reclaimed space afterward. A mount error needs separate diagnosis. A cleanup request never authorizes disk repair.
