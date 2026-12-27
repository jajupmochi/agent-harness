---
name: init-codex-config
description: "Set up project guidance, skills or hooks specifically for Codex. Preserve other hosts and user edits."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# Set up a Codex project

Inspect project instructions, package manifests, untracked files, Git changes and the effective Codex home first. Infer conventions where possible, respect the requested language, scope, model and effort. Ask only about unresolved decisions that affect the requested changes. Leave other hosts untouched.

- Keep project facts, verification commands and exceptions in the nearest `AGENTS.md`. Merge with existing guidance, preserve user edits and respect higher priority overrides. Avoid copying a global manual into every project.
- For a repository skill, use `.agents/skills/<name>`. Verify the resolved source, scripts, references and any `agents/openai.yaml` policy. A detached wrapper may need sibling directories. Keep a valid link to the complete trusted checkout for local use or ship a self-contained entry. Never enable two distributions of the same skill.
- For an authorized user setup, locate the checkout containing `scripts/install-codex-local.js`. From that root run `node scripts/install-codex-local.js --dry-run`. Inspect conflicts, review the proposed hook commands and install only within the authorized scope. Keep conflicting files intact. Never grant trust to unreviewed commands.
- For project-only hooks, use `.codex/hooks.json` with stable executable paths. Do not duplicate a user or plugin registration. Keep credentials and MCP connections out of project instructions.
- Use the matching project template only when requested. Translate its relevant conventions into Codex surfaces and preview the diff before writing to an existing tree. Never copy a permission list or replace a complete working directory.

Validate JSON and TOML, inspect changed and new files, resolve linked targets, and verify discovery and invocation separately. Repeat the preview to confirm idempotence. Report retained conflicts, missing trust or reload requirements without claiming the current session has already picked up the changes.
