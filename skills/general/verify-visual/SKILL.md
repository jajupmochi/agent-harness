---
name: verify-visual
description: "Compare a rendered interface with a supplied reference or investigate a visible regression."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# /verify-visual

## Establish the comparison

Identify the component, viewport, interaction state and expected result. Match the supplied reference
or reproduce the bug on the affected device size. Without a reference, use the reported behavior,
a known good render or explicit acceptance criteria. State which comparison was possible.

Use an authorized local renderer or an existing browser integration. Use an isolated profile for
scripted tests. Keep signed-in checks read-only. Close only the tabs you opened. Use synthetic data
and keep sensitive screens out of shared artifacts.

## Inspect the evidence

- Capture the actual viewport after fonts, data and layout settle. Recheck the same state after
  a fix. Include narrow screens, focus, hover or disabled states where the change affects them.
- Compare color and contrast, typography, spacing and decorative details where relevant. Also
  test the affected interaction, accessibility and clipping. A full page image can hide overflow
  that only appears inside the viewport.
- If you cannot inspect pixels, report what the available checks establish. For example, measured
  element bounds can establish overlap. They cannot establish a color match. An existing image
  comparison test can quantify a difference only with comparable inputs and a defined metric.

Report the observed difference and the evidence that supports it. Avoid guessed similarity scores.
When the page cannot be rendered, identify the unavailable check and keep it open. Follow the
user's output constraints and iteration budget. Do not start an unrelated audit.
