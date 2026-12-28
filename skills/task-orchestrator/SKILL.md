---
name: task-orchestrator
description: Plan and verify complex dependent work, high-risk changes and multi-session projects. Skip simple questions, local wording changes and ordinary scoped fixes.
---

# Task orchestration

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Use the host plan for genuine dependencies. If a step stalls, isolate the blocked input
and run a small check that could resolve it. Continue independent work. Keep the current
level of support only while useful. A simple repair or a status check needs no template.

1. Identify the user's outcome, constraints, actual state, reversibility and what would disprove your assumption.
2. Compare alternatives using the same acceptance criteria. Choose the smallest safe change. Preserve modifications and known-good rollback points.
3. Track dependencies with the host's native plan. For cross-session work keep short decisions, evidence locations, changes and next actions. Use the ledger only when requested or needed for durable coordination. Never copy raw prompts, private drafts, secrets or hidden reasoning.
4. Proceed with authorized work. Pause at real permission boundaries or requested strict checkpoints. Delegate only independent pieces with clear ownership when authorized. Honor the user's explicit route or inherit host settings. If inheritance is unavailable, use only a validated, permitted option from the same provider. Never silently increase cost.
5. Reproduce bugs before fixing, inspect results and verify intended behavior. Cover counterexamples, regressions and the consequences of failure. Independent review is appropriate for consequential changes. Report untested boundaries plainly.

## Recovery

On resumption read the latest approved handoff, confirm current files, state and user preferences, then continue from the last verified step. Avoid repeated planning or speculative progress claims. If a ledger is open, run its completion check and resolve remaining work. Do not override review gates or fabricate an approval.

## Optional templates

Choose a reference only when it fills a gap in the current plan. Keywords alone do not trigger a template. Check current commands before relying on a template. Loading a skill does not prove it was followed.

### Available templates

Each is a directory under `skills/.task-orchestrator-templates/` containing a `SKILL.md`.

| Template | Task | Consider when |
|---|---|---|
| `feature-audit/` | Audit existing features for gaps | cross-host parity or coverage evidence is missing |
| `workflow-fix/` | Fix CI/CD workflow failures | a specific failed CI run needs diagnosis or a fix |

Use the workflow below directly when it fits. A template never grants permission to commit, push, schedule or change account settings.

## Workflow at a glance
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

For dependent work, revisit the failed assumption if a check contradicts the plan. This diagram summarizes the steps above.

```mermaid
flowchart LR
    R["Research<br/>gather evidence"] --> D["Design<br/>compare options"]
    D --> P["Plan<br/>dependencies and tests"]
    P --> E["Execute<br/>authorized work"]
    E --> V{"Verify actual results"}
    V -->|Failed check| R
    V -->|Passed| DONE["Report evidence and limits"]
```
