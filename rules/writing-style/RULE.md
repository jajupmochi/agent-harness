---
name: writing-style
description: Write direct Chinese and English prose while preserving evidence, uncertainty, technical meaning and the author's voice. Treat punctuation and wording preferences as defaults.
scope: personal
rationale: These three habits are strong "an AI wrote this" tells. The user drafts and ships polished human prose (cover letters, statements, docs) and wants output that reads as human-authored, not machine-embellished. Over-editing the user's own text is a related failure, so this rule also fixes the edit posture.
---

# writing-style

> Keep the author's meaning and state what the evidence supports.

## Master TOC

- [Rule](#rule)
- [The three tics, with rewrites](#the-three-tics-with-rewrites)
- [When editing the user's own writing](#when-editing-the-users-own-writing)
- [Scope and exceptions](#scope-and-exceptions)
- [Self-check](#self-check)

## Rule
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The founder's cross-project English spelling preference, adopted on 16 October 2026, is `organization` / `organizations` and `license` for both noun and verb, with `organizational`, `licensed` and `licensing`. Apply it to newly written or edited prose in all documents and AI projects. Keep official publication titles, proper names, quotations, code, URLs and immutable historical originals unchanged. Mirror this preference in the global Codex, Claude and OpenCode instructions.

In Chinese and English, apply these principles before the style preferences below.

1. State the supported outcome, scope and cost. Preserve negative results, risks, uncertainty and limits on what was tested.
2. Remove self praise, repeated disclaimers and rehearsals of hypothetical objections. Challenge the reasoning during analysis. Keep any qualification that changes what a reader can infer.
3. Preserve technical meaning and the requested format. Keep necessary hyphens, punctuation and terms such as `well-known`, `statistically significant` or `显著性水平`. For papers or proposals, use the academic reference in `doc-writing` as needed.

## The three tics, with rewrites

**1. No hyphenated compound modifiers.** Default to the open (unhyphenated) form whenever it still reads clearly.

- Avoid: `machine-learning models`, `water-temperature prediction`, `real-world problems`, `open-source platform`, `time-series data`.
- Prefer: `machine learning models`, `water temperature prediction`, `real world problems`, `open source platform`, `time series data`.
- Keep hyphens required by grammar, technical usage, names or the intended publication. When unsure, preserve the author's spelling.

**2. No colon or semicolon that launches a trailing clause after a full sentence.** This is one of the strongest tells. After a complete sentence, do not tack on an elaborating clause or list with a colon or a semicolon. Use a comma, a period and a new sentence, or the word "and".

- Avoid: `It lets experts use the models with less friction: to find the best model, understand it, and use it.`
- Prefer: `It lets experts use the models with less friction, so they can find the best model, understand it, and use it.`
- Avoid: `These gaps are not only technical; they are also about trust.`
- Prefer: `These gaps are not only technical. They are also about trust.`

**3. No stylized filler or emphasis words.** Cut adjectives and adverbs that add emphasis but no content.

- The usual offenders: `important`, `crucial`, `significant`, `key`, `genuinely`, `truly`, `really`, `very`, `deeply`, `seamlessly`, `robust`, `powerful`.
- Rewrites: `Another important reason` becomes `Another reason`; `genuinely enjoyable` becomes `enjoyable`; `resonates deeply` becomes `resonates`; `a robust, powerful platform` becomes `a platform`.

## When editing the user's own writing

When the text is the user's own draft, be minimal and surgical.

- Fix genuine errors (spelling, grammar, clearly non-idiomatic phrasing) and the three tics above.
- Preserve the user's paragraph structure, sentence order, and word choices. Do not move sentences between paragraphs, do not merge or split paragraphs, and do not strip the user's chosen words.
- Only restructure or shorten when requested. Separate factual questions and larger suggestions from the edited text when the output format allows them. Never silently change disputed facts.
- When in doubt, change less. A returned draft that still sounds like the user, with the errors fixed, beats a fluent rewrite that erased their voice.

## Scope and exceptions

Applies to chat replies and to any prose the user reads or ships. Exempt: code, identifiers, file paths, URLs, established technical terms and proper names (which keep their hyphens), commit messages, log lines, and other machine-facing text. In quoted material and in records of what the user already sent, do not silently "fix" the quote.

## Self-check

Before sending prose, scan once for each tic: a hyphen joining two words that could stand open, a colon or semicolon that starts a trailing clause, and any of the filler words above. If you are editing the user's draft, also check that you only fixed errors and tics and did not reorganize or reword beyond them.

## Form filling scope (10 November 2026, cross-project)

Answer each form field directly and include only information relevant to its question. In an "other service needs" field, state the requested services only; do not append team biographies, adviser credentials, unrelated project background, internal checks or generic disclaimers. Keep internal explanations and financial reconciliation outside the form unless needed to answer that field or required by the official template. Preserve the founder's edits, deletions, wording and supplied facts; do not restore removed text merely to make an answer more comprehensive. Correct genuine errors minimally and retain required declarations and material factual qualifications. Treat a formatting-only request as no authorization to rewrite content.

## Concise application prose (21 November 2026, cross-project)

Answer the question directly. Remove unsolicited explanations of generic calculation methods and closing sentences that merely describe how a metric would be calculated when that is not requested. Avoid repeated negative qualifications, “not X” contrasts, and precautionary disclaimers that add no information. State assumptions naturally beside the relevant figure, for example “At our proposed annual fee...” or “In this planning example...”. Keep necessary factual qualifications and required declarations concise and tied to their claim. Preserve the founder’s edits and deletions. Apply this preference to all projects, application documents, and future Codex, Claude and OpenCode sessions.
