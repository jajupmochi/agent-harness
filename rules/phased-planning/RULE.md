---
name: phased-planning
description: "Plan dependent and high-risk work. Scale checkpoints to the decision."
scope: universal
rationale: "Plan dependent and high-risk work. Scale checkpoints to the decision."
---

# Phased planning

> Plan dependent and high-risk work. Scale checkpoints to the decision.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

## Master TOC

- [Guidance](#guidance)
- [Decision examples](#decision-examples)

## Guidance

For complex, uncertain or high-risk work, identify constraints, compare viable approaches on the same criteria, plan dependencies, execute and verify. Use the host's plan and progress tools. Keep a short, sanitized handoff only if work spans sessions or needs durable coordination. Report concrete changes and unresolved risks. In strict mode, agree on phases and wait at each requested checkpoint.

## Decision examples

A question about a command needs an explanation. A local behavioral fix needs a reproduction and a focused regression check. A migration needs a rollback boundary, independent review and tests against a representative copy. File and tool counts alone do not determine risk.

## Resumption

Recover the user’s objective, protected files, decisions and next test. Recheck volatile facts. Do not repeat a completed phase or treat a stale log as authorization.
