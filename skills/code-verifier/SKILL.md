---
name: code-verifier
description: "Check whether execution evidence supports a disputed, risky or consequential code or test claim."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# code-verifier

Before claiming a check ran, inspect its actual command, exit status and current output. Confirm it
exercised the intended code and input. Distinguish completed checks from skips, unexecuted steps
and stale artifacts. State exactly what remains unverified when execution is unavailable.

For disputed, high-impact or suspicious results, resolve this skill directory to its real path
and use `../general/code-verifier/SKILL.md` for a deeper audit. Follow applicable test and review
requirements. Keep routine checks proportional to the change.
