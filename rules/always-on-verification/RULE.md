---
name: always-on-verification
description: "Choose checks that can disprove the claim."
scope: research-pkg
rationale: "Choose checks that can disprove the claim."
---

# Evidence before claims

> Choose checks that can disprove the claim.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

## Master TOC

- [Guidance](#guidance)
- [Evidence levels](#evidence-levels)

## Guidance

For a bug, reproduce it first, add a focused regression test, run it against the fix, then check affected neighbors. Broaden coverage with risk. Verify actual inputs, outputs and failures before claiming success. Check scientific judgments for plausible counterexamples, leakage, fair comparisons, missing controls and overclaiming. Preserve negative results and uncertainty. Routine proofreading, translation and renaming do not require a research audit.

## Evidence levels

Use code-verifier for claims about execution or metrics. Check the real code path and meaningful assertions. Do not promote a static check, mock, skip or unavailable tool to an end-to-end result. Record the scope and reason for missing checks.

Use research-critic when evaluating a scientific claim or changing its interpretation. Separate observations from inference and advice. Compare complete alternatives at matching budgets. A correlation does not prove causality and a combined intervention cannot attribute a change to one part. Seek independent review for consequential decisions or uncertain evidence.
