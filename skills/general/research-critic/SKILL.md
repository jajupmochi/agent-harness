---
name: research-critic
description: Check scientific judgments about hypotheses, experiments, comparisons, ablations and conclusions for bias, leakage and unsupported claims. Skip copy editing, translation alone and incidental mentions of research terms.
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# /research-critic

> Test whether a scientific conclusion follows from the evidence.

## Master TOC

- [Core principle](#core-principle)
- [When to invoke](#when-to-invoke)
- [The Six-Question Audit](#the-six-question-audit)
- [Anti-bias checklist](#anti-bias-checklist)
- [Output format when critic flags an issue](#output-format-when-critic-flags-an-issue)
- [Quick check (single line)](#quick-check-single-line)
- [Anti-rationalisation](#anti-rationalisation)
- [Companion](#companion)

## Core principle
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Trace a claim to its data, design and comparison. Try to disprove the interpretation before strengthening it. Preserve the supported result, including unfavorable observations.

## When to invoke

Use these checks when designing a study, interpreting an experiment or evaluating a paper claim. A local polish or exact translation that preserves a supplied claim needs no research audit.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Open the [experiment audit](references/experiment-audit.md) only when reviewing experimental settings, preparing a costly run, or resolving disputed evidence or an apparent absence. Resolve the link relative to this skill file.

## The Six-Question Audit

Check each applicable question. Narrow or withdraw unsupported claims. Keep the review internal unless the user requests it or a problem affects the answer.

### Q1. Is the hypothesis falsifiable?

| Sufficient | Insufficient |
|---|---|
| "Method X lifts metric Y by ≥ Z pp over baseline on dataset D, N folds" | "Method X improves Y" (improves how? on what?) |
| "Coverage matches target 1−α within Δ across α∈{...}" | "Calibration works" |

**Red flags**: vague verbs (`improves`, `outperforms`, `works`); no specific magnitude; no specific dataset / metric / comparator.

### Q2. Does the experiment design test the hypothesis?
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Identify the intervention, comparator, endpoint and unit of analysis. Distinguish the effect of a complete pipeline from the effect of one component. A comparison between two pipelines can establish a difference under the observed conditions. Attributing it to one component requires evidence that isolates that component.

### Q3. Is the comparison fair?
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Compare the same evaluation population, splits, denominator, units, metrics and relevant resource limits. Two runs of the same code can use different test data. A published baseline may be comparable if the protocol matches. Identify mismatches explicitly and limit the comparison accordingly.

**Check the tuning budget.** If method B looks better than A, check whether B was tuned while A was the first configuration tried. Assess variability from the actual runs.

### Q4. Could the result be explained by leakage / artifact?

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Check separation at the level the claim requires. Different records can share a subject, site, author or time window. A test of transfer to new sites needs held-out sites. Check preprocessing, pretraining exposure, tuning, checkpoint choices and repeated access to test labels. Distinguish a demonstrated leak from a risk that still needs checking.

### Q5. Is the conclusion proportional to the evidence?

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
For a statistical claim, check the reported test, unit of replication, uncertainty and any multiplicity correction the design requires. Folds with overlapping training samples may yield dependent estimates. Do not assume a universal threshold or infer equivalence from a small or nonsignificant difference. Preserve reported statistical language during simple edits.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Scope the finding to the tested populations and conditions. A dataset count cannot establish generalization. Four samples drawn from one site can share the same bias. Report both gains and losses, matched to their subjects, units and baselines. Distinguish a measured association from an assumed cause.

### Q6. Does the result survive plausible alternative explanations?

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Seek a counterexample that would change the conclusion. Compare complete alternatives under the same conditions. An unresolved mechanism limits causal attribution, even when the joint observation stands. For a challenge without new evidence, recompute and follow the evidence. When revising a judgment, identify the observation or mistake that changed it.

For example, a high transfer ratio can reflect a low reference score. Check both absolute scores, their denominators and the same baseline without the proposed component before inferring effective transfer. Keep the observed ratio if verified.

## Anti-bias checklist

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Use the applicable items for a research assessment. Keep unknowns explicit. Never invent missing details to complete the list.

1. Distinguish predictions made before seeing data from exploratory findings.
2. Check all conditions, including losses, and compare to relevant baselines.
3. Check effect size, variability and sensitivity to random seeds where appropriate.
4. For replication, record code and data versions in the requested artifact.
5. For component claims, verify that the comparison isolates each attributed effect.

## Output format when critic flags an issue
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

If a review is requested, identify the affected claim, the evidence gap and the smallest distinguishing check. Offer a supported restatement when useful. When drafting, return the requested text and keep any material factual query separate if permitted. Do not add an audit template or launch extra experiments by default.

## Quick check (single line)

Can a reader trace this number to its source, reconstruct the comparison and distinguish the observation from its interpretation?

## Anti-rationalisation

| Excuse | Reality |
|---|---|
| "It's the trend that matters" | Then claim the trend, not the number |
| "Reviewers won't notice" | The conclusion still needs evidence |
| "Standard in the field" | Standard ≠ correct |
| "Just for this draft" | Drafts ossify into papers |
| "It's only 0.1 pp" | Report the observed difference. Assess uncertainty and practical relevance separately. |
| "Pool size doesn't matter much" | Then test it |
| "Run another seed later" | Report the evidence available now. Separate planned runs from completed ones. |

## Companion
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Use `code-verifier` to check artifacts when claiming a run or calculation succeeded. For a hypothesis or a question about supplied observations, identify the evidence used without implying independent replication.

## Provenance

Originally authored as a user-level always-on gate; consolidated into `agent-harness` for cross-project reuse. Pairs with `code-verifier` for full claim-defensibility coverage.
