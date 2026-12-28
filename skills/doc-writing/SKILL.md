---
name: doc-writing
description: Draft or edit project and algorithm documentation, manuscripts, rebuttals, research proposals, funding applications and business plans. Use for 论文、学术润色、项目书、商业计划书、算法说明 and technical reports. Skip ordinary email, résumés, translation alone and code or comment edits.
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# doc-writing

> Choose the workflow from the requested edit and audience.

## Master TOC

- [Local edits](#local-edits)
- [References](#references)

## Local edits
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

When updating a document, keep existing sections, diagrams, tables, worked examples and history. A concise chat reply does not authorize shortening the document. Compare the diff against the original and account for removals in every requested language. Replace obsolete claims in place. Ask before dropping substantial content outside the requested scope.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Match the requested language and output format. Preserve meaning, order, voice and the specified boundaries. For a local polish, return the edited text. Keep factual concerns separate when the format permits. Never silently alter a disputed fact. An exact output request takes precedence over explanations, checklists and closing markers.

In either language, state what happened, to whom, under which conditions and at what cost. Cut praise and preemptive defenses when removing them leaves the reader's decision unchanged. Keep untested cases, cautions, prohibitions and negative results that affect interpretation. A safety condition can belong in the first sentence. For example, “校准完成后才可启动” cannot be shortened to “启动”.

## References
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

1. For a manuscript, rebuttal or thesis, use [academic editing](references/academic-editing.md) when the task calls for scholarly conventions, evidence or careful handling of source files. Use `research-critic` only for a scientific judgment. Mere proofreading never requires it.
2. For a proposal, business plan or application, use the [proposal guidance](references/academic-editing.md#proposals). Follow the actual field, audience and evidence. Use full business document standards for commissioned analyses and reports. A single field does not call for a reader guide, a new financial model or an audit file.
3. For a manual, design, algorithm explanation, technical report, README, release notes, plan or handoff, consult [project documentation](references/project-docs.md). Apply only the relevant section. Run [doccheck](scripts/doccheck.py) on applicable Markdown files. A local wording edit does not require a project template or a file.
4. Ordinary email, a résumé, translation alone or code editing needs neither guide. A term in a comment or quoted passage does not change the task. Do not create extra files, publish drafts or save excerpts as feedback.
