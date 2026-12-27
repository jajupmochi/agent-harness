---
name: general
description: Audit the source agent-harness general skill catalog. Use only when maintaining or adapting this repository's original reusable skill set.
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# agent-harness general skill catalog

This directory is the source catalog used by Claude Code and by the Codex
wrappers in sibling top-level skill directories.

When maintaining the catalog:

1. Read `../README.md` and `../../INVENTORY.md` before changing entries.
2. Keep each source skill under `./<skill-name>/SKILL.md`.
3. Keep the top-level Codex wrapper with the same skill name in sync when a
   source skill changes.
4. Do not move these source folders unless the Claude manifest and setup skill
   are updated in the same change.

Source skills:

- `./verify-template/SKILL.md`
- `./preview-template/SKILL.md`
- `./long-running-tasks/SKILL.md`
- `./verify-visual/SKILL.md`
- `./privacy-redact/SKILL.md`
- `./code-verifier/SKILL.md`
- `./research-critic/SKILL.md`
- `./system-cleanup/SKILL.md`
- `./autoresearch-toolfinder/SKILL.md`
- `./autopilot/SKILL.md`
- `./linux-freeze-triage/SKILL.md`
