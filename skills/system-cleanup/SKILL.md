---
name: system-cleanup
description: "Diagnose Linux disk usage and assess cleanup candidates. Destructive cleanup requires authorization."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Resolve this skill directory to its real path before opening sibling files.

# system-cleanup

Codex wrapper for `skills/general/system-cleanup/SKILL.md`.

Before acting, read the source skill completely. Resolve the path relative to this wrapper first:

- `../general/system-cleanup/SKILL.md`
- `../general/system-cleanup/cleanup.sh` if the user wants the interactive script

Follow the source skill posture: diagnose first, report the space picture with risk labels, do safe user-level cleanup only after explicit approval, and hand sudo or destructive commands to the user unless they clearly authorize running them in the current environment.
