---
name: plugin-preflight
description: "Check capabilities before relying on them."
scope: universal
rationale: "Check capabilities before relying on them."
---

# Plugin preflight

> Check capabilities before relying on them.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

## Master TOC

- [Guidance](#guidance)
- [Checks](#checks)

## Guidance

Verify a tool's availability, arguments and permissions when uncertain. Do not print an inventory before routine work. Honor the user's explicit choice and disclose missing capabilities or consequential substitutions.

## Checks

A configured service may be unavailable or unauthenticated. A registered skill may never load. Verify the result at the layer needed by the claim. Avoid installing dependencies or changing accounts for a simple question.
