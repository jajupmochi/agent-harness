---
name: new-skill
description: Add or adapt a skill in the agent-harness repository on explicit request.
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# Add a repository skill

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
Use [the distribution checklist](../../../docs/CONTRIBUTING.md#adding-a-skill) for this repository. Keep maintenance entries explicit in both host trees. Verify paths from another working directory. Use disposable configuration for all tests and run `npm run check:docs` after updating indexes.

1. Check the existing skill names, intended host and trigger. Write a matching example and a near miss. Use a short `SKILL.md` with a matching directory name, YAML name and description. Keep long references beside the skill.
2. For a distributed skill, register its source in `adapters/manifest.source.json` under `inventory.skills`. A nested general source needs a top-level Claude entry. Use `codex.skillWrappers` when Codex needs the wrapper. Check relative references after resolving links.
3. For explicit Codex use, set `policy.allow_implicit_invocation` to the boolean `false` in `agents/openai.yaml` beside the entry. Check each host separately. Keep repository maintenance skills under `.agents/skills/` outside the distributed inventory.
4. Update applicable indexes, rebuild and run `python3 scripts/test_skill_metadata.py` and `npm run test:codex-install`. Use `npm run probe:skills` for local discovery and prompt checks when the CLI and loopback are available. Discovery alone does not establish selection.
