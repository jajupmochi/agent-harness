---
name: root-cause-before-fix
description: Trace the observed failure to its cause. Consult version history when it helps explain a regression.
scope: personal
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Diagnose before changing behavior

Reproduce safely or capture the available evidence. Identify the failing boundary, test competing explanations and trace the decisive input. Use version history when the timing matters. Change the cause and keep a regression check. State uncertainty and missing evidence.

## Application

If the original action could damage data, use a read-only probe or an isolated fixture. A missing baseline or Git history does not preclude useful diagnosis. Separate temporary mitigation from a verified durable repair. Never assume that symptoms stopping proves their cause disappeared.

[Reusable instructions](snippet.md) · [Profile selection](../../docs/CONSUMPTION.md)
