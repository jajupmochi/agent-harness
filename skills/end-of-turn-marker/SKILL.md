---
name: end-of-turn-marker
disable-model-invocation: true
description: Use only for a specifically requested completion token or a workflow consuming a status marker. Omit on exact-format outputs.
---

# End of turn marker

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Use a status token only when the user or an active integration requests one. Exact output takes priority. A final answer should say what is available, what remains and any decision needed.

## Explicit mode

End with one standalone token when required. Use `[END:FINAL]` for completed work, `[END:WAIT]` only for real monitored background work and `[END:NEEDS_USER]` only when progress depends on the user. State the pending event or decision concisely. Never claim an automatic wakeup unless one exists.
