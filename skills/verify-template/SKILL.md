---
name: verify-template
description: "Find project checks and reproduce CI locally for release readiness or a broad regression review."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Resolve this skill directory to its real path before opening sibling files.

# verify-template

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Choose checks from project guidance, package scripts, Makefiles or CI. A clean checkout can
still need a release check, reproduction or baseline. For a focused edit start with the
affected behavior. Match a requested full suite, including required integration checks.

Inspect commands for installs, writes, secrets and external effects. Keep verification
separate from repair. Follow host permissions. Preserve existing edits. If a check fails,
identify its prerequisites and continue safe independent checks. Inspect actual results,
including skipped tests and exit codes. Report what ran and what remains unverified.

For missing guidance, consult `../general/verify-template/SKILL.md` as needed. Typical Python
checks include `ruff check`, `ruff format --check`, `mypy` and `pytest` in the existing
environment. Node projects often expose `lint`, `typecheck`, `test` and `build` scripts. Use
the commands the project supports.
