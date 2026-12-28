---
name: test-first
description: Exercise changed behavior before or alongside implementation. Expand coverage according to risk.
scope: personal
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Test first

Derive the expected behavior from the requirement. For a bug reproduce the failure first, then verify the fix and close variants. Run relevant integration checks when boundaries change. Use a full suite for releases, broad changes or an explicit project requirement. Report observed results and omissions.

## Application

Compare before and after in separate fixtures when a baseline matters. Preserve all user edits. Do not hide failures, substitute a constant for the output or mock the behavior under test. A simple edit may only need a direct output check. High-impact work needs checks for adverse inputs and rollback.

[Reusable instructions](snippet.md) · [Profile selection](../../docs/CONSUMPTION.md)
