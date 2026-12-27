---
name: no-reread-files
description: "Avoid redundant reads while verifying the actual state when needed."
scope: personal
rationale: "Avoid redundant reads while verifying the actual state when needed."
---

# Reuse context

> Avoid redundant reads while verifying the actual state when needed.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

## Master TOC

- [Guidance](#guidance)
- [Example](#example)

## Guidance

Reuse reliable context. Re-read narrowly when a user requests it, files changed, context was lost or correctness depends on current state. Avoid repeated scans and unrelated private files.

## Example

Confirm an edit against the latest source before applying an isolated patch. Reuse a recorded stable digest when checking an unchanged release.
