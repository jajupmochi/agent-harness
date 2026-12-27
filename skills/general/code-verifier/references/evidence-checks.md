<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# Checks for questionable execution evidence

> Pick the check that could disprove the claim. A warning sign is a reason to inspect the run.

## Master TOC

- [Test and pipeline failures](#test-and-pipeline-failures)
- [Computed results](#computed-results)
- [Report the finding](#report-the-finding)

## Test and pipeline failures

| Observation | What to check | Limit on the claim |
|---|---|---|
| The runner exited successfully but selected no cases | Check filters, collection, skip counts and the imported module. Run a named case and inspect its result. | Only the runner started. |
| A test replaces the operation it claims to verify | Test a real call using a small fixture. Replace only external dependencies where needed. | A mock can establish call behavior but cannot prove that the replaced component works. |
| A case accepts every output | Compare against an independently derived expected value or invariant. Reproduce the original failure on a safe baseline. | A smoke test establishes only what it observes, such as process startup. |
| A later command succeeded after a failed build | Inspect each process result, including spawn errors, pipeline stages, fallbacks and early returns. Run skipped checks independently when safe. | The final exit status alone cannot establish that every stage succeeded. |
| An artifact already existed before the run | Use an isolated output directory. Compare the revision, input identifiers, timestamps and produced content. Keep user files intact. | Old output can document a previous run. Verify its provenance before applying it to this one. |

## Computed results

Trace a reported value through its inputs, transformations and output. Check whether a default,
fixture, random draw or cached file replaced the real calculation. Recompute a small case with a
known answer. A constant is reasonable as a test expectation when independently justified.

For a training claim, inspect whether the intended parameters changed. For an evaluation claim,
check the split identities, example count and aggregation across the reported seeds or folds.
Preserve negative results. A single completed batch can verify the evaluation path while leaving
the full dataset score unverified. A comparison of two complete runs still needs a separate
assessment of confounding and leakage before drawing a scientific conclusion.

## Report the finding

Give the affected claim, the relevant file or command, what you observed, and the smallest check
that would resolve the uncertainty. Recheck after correcting the cause. Never paste credentials,
private input or an entire transcript into the report. Preserve exact output requests.
