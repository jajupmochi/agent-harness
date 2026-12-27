---
name: code-verifier
description: "Check whether execution evidence supports a disputed, risky or consequential code or test claim."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# /code-verifier

## Match evidence to the claim

1. **Execution.** Run the relevant authorized check on the intended revision and inputs. Inspect
   the command, exit status and output, including failures, skips and any child process errors.
   Distinguish a result you reproduced from one reported by someone else.
2. **Authenticity.** Trace the result to the code that produced it. Check that an assertion or
   observable outcome could expose the defect. Look for stale outputs, mocks of the operation
   under test, swallowed errors and values substituted for a failed computation.
3. **Coverage.** Verify which cases, environment and code path ran. For a bug, reproduce the
   failure and exercise the same case after the fix. Broaden checks for affected callers or
   high-risk changes. A focused test supports a focused claim.

Reuse current evidence when the revision, inputs and scope still match. Keep verification gates
and required independent review in force. If blocked, give the concrete limitation. Avoid calling
a check successful when it was skipped, failed or returned no evidence.

For a suspicious run, inherited test suite, or consequential computed result, open
`references/evidence-checks.md` for targeted examples. A request to copy-edit supplied numbers
does not require a new experiment. Use research review when interpreting scientific evidence.
