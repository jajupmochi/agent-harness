---
name: publish
description: Prepare an agent-harness release on explicit request. Publishing requires separate authorization.
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# Prepare a repository release

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
Follow [the release checklist](../../../PUBLISHING.md). Compare the candidate with the last known working version. Include `npm run check:docs` and proposed rollback steps. A package preview or local marketplace entry cannot establish a successful publication.

Default to local checks only. Invoking this skill does not authorize any release action.

1. Identify the requested channel, version and revision. Compare the relevant versions in `package.json`, `adapters/manifest.source.json` and the marketplace entry. Preserve independent channel versions. Inspect staged, unstaged and untracked changes for private content and unintended files.
2. Run `npm run check:manifests`, `npm run test:projection` and the relevant host checks. For npm, inspect `npm pack --dry-run --ignore-scripts --json` in a disposable checkout. A local preview cannot establish registry availability.
3. Report the candidate, checks, unresolved risks and proposed destination. Stop before version edits, commits, tags, pushes, uploads, publication or deployment unless the user explicitly authorized that action for this target. Preserve review gates and never request credentials in chat.
