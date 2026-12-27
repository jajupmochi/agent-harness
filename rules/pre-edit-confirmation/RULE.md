---
name: pre-edit-confirmation
description: "Protect user changes and request decisions at real authority boundaries."
scope: universal
rationale: "Protect user changes and request decisions at real authority boundaries."
---

# Pre-edit confirmation

> Protect user changes and request decisions at real authority boundaries.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

## Master TOC

- [Guidance](#guidance)
- [Boundaries](#boundaries)

## Guidance

An authorized reversible fix can proceed after inspecting the target and preserving local edits. Ask once when scope or ownership is ambiguous, a step is destructive or approval is explicitly required. In strict mode, list the precise target and intended change and wait for approval before editing. Never infer approval from silence.

## Boundaries

A request to explain code gives no edit authorization. A request to repair a specific bug covers a focused fix and its tests. A similar-looking file in another repository, forced replacement of a user's version, deployment and a public post each require their own authority. Keep independent work moving.
