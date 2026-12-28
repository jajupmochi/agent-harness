<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# Academic editing

> Use only the parts needed for the requested paper or proposal edit.

## Master TOC

- [Scope](#scope)
- [Papers and replies](#papers-and-replies)
- [Proposals](#proposals)
- [Source files](#source-files)
- [Design references](#design-references)

## Scope
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
Follow the requested boundaries, the author's supplied samples and the actual venue or call. Keep the author's language, structure and choice of voice during a polish. A scientific term, a necessary hyphen or an uncertainty qualifier may carry the point of the sentence. For example, keep the compound in “a time-varying coefficient.” Retain the comparison operator, precision and direction of a reported interval or significance test. Do not infer an effect size, threshold or practical importance from significance alone.

Use a supplied sample to match the author's terminology, sentence rhythm, choice of active or passive voice and degree of caution. Copy none of its facts into the draft. During a polish, change only the requested text. Flag factual doubts separately when the format allows. Do not invent experiments, statistics, citations, personal history or evidence. Preserve required disclosures.

## Papers and replies
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

When asked to make or evaluate a scientific judgment, use `research-critic`. For each conclusion, trace the subject, baseline, metric, direction, unit and test conditions to the supplied result or source. Check the strongest competing explanation against the same evidence. Retain contrary results, uncertainty and untested conditions relevant to the inference. Distinguish observations from mechanisms and recommendations.

For a full paper, check whether the abstract and conclusion agree with the results, including exceptions. Explain what each experiment tests and which alternatives it leaves open. Point to the actual supporting table or citation when available. Keep citations with their claims. Never import a number, citation or mechanism from a style example.

In a rebuttal, separate a confirmed problem, a point to check and an optional experiment. Distinguish completed revisions from proposed checks. Keep only qualifications that affect interpretation in the manuscript.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
**Example.** A trial measured heat loss after both insulation and window seals changed. Describe the measured difference for the combined renovation. Attributing the change to a specific component requires a comparison that separates it. For an observational result, keep the population and observation period attached to the claim.

## Proposals
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Answer the actual field within its word limit. Preserve the stated ambition. Connect each proposed outcome to the available feasibility evidence, unresolved dependency or planned check. If a later aim depends on an earlier result, use a fallback only when supplied or clearly offered as a suggestion.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
Separate completed work, evidence of feasibility and plans. A prototype demonstrated on archived images establishes feasibility on those inputs. Describe a planned field evaluation as future work. Keep partner commitments, adoption and revenue tied to their own evidence.

For a business analysis, distinguish internal estimates from external evidence and contracted amounts from receipts. Keep currency, time period, units and assumptions alongside figures. Explain projections as conditional, preserve downside costs and exclude unconfirmed funding from the base case. A source that verifies market size cannot verify the firm's own sales.

## Source files

For a wording change to LaTeX, keep the full original as adjacent `% [orig YYYY-MM-DD]` comments with the replacement next to it. Correct mechanical errors directly under `latex-edit-policy`. Compare the active target text separately from the backup. Preserve equations, the pairing of each number with its subject and unit, citation keys and cross references. Check that text outside the target is byte identical. An escaped `\%` is content. A correct copy in a comment cannot substitute for a missing reference in the active text.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
For optional TeX typography feedback, run `chktex -q` on a trusted local copy when the author wants it and ChkTeX is already available. A space before a citation or cross reference can trigger warning 2. Check the journal style before suggesting a tie. Never auto-edit, block delivery or infer scientific validity from a clean lint. Skip this step by default.

## Design references
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

These instructions and examples were written for this harness. No upstream skill, template or sample output is bundled.

- [Kiterlin, anti-defensive-writing, f516147d](https://github.com/Kiterlin/anti-defensive-writing/blob/f516147d017a3fe43ae99192cb89d8261b0c8679/SKILL.md) ([MIT license](https://github.com/Kiterlin/anti-defensive-writing/blob/f516147d017a3fe43ae99192cb89d8261b0c8679/LICENSE)). The distinction between an informative limit and a repeated disclaimer informed the writing defaults, the safety example and the separation of reviewer concerns from manuscript wording.
- [AIScientists-Dev, academic-humanizer 0.3.3, 63e15826](https://github.com/AIScientists-Dev/academic-humanizer/blob/63e1582601e48ca227b47be447007ad321dd85e4/SKILL.md) ([MIT license](https://github.com/AIScientists-Dev/academic-humanizer/blob/63e1582601e48ca227b47be447007ad321dd85e4/LICENSE)). The separate treatment of feasibility, evidence and author voice informed this guide. No fixed funder template, punctuation ban or mandatory change report applies.
