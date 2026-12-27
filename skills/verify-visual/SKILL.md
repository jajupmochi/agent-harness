---
name: verify-visual
description: "Compare a rendered interface with a supplied reference or investigate a visible regression."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# verify-visual

Check the relevant screen in a real render. Use available, authorized capture and inspection
capabilities. If the user supplied a reference, match its viewport and state. For a regression,
reproduce the reported symptom and repeat the same steps after the change.

Inspect the result against the requested behavior. Report the specific difference, evidence and
remaining uncertainty in the requested format. A screenshot alone proves capture. If you cannot
inspect the image, limit conclusions to measured behavior and flag the visual check as pending.

For detailed comparisons or missing browser capabilities, resolve this skill directory to its real
path and consult `../general/verify-visual/SKILL.md` as needed. Keep existing tabs and accounts
unchanged. Never upload private screenshots or install a tool solely to satisfy this workflow.
