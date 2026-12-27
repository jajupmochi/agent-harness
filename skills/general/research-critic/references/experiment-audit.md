<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# Experiment audit

> Use the relevant checks when a design decision, an expensive run or a disputed finding depends on them.

## Master TOC

- [Before a run](#before-a-run)
- [Before claiming absence](#before-claiming-absence)
- [When evidence conflicts](#when-evidence-conflicts)

## Before a run

Compare the settings each condition will actually consume after defaults, overrides and resume state are resolved. Use the framework's local inspection mode when available. Check the full comparison locally. Share only the relevant differences and their sources. Do not dump credentials, private inputs or environment contents.

- Derive the expected conditions from the protocol or run manifest. Account for missing, failed and excluded trials as well as completed ones. Compare the resolved settings and code changes against the intended intervention. A changed split or transform can invalidate an otherwise plausible comparison.
- Trace consequential choices to the benchmark protocol, upstream method, documented adaptation or explicitly stated design assumption. Verify target, unit, horizon, preprocessing fit, split boundaries, checkpoint selection, seed policy, metric and resource budget. A copied default or the same fork under a second name supplies no independent evidence.
- Match stopping and selection to the question. Selecting a checkpoint on validation can suit one protocol and defeat a comparison at a fixed training budget. Protect the final test set. Check inputs, dependencies, resource limits and output destinations before spending resources. A smoke test establishes whether the path runs. It cannot establish comparative performance.

## Before claiming absence

Check the detector on a known positive under the same filters, time window and visibility constraints. For example, if completed runs seem to have no held-out scores, verify that a known score appears through that reporting path. Check which runs and artifacts were actually accessible. When the control fails or none exists, describe the coverage gap. A missing record alone cannot show that an experiment never ran.

If repeated attempts share a failing assumption, change the evidence source. A search of an index and a wider search of the same index both miss runs excluded during ingestion. Inspect an authorized primary record if available. No fixed number of failed searches, datasets or repetitions establishes absence, generality or causation.

## When evidence conflicts

Treat a user's observation as evidence about what they saw. Check its time, settings and scope against the records, and test a competing explanation under the same conditions. A user may accurately recall a better validation score while a table reports a worse test score. Neither observation settles the comparison until the split is identified. Disagreement alone supplies no reason to reverse or defend a conclusion.

Distinguish the observed result, the proposed explanation and the unresolved question. If the finding changes, name the evidence that changed it and correct affected claims within the authorized scope. If uncertainty remains, state the smallest check that would resolve it. Keep recommendations separate from measured results. Do not launch a run, write an audit report or change a configuration merely because this reference was loaded.
