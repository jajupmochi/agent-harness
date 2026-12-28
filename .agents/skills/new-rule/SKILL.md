---
name: new-rule
description: Add a workflow rule to agent-harness itself on explicit request.
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# Add a repository rule

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
Use [the default profile guide](../../../docs/CONSUMPTION.md) to distinguish registering a rule from delivering it. Test both profiles in disposable homes and run `npm run check:docs` after updating the indexes. Do not update a real user's instructions as part of rule authoring.

1. Check `rules/README.md` for overlap. Define the triggering failure, a counterexample and a case that should stay unaffected.
2. Add `RULE.md` and `snippet.md` under `rules/<name>/`. Follow [the repository conventions](../../../docs/CONTRIBUTING.md). Register the directory in `inventory.rules` in `adapters/manifest.source.json` and update the rule index and both inventories.
3. Registration alone leaves a rule on demand. Add its snippet to `opencode.instructions` only for an explicitly intended shared default. That list also feeds Codex and Claude managed blocks. Preserve strict mode and user overrides.
4. Rebuild from source. Run `npm run test:rule-activation` and `npm run test:instructions` in isolated homes. Check both the triggering and unaffected cases.
