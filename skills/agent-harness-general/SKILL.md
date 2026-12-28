---
name: agent-harness-general
description: Inspect the shared skill catalog when maintaining agent-harness or adapting its source skills to another host.
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# General skill catalog

Use only for catalog maintenance or deliberate porting. A general task can proceed directly.
To trace a missing capability, compare the manifest entry, resolved source and host discovery
of that one skill. Check the actual enabled name before proposing a new wrapper.
Resolve this skill directory to its real path and read `../general/SKILL.md`
for the source catalog. Open only the entries relevant to the requested change.
