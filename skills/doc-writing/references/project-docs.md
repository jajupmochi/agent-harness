<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# Project documentation

> How to write a document this user accepts, organized by document type, with a linter for the rules a machine can check.

## Master TOC

- [How to use this](#how-to-use-this)
- [The two rules that caused the most friction](#the-two-rules-that-caused-the-most-friction)
- [Universal core](#universal-core)
- [Per document type](#per-document-type)
  - [Algorithm explanations](#algorithm-explanations)
- [When the requirement depends on context](#when-the-requirement-depends-on-context)
- [Lint before you ship](#lint-before-you-ship)
- [Keeping this skill true](#keeping-this-skill-true)

## How to use this

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Select the sections that fit the reader, deliverable and project conventions. The examples below reflect prior projects. Preserve explicit user preferences and the author's structure. A template never authorizes new deliverables, changes outside the target, installation, publication or a push. Resolve resources from the skill directory. Apply the Markdown checks below when required or useful for the target. Treat formatting warnings as review prompts within scope.

**Marker legend.** Two markers appear throughout, and both mean something specific.

1. `B12` points at consolidated rule 12 in the mined preference set. The linter quotes these ids back in its findings so a rule can be traced to its evidence.
2. `#3` is the position in the frequency ranking, meaning how many separate turns the user spent repeating the point. A high rank is not a matter of taste, it is a record of repeated correction.

The source is two real project sessions from July 2026, 262 prompts total, mined into 102 verbatim preferences and 48 consolidated rules.

## The two rules that caused the most friction

### 1. Define every term you introduce, in place (`B6`, rank `#1`)

For a beginner guide or an audience unfamiliar with the domain, cover acronyms, product names, internal jargon and any phrase you coined while writing. Gloss it at first use, inside the sentence, in one of these forms.

| Form | Example |
|---|---|
| Parenthetical | `the ETL (extract, transform, load) job` |
| Dash gloss | `ETL — extract, transform, load — runs nightly` |
| Glossary row | `- **ETL**: the nightly extract, transform, load pass` |

A glossary section at the top does not excuse an unglossed term further down. If you invented the phrase while writing the sentence, that is exactly the case that needs the gloss.

### 2. Guides follow use cases (`B13`, `B14`, rank `#2`)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

When a project requires both a manual and an interactive guide, map each requested use case to a complete task and its expected outcome. Do not add a guide or modify product behavior during a writing task.

## Universal core

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
These preferences came from project documentation. Use them within the requested scope. The last column names a related mechanical check. A linter cannot verify a claim or determine who the audience is.

| Rank | Rule | What it means when you are writing | Check |
|---|---|---|---|
| `#1` | Define every term in place (`B6`) | Gloss acronyms, product names, and phrases you coined, at first use | `undefined-jargon` |
| `#2` | Manuals and guides (`B13`, `B14`) | Follow the requested user flow | — |
| `#3` | Evidence (`B2`) | Link to source material. For measured results, explain the procedure and how to repeat it | `missing-section` |
| `#4` | Full clickable link for every reference (`B4`) | Docs, files, code, commits, PRs, exposure points. Never a bare name or half a URL | `bare-ref` |
| `#5` | Nothing stale (`B9`, `B11`) | Check related claims and diagrams within scope. Flag unrelated discrepancies separately | `staleness` |
| `#6` | Diagrams (`B5`) | Use Mermaid when required by the selected format or helpful for architecture or flows | `missing-diagram` |
| `#7` | Enumerate the inventory first (`B26`, `B27`) | For a comprehensive update, inventory the affected content and compare before and after |  — |
| `#8` | Batch what needs the user to the end (`B25`) | Group outstanding manual steps when practical. Resolve required approvals before the affected action | — |
| `#9` | Deferred work becomes a future task with its risk (`B17`, `B18`) | Named, highlighted, each entry stating the risk and how to avoid it | `missing-section` |
| `#10` | No secret ever reaches a document (`B1`) | Reference where a credential lives, never its value. One leak had to be purged from git history | `secrets` |

**Honesty of content.**

1. Nothing is guessed (`B2`). When something cannot be verified, the document says so instead of asserting it.
2. Trace factual claims to their sources. Give the calculation or reproducible procedure for derived values (`B3`).
3. Label every mock or demo item visibly so nobody reads it as real (`B37`).
4. Say when a behaviour is deliberate rather than an oversight, and record the reasoning (`B19`). The reader has to be able to tell an omission from a decision.
5. Being a prototype never licenses narrowing the analysis (`B29`).

**Writing.**

1. Natural human prose with the AI flavour removed (`B7`). Chinese reads as Chinese, never as a term by term translation of English jargon.
2. Match the intended readers (`B7`). A mixed audience may need engineering detail alongside a narrative and diagrams accessible to a data analyst.
3. Use tables for comparisons and repeated fields where the format permits (`B8`). Per-entity outcomes can benefit from classification and statistics.
4. Give worked examples when explaining a schema, attributes or a storage format (`B20`).
5. Names state plainly what the thing is for (`B47`), documents included.

**Placement and delivery.**
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

1. Use existing project conventions and link to the authoritative document for each topic. Keep the original files and the author's edits intact outside the target.
2. Verify rendering when relevant. If publication is authorized, check that readers can find the result.
3. Keep secrets, private examples, private transcripts and machine paths out of public documents. Use synthetic examples when needed and label them.

## Per document type

### Algorithm explanations
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Use this section only when the requested deliverable explains an algorithm. A short question can be answered directly. Follow the project's existing format and link to an existing explanation if possible.

1. Identify the audience and the decision the method supports. For a reader using the result, start with one concrete problem and what the output means. For an implementer, state input and output types, units, shapes, valid ranges and failure behavior.
2. Trace a small example from input through the consequential steps to the output. Use an approved example or label a synthetic one. Cross-check it against the actual implementation when available. If the design is still proposed, say so.
3. When performance matters, define the size variables and explain how time and additional memory scale. Separate an analytical bound from measured runtime. Identify any assumptions about data structure, hardware or input distribution.
4. Give a boundary case or failure mode, its effect and how a reader can detect it. Link to the implementation, test or original method where useful. Distinguish tested behavior, assumptions and open questions. Do not create a new file, index or code sample unless the task calls for it.

### spec — design and architecture

The following reference structure comes from a full architecture specification. Adopt sections relevant to the current design decision.

1. Purpose and scope
2. Terminology, glossing every term the document uses
3. Problem history — what went wrong before, what the old design was, why it failed
4. Architecture — mermaid architecture diagram, data flow diagram, storage and cache diagram
5. Code and data map — every module, table, and attribute with a full link, each placed at its correct position in the diagrams
6. Storage format, with a worked example
7. Operating it — what CI/CD automates, what a human does, and whether the whole flow runs without an AI agent
8. Per entity outcomes — classification table, statistics, accuracy per method, what needs human checking
9. Special cases and deliberate decisions, each flagged rather than folded silently into the general case
10. How comparable tools solve the same problem
11. Verification — how each claim was proven, and how a tester or frontend engineer re-proves it
12. Remaining tasks and future work, highlighted, each deferred item carrying its risk and how to avoid it

Extra rules for this type.

1. Research established practice before designing a format or scheme, compare the alternatives in writing, and give an explicit recommendation (`B28`).
2. Split every operational procedure into what CI/CD can automate and what a human must do, listing the manual set exhaustively (`B16`).
3. Keep the manual how to alongside any automation plan, even after the automation is scheduled (`B17`).
4. Environment scoped documents stay strictly in scope (`B36`). A production instruction never appears in the staging document.
5. For a requested runbook, preserve the verified diagnostic procedure and link it to the corresponding failure class (`B41`).
6. A written artifact that is also machine input follows an established open source format, lives in a designated location, carries a `description` per entry stating what it verifies, and is executable through one code path (`B44`).

`doccheck --type spec` requires a mermaid diagram, a verification section, and a remaining-tasks section.

### manual — 手册 and 引导

The following example serves a first-time user. For an experienced audience, start at the relevant prerequisite.

1. What this feature is and what it is for
2. Prerequisites
3. Steps, starting from absolute zero (`B15`). Open the vendor site, create the account, log in. Assume no prior state
4. Screenshots of the surfaces being described (`B38`)
5. The problems hit along the way and how to get past them. The failure history is part of the deliverable, not an appendix
6. How to check it worked, written for the person doing the checking
7. Where to report a bug

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
For projects that explicitly require the following interactive guide behavior, check each step against the implementation.

1. Each guide is one use case flow. A module with several usage cases gets several guides.
2. The guide starts at step 1, never at step 2 or 3.
3. It offers a previous step control and a quit control at every step.
4. On exit it returns the reader to the matching manual page.
5. It records completion per user, and still lets that user run it again.

Extra rules for this type.

1. Anything the user has to perform is broken into explicit numbered steps, not summarized (`B15`).
2. Use verified fixes to improve the relevant instructions. Omit personal attribution unless explicitly authorized.
3. For another team, explain their integration steps and link to the applicable interface documentation.

`doccheck --type manual` requires a mermaid diagram and a verification section.

### report — audit, bug fix, test results

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Select the fields relevant to the report and the agreed review criteria.

| Subtype | Required fields |
|---|---|
| Bug fix (`B21`) | Screenshot · ID or number · where the problem was · how it was fixed · what it looks like after · how to verify from the frontend · how to use it · links to the related comments and references |
| Test results (`B23`) | Per test: what functionality it covers · expected result · actual result · cause · effect |
| Feature write up (`B22`) | What it is · what was concretely done · how to test it · what it is for |
| Comparison (`B26`) | Relevant behavior and configuration differences within the stated inventory. Describe access requirements without revealing credentials. |
| Batch close out (`B24`) | Every change and addition, each with its verification link · the new feature list, each entry explaining how to test it from the user's perspective |

Extra rules for this type.

1. For an agreed rolling review, report each finished subset so the user can verify in parallel (`B24`).
2. Root cause before fix. State whether the fault was a regression or pre-existing fragility, and why it started firing now.
3. Group remaining user steps and decisions at the end when practical (`B25`). Secure necessary approvals before the affected actions.
4. Lead with the conclusion when a summary is useful. Respect exact output requests (`B46`).

`doccheck --type report` requires a verification section and a remaining-tasks section.

### readme
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

For an existing README, list its headings, illustrations, diagrams, tables, examples, links and release history before editing. Keep the quick start above the full reference. Preserve valid details in place and update obsolete instructions against current behavior. A link to a separate manual cannot replace existing content without explicit direction. Compare before and after in every language, check old anchors, render the diagrams and test the examples. Report any authorized losses and why.


<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

For a large project with distinct audiences, an optional entry table can help newcomers (`B33`).
Preserve existing navigation unless changing it is in scope.

1. Use only real audiences. Examples from a multi-team project include frontend, backend, database and agent developers, QA, end users, marketing, the CEO and the UI designer.
2. Name the platform if that distinction affects the reader's path.
3. Identify essential and optional reading for each audience.
4. Consolidate duplicate tables only when authorized, preserving information and working links.

Additional options for a complete onboarding guide.

1. Make required processes easy to find and describe existing enforcement such as branch protection or a pre-push hook (`B34`). Editing documentation does not authorize changing either.
2. For a first-time reader, include setup from the beginning (`B15`).
3. For a new repository, explain its layout, documentation system and any central documentation update required by the project (`B32`). Keep external changes within the authorized scope.

### release-notes

1. What shipped, one entry per item, each stating what it is and how to test it from the user's perspective, each with its link (`B22`, `B24`).
2. Bug fixes with their IDs and verification links (`B21`).
3. The short broadcast summary to paste into chat, pointing at the full document (`B46`).

### plan

For a comprehensive migration, list affected items, plan changes around dependencies and review the result from the relevant angles (`B27`).

1. Inventory first. The complete list of pages, components, or items to touch, written before anything is touched, so nothing is skipped (`B26`).
2. Research on established practice, a comparison of the alternatives, and an explicit recommendation (`B28`).
3. Phases, each with its deliverables.
4. The automation split, and whether the flow runs without an AI agent (`B16`).
5. Risks, each with how to avoid it (`B17`).
6. Remaining and future tasks, highlighted (`B18`).
7. A Mermaid diagram when the flow benefits from it or the project requires it (`B5`).

`doccheck --type plan` requires a mermaid diagram and a remaining-tasks section.

### handoff
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

When a handoff is requested, keep only the necessary decisions, changes, evidence locations, open issues and next action. Use the established project location when a file is requested. Context pressure alone does not authorize a new file, branch or push.

## When the requirement depends on context
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The user's audience, language, requested output and explicit approval boundaries govern the deliverable. Preserve identifiers, quotes and official titles. Do not delete, move, publish or create extra copies merely to satisfy a documentation template.

## Lint before you ship

```
python3 skills/doc-writing/scripts/doccheck.py <file.md> [--type spec|manual|report|readme|release-notes|plan|handoff]
                                               [--json] [--strict]
```

Eight checks, each citing the mined rule it enforces. Exit codes are 0 clean, 1 warnings present, 2 errors present. With `--strict`, info level findings fail too. A secret is always an error and always exits 2, and the matched text is never echoed, because printing it would put the secret back into the session.

| Check | Level | Catches |
|---|---|---|
| `secrets` | error | A credential, token, private absolute path, or address in the text (`B1`) |
| `bare-ref` | warning | A path, filename, commit hash, or PR number that is not a link or a code span (`B4`) |
| `undefined-jargon` | warning | An all caps acronym or coined phrase the document never glosses (`B6`) |
| `missing-diagram` | warning | No mermaid diagram, for the types that require one (`B5`) |
| `missing-section` | warning | No verification or remaining-tasks heading, per type (`B2`, `B18`) |
| `render` | warning | A table or list glued to the line above, a table with no separator row, an unclosed fence (`B12`) |
| `staleness` | warning | `TODO`, `TBD`, `FIXME`, `XXX`, `placeholder`, `待补充` (`B11`) |
| `list-numbering` | info | A flat list of more than 3 items using dashes instead of numbers |

Per type required sections, the acronym stoplist, staleness markers, and filename to type inference live in [`doccheck.config.json`](../doccheck.config.json), editable without touching the script. Secret patterns stay in the script on purpose, so a document cannot weaken its own leak check.

The linter covers what a machine can see. It cannot tell you whether a claim was actually verified, whether a guide is a use case flow or a button list, or whether the inventory was enumerated first. Those stay with you.

Run the [doccheck tests](../scripts/test_doccheck.py) with `python3 scripts/test_doccheck.py` from the skill directory. Each check has a negative control.

## Keeping this skill true

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Only file feedback when requested or explicitly authorized. Keep it to a short sanitized observation and a proposed change. Exclude draft text, prompt excerpts, transcripts, credentials and private paths. Skip the record if it cannot be made safe.
