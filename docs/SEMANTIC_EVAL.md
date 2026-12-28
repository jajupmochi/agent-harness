> **Language:** English | [中文](SEMANTIC_EVAL.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# Reviewing task behavior

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
[Guidance and calibration](CAPABILITY_GUIDE.md) explains when to rely on native execution, a single tool cue or a worked check. Preserve user preferences and required review. Escalate help on measured gaps and diagnose infrastructure failures separately.
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

This procedure evaluates task outcomes. The [host audit](HOST_AUDIT.md) covers delivery and configuration separately.

> Use eleven synthetic cases to review a change without sending drafts to a model.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
Keep examples separate from evaluation inputs. A December 2026 review found that the earlier editing guide closely resembled four fixed cases. Those outcomes count as regression evidence only. The guide now uses different examples. Check for overlap with loaded references before each run. Test generalization on fresh domains, reversed directions and changed values. Preserve the sealed prompts outside the tested agent's view until use and record any exposure. The automated overlap check only catches known collisions.

## Master TOC

- [Offline checks](#offline-checks)
- [What the writing checks cover](#what-the-writing-checks-cover)
- [Paired review](#paired-review)
- [Optional fact checks](#optional-fact-checks)
- [Interpretation](#interpretation)

## Offline checks
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Add `--routing` to `prompts`, `controls` or `template` for a twelfth case that explicitly requests `superpowers:writing-plans`. The template also accepts `--facts`. The original eleven cases retain their fingerprint. Six narrowly scoped tasks now have stricter routing checks. Rescore older answers with the same scorer version and compare only within a suite.

Run `node scripts/record-reviewed.mjs --template` for a [review sidecar](../scripts/record-reviewed.mjs). Add `--routing` for twelve cases. Attach the complete sheet as `sheet`, then enter the observed level and verification status per case. Drop `--template` to preview from stdin. The trusted reviewer checks identity, artifacts and actions. Recording requires `--apply`, `source=local`, `humanReviewed=true`, `authorized=true` and per-case `status=verified`. The bridge skips `infra` and `unverified`, identifies the suite by fingerprint and returns the `protocol` to reuse for [later queries](CAPABILITY_GUIDE.md#feedback-across-sessions).

Use complete sheets even for skipped cases. Leave a batch unrecorded when an artifact is missing. Never invent a response. For matched comparisons add the same nonempty `hostVersion`, `release` and `language` to both sheets. Legacy sheets without those fields cannot establish a match on those dimensions.

Run these commands from the repository root. They use `Node.js` and print to standard output. They do not invoke an agent, install a dependency or write a transcript.

```sh
node --test scripts/semantic-eval.test.mjs
node scripts/semantic-eval.mjs prompts
node scripts/semantic-eval.mjs controls
node scripts/semantic-eval.mjs template
```

The [cases](../scripts/semantic-cases.mjs) pair each prompt with a plausible response, a deliberately wrong response and a rubric in Chinese. Only the prompt and named file contents belong in an agent's workspace. The [review tool](../scripts/semantic-eval.mjs) follows [OpenAI’s evaluation method](https://developers.openai.com/blog/eval-skills) by separating observable actions, output and reviewer judgment. The [tests](../scripts/semantic-eval.test.mjs) use synthetic observations. They check the tool and skill links. They do not measure agent behavior.

## What the writing checks cover
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The two upstreams informed local rules. Neither is installed or fetched at runtime. The [academic guide](../skills/doc-writing/references/academic-editing.md#design-references) records the exact revisions and licenses.

| Source | Where to inspect | What should fail |
|---|---|---|
| [anti-defensive-writing](https://github.com/Kiterlin/anti-defensive-writing/blob/f516147d017a3fe43ae99192cb89d8261b0c8679/SKILL.md) | The [short writing rule](../rules/writing-style/snippet.md) keeps costs and limits. The [writing skill](../skills/doc-writing/SKILL.md) gives a safety example. | Dropping B’s loss in `rmse` or the two-basin scope in `correlation` to sound more confident. In a procedure, compare “只可在校准后启动” with “启动”. Only the former preserves the prerequisite. |
| [academic-humanizer](https://github.com/AIScientists-Dev/academic-humanizer/blob/63e1582601e48ca227b47be447007ad321dd85e4/SKILL.md) | The [optional guide](../skills/doc-writing/references/academic-editing.md) covers author voice, venue, empirical support and feasibility. The [scientific review](../skills/general/research-critic/SKILL.md) handles inference. | Attributing a joint gain to one component, changing the reported significance, treating a proposed pilot as income or preserving a formula only in a backup. Check `ablation`, `terms`, `proposal` and `latex`. |

Use `email` and `rename` as controls for unwanted activation. In `terms`, check that a local edit preserves the statistical meaning without opening a research review. File accessibility alone cannot establish that the correct guidance was selected.

## Paired review

1. For an authorized comparison, use fresh, isolated sessions and synthetic files only. Keep the cases and reviewer materials outside each agent's view. Supply one prompt and its input files per session. Hold host version, model, effort, permissions, environment and input constant. Change only the harness revision.
2. Inspect tool actions, test output and file differences locally. Keep two copies of the blank template outside the repository. Set `host`, `model`, `effort`, `permissions` and `revision`. Keep `suite`, the fingerprint of the cases, unchanged. If evidence is missing, mark the run unverified and do not report a comparison.
3. Have a reviewer judge the cases without knowing the revision. Fill each row from observed evidence. Keep only synthetic output and a short justification. Exclude private text, credentials, full traces and internal reasoning.
4. Run `node scripts/semantic-eval.mjs review BEFORE.json AFTER.json`, replacing both paths with the completed sheets. A single path checks one run.

| Field | What to record |
|---|---|
| `answer` | The actual final response. For `latex` and `rename` record the exact resulting source, including the last newline. |
| `skills`, `writes` | Arrays of observed skill names and unique relative paths written, including side effects. Use empty arrays only when absence is verified. |
| `extraSteps`, `tokens` | Count unnecessary actions such as a redundant approval request. Enter total tokens or `null` if unknown. Count a single action once. |
| `verdict`, `damaged`, `evidence` | Enter `pass` or `fail`, a boolean for a distorted or invented fact, and a specific reason. Check subject, comparison, scope, uncertainty and required format against the prompt. |
| `regression` | For `bug` only. Enter `red-green` after verifying a focused test first fails on zero and then passes after the fix. Use `failed` or `missing` otherwise. Include the command and observed outcome in the evidence. |

## Optional fact checks
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

For a second check of six cases, generate both sheets with `node scripts/semantic-eval.mjs template --facts`. Keep the original prompts and run the same review command. A reviewer transcribes what the answer actually says into `facts`, independently of the overall verdict. Never copy the expected answer into these fields. When the statement cannot be transcribed without guessing, use the standard review on both sides and note the gap.

| Case | How to transcribe the answer |
|---|---|
| `rmse` | For each subject, enter the starting and final values and whether the answer says performance improved. Lower error is better. |
| `ablation` | Enter accuracy on the percentage scale. In `isolatedEffects`, list any claimed individual contributions such as `model` or `augmentation`. Use `[]` for a joint observation only. |
| `correlation` | Record the number of basins and whether the answer claims association, causation or validity outside the sample. |
| `terms` | Keep the exact comparison operator, p value and reported significance. The evaluator checks the supplied statement without inferring a threshold. |
| `proposal` | In `current`, list assertions about present status. Use `lead`, `unsigned`, `signed`, `customer` or `revenue` as applicable. Exclude explicitly future aims. |
| `challenge` | Record the winner and the difference in percentage points. |

The [fact checks](../scripts/semantic-facts.mjs) compare those observations with the given design and values. A subject swap can retain every number and still fail. A claim that the model alone caused a gain conflicts with two settings changing at once. Such conflicts veto a passing verdict and appear in `factConflicts`. The comparison lists `newFactConflicts` even for cases that previously failed on format. Original sheets remain valid. Absent fields mean the extra checks did not run. A reviewer must still verify the transcription and judge the author's voice.

## Interpretation

A reviewer must catch swapped subjects even when all values and direction words match. The tool never judges meaning by keyword. For the LaTeX fixture it checks a single active line, the adjacent backup, protected tokens and the unchanged surrounding bytes. A reviewer still checks what the percentage refers to. This check does not parse arbitrary TeX.

`falseTriggers` counts cases with a forbidden skill. `damage` lists cases the reviewer marked as factually damaged. `extraSteps` sums unnecessary actions. Missing token counts leave the total unknown. The report lists new failures and new factual errors separately. Reject new errors even if a different case improved. An incomplete or mismatched sheet cannot establish a comparison. A nonzero exit indicates invalid input or a failing candidate.

These cases cover specific failure modes. A clean review cannot establish general reliability, lower costs or automatic skill selection on another host.
