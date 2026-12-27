---
name: end-of-turn-marker
description: "Reserve completion tokens for workflows that explicitly consume them."
scope: personal
rationale: "Reserve completion tokens for workflows that explicitly consume them."
---

# Optional completion markers

> Reserve completion tokens for workflows that explicitly consume them.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

## Master TOC

- [Guidance](#guidance)
- [Explicit mode](#explicit-mode)

## Guidance

Use a status token only when the user or an active integration requests one. Exact output takes priority. A final answer should say what is available, what remains and any decision needed.

## Explicit mode

End with one standalone token when required. Use `[END:FINAL]` for completed work, `[END:WAIT]` only for real monitored background work and `[END:NEEDS_USER]` only when progress depends on the user. State the pending event or decision concisely. Never claim an automatic wakeup unless one exists.
