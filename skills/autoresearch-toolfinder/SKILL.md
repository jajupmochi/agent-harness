---
name: autoresearch-toolfinder
description: "Search the local index when choosing a research automation tool or evaluation framework."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Resolve this skill directory to its real path before opening sibling files.

# autoresearch-toolfinder

Codex wrapper for `skills/general/autoresearch-toolfinder/SKILL.md`.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

For research catalogs only, use the relevant source section if needed. For local applications, check the actual executable or project dependencies. Resolve paths relative to this wrapper first:

- `../general/autoresearch-toolfinder/SKILL.md`
- `../general/autoresearch-toolfinder/scripts/query.py`
- `../general/autoresearch-toolfinder/scripts/check_updates.py` for an authorized network check only. The query uses the user cache first, then a legacy index if available. A state file alone proves nothing.

Run `python3 scripts/query.py "<task keywords>"` from the source directory. Return relevant results with short reasons. Exit 2 means availability is unknown. Check project tools or primary sources before recommending a rebuild.
