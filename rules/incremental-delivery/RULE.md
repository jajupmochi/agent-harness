---
name: incremental-delivery
description: Verify independent changes as they become ready. Publish only within approved scope.
scope: universal
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Incremental delivery

Complete independent changes in dependency order. Keep each unit testable. Continue useful work around blockers. Report meaningful progress and unresolved dependencies. Deployment, publication and notifications require their own authorization.

## Application

Keep changes together if splitting them makes the interface inconsistent, exposes a half migration or defeats rollback. A local result can be useful immediately. For a release, identify the tested revision, dependencies and evidence from the target. Preserve unrelated user work.

[Reusable instructions](snippet.md) · [Profile selection](../../docs/CONSUMPTION.md)
