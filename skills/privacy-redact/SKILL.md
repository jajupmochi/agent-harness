---
name: privacy-redact
description: "Audit public material for private paths, identifiers, credentials and project references."
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Resolve this skill directory to its real path before opening sibling files.

# privacy-redact

For a suspected secret, use a local scanner with redacted output or the line-number
example in `../general/privacy-redact/SKILL.md`. Do not load raw matching lines into
the conversation. A request to audit alone authorizes no edits or publishing.

1. Inspect only the files requested or the files being promoted publicly.
2. In a separately approved copy, redact secrets, usernames, absolute local paths, private hostnames, and
   project codenames with stable placeholders.
3. Preserve technical meaning and line structure where practical.
4. Never print suspected secrets back to the user.
5. Re-run a narrow search after edits to verify no obvious private tokens
   remain.
