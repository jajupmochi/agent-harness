---
name: ui-iteration-loop
description: "Use a rendered comparison and stop when the requested changes are verified."
scope: ui-project
rationale: "Use a rendered comparison and stop when the requested changes are verified."
---

# Visual verification

> Use a rendered comparison and stop when the requested changes are verified.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

## Master TOC

- [Guidance](#guidance)
- [Verification](#verification)

## Guidance

For visual work, inspect the supplied reference and the actual render on relevant devices. Compare layout, typography, color and interaction. Fix observed defects and recheck. Stop when acceptance criteria hold or evidence is unavailable. Follow an explicit iteration budget when the user requests one.

## Verification

Use a clean profile for isolated tests. Preserve user tabs, accounts and state. Check interactions, accessibility and clipping. A source edit alone does not establish visual fidelity. Report the unavailable device or test explicitly when relevant.
