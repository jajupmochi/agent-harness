---
name: autoresearch-toolfinder
description: "Search the local index when choosing a research automation tool or evaluation framework."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Resolve this skill directory to its real path before opening sibling files.

# autoresearch-toolfinder

Codex wrapper for `skills/general/autoresearch-toolfinder/SKILL.md`.

Before acting, read the source skill completely. Resolve paths relative to this wrapper first:

- `../general/autoresearch-toolfinder/SKILL.md`
- `../general/autoresearch-toolfinder/scripts/query.py`
- `../general/autoresearch-toolfinder/data/state.json` only for freshness metadata; never load the full index into context

Follow the source skill token-efficiency rule: run `python3 scripts/query.py "<task keywords>"` from the source skill directory and return only the few relevant results with a short reason for each recommendation.
