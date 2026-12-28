---
name: deploy-process
description: Plan an authorized release, its checks and its rollback.
scope: optional
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Deployment

Use the project's release process. Confirm the target and scope against the authorization. Test the candidate, preserve affected data, configuration and revisions and verify recovery before mutation. Check service health and the delivered revision. Stop or roll back within the agreed scope on failure.

## Application

For a normal release use the established pipeline and review its results. For an explicit emergency record which checks still apply, the approval for any exception, the reconciliation plan and when the exception ends. An unavailable pipeline grants no direct server access. A source push, migration, service restart and production rollout are distinct operations. Avoid history rewrites and never include secrets in a release bundle. Match verification to the affected surface. A command line service needs a functional probe. A visible UI change also benefits from a rendered check.

[Reusable instructions](snippet.md) · [Profile selection](../../docs/CONSUMPTION.md)
