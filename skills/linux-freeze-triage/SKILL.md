---
name: linux-freeze-triage
description: "Diagnose Linux freezes and black screens using read-only evidence before suggesting a fix."
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# Linux freeze triage

If existing evidence does not explain the incident, align the boot time, journal coverage and resource signals. Missing logs leave the cause uncertain. Consult [the shared diagnostic guide](../general/linux-freeze-triage/SKILL.md) relative to this skill's real directory. Resolve scripts relative to that guide. Start with read-only diagnosis. Require separate authorization before persistent monitoring, driver changes, remote access, session interruption or restart.
