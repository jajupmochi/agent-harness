---
name: new-skill
description: Create or adapt a skill for agent-harness itself on explicit request.
disable-model-invocation: true
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Add a skill

Check [the skill index](../../../skills/README.md) for a matching capability. Start with one request the skill should address and a similar request it should skip. Follow [the skill checklist](../../../docs/CONTRIBUTING.md#adding-a-skill). Check metadata, companion files and link resolution from a different project.

For repository maintenance, keep `disable-model-invocation: true` and leave the skill outside distributed lists. For shared work, register the actual source, inspect each host’s entry and update both inventories. Test installation only in disposable directories. Never assume a plugin exposes a skill just because a directory exists.
