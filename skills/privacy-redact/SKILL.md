---
name: privacy-redact
description: "Audit public material for private paths, identifiers, credentials and project references."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Resolve this skill directory to its real path before opening sibling files.

# privacy-redact

Read `../general/privacy-redact/SKILL.md`, then apply it in Codex:

1. Inspect only the files requested or the files being promoted publicly.
2. Redact secrets, usernames, absolute local paths, private hostnames, and
   project codenames with stable placeholders.
3. Preserve technical meaning and line structure where practical.
4. Never print suspected secrets back to the user.
5. Re-run a narrow search after edits to verify no obvious private tokens
   remain.
