---
name: new-rule
description: Add or revise a workflow rule in agent-harness on explicit request.
disable-model-invocation: true
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Add a rule

Check [the rule index](../../../rules/README.md) for overlap. Describe the failure, a task where the rule helps and an ordinary task it should leave alone. Follow [the rule checklist](../../../docs/CONTRIBUTING.md#adding-a-rule). Keep the full rationale in `RULE.md` and the reusable instruction in `snippet.md`.

Register the module under `inventory.rules` and update both inventories. Adding the snippet to `opencode.instructions` changes the shared defaults for three hosts and needs its own decision. Test both profiles in disposable directories. Do not edit a user’s live instructions during authoring.
