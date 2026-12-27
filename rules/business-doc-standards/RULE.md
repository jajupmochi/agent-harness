---
name: business-doc-standards
description: Quality bar for founder-facing business / funding / tutorial documents — understandable to a non-business reader, audience-appropriate currency, verified external sources only with inline clickable citations, archived web references with capture dates, abbreviation full names, reproducible numbers, and a step-by-step reading guide.
scope: personal
rationale: Funding materials are read by two very different audiences. The founder (often a technical first-time entrepreneur) must be able to understand and defend every number, while judges and investors will challenge sources, currency and method. One consolidated standard prevents the recurring failure modes seen in real pitch rounds: unexplained jargon, self-referential sources, dead links, unverifiable numbers, and documents nobody knows how to read.
---

# business-doc-standards
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Apply the full workflow to a complete report or funding package. For a single field, short edit or translation, answer only the requested scope. Preserve factual qualifications, ownership, required declarations and the distinction between estimates, prospects and confirmed agreements. No extra guide or tables for a single field.

> Consolidated requirements for business, funding and tutorial documents written for this user.
> Derived from the LIULIAN funding session (2026-09-22) where each item below came from a concrete failure.

## Master TOC

- [Audience and voice](#audience-and-voice)
- [Currency by audience](#currency-by-audience)
- [Sources: what may be cited](#sources-what-may-be-cited)
- [Citations must be clickable](#citations-must-be-clickable)
- [Back up every referenced web page](#back-up-every-referenced-web-page)
- [Abbreviations](#abbreviations)
- [Numbers and verification](#numbers-and-verification)
- [Funding narratives](#funding-narratives)
- [Deliver a reading guide](#deliver-a-reading-guide)
- [Backups before editing deliverables](#backups-before-editing-deliverables)
- [Checklist](#checklist)

## Audience and voice

- The founder is the primary reader. Assume **zero business background** for business-model, market, pricing and finance content.
- Write like a textbook: explain every term when it first appears, attach a concrete worked example (prefer the project's own numbers), use complete sentences and paragraphs instead of compressed fragments, and keep a patient teaching tone without filler.
- No AI writing tics (see the `writing-style` rule): no em-dashes, no "not X but Y" constructions, no filler emphasis.
- Keep rigorous tabular/analytical sections rigorous; the plain-language layer sits around them, not instead of them.

## Currency by audience

- China-facing documents (Chinese language, Chinese juries, Chinese competitions): **RMB (人民币) primary**, CHF/EUR in parentheses.
- Switzerland/EU-facing documents: **CHF or EUR primary**, RMB in parentheses where relevant.
- State the conversion rate and its date in the document; if another document in the set uses a different rate, note the difference.

## Sources: what may be cited

- **Only authoritative external sources**: official statistics offices, regulators, government procurement platforms (simap.ch, TED, ccgp.gov.cn), company financial disclosures and official price pages, peer-reviewed or industry benchmark reports with named publishers.
- **Never cite as a source**: the project's own decks/one-pagers, the founder's own statements or estimates, or AI-generated materials (AI advice documents, AI cost models, AI evaluations). These may appear only as *subject documents* under criticism, never as grounding for facts.
- Numbers that are the project's own (revenue forecasts, pricing decisions, model outputs) are labelled as such: `[model]`, `[founder estimate]`, `[our calculation]` — and clearly separated from external references in the source registry.
- Every derived number states its **formula** and the external inputs with their own citations.

## Citations must be clickable

- Inline citations are markdown links that open directly: either the external URL or the local archived file.
- Source registries list both: the external URL (clickable) and the local backup (clickable).
- Local files use relative markdown links so they work from the document's own folder.

## Back up every referenced web page

- Every cited or referenced web page is archived locally at fetch time.
- File name carries the **capture date**: `YYYY-MM-DD_<host>_<slug>.html` (extension matched to content type: `.pdf`, `.xml`, `.json` as applicable).
- Maintain a `MANIFEST.md` mapping URL → local file, with fetch date and status for every entry (including failures, so gaps are visible).
- Cite the backup, not only the live URL: live pages change or disappear.

## Abbreviations

- Every English abbreviation gets its **full name plus a one-line explanation in the document language** at first use.
- Each document carries its own compact abbreviation table; the document set carries one consolidated master table.
- Institution names are verified online when expanded (do not guess a German/French official name).

## Numbers and verification

- Every data point: value + unit + currency + period + source (inline) or formula.
- Recompute derived numbers with a script or spreadsheet whose formulas are visible; a separate verification pass re-runs the计算 and records findings.
- Keep a verification log: what was checked, by what method, and what was corrected.

## Funding narratives

- Uncertain funding (pending applications, unconfirmed grants) is **excluded from the base-case model**. Show it separately as potential supplementary funding with its maximum amount; never let the plan depend on it, and do not editorialize about its likelihood.
- Show a cash bridge: opening cash + raised + non-dilutive + operating cash flow through the runway, and state the buffer in months.
- State dilution and valuation implications when presenting a raise (post-money = raise ÷ dilution).

## Deliver a reading guide

- Every multi-document deliverable ships a **step-by-step reading guide** for the founder: numbered steps (what to do, which file, which section, how long, what "done" looks like), a self-test, and a short emergency path.
- State the reading path in the final chat summary as well.

## Backups before editing deliverables

- Back up any deck/document before editing it, into an `archive/YYYY-MM-DD_<reason>/` folder next to the original, with a sha256 list.
- Human review before executing deck edits: present the diff-level plan, get confirmation, then edit, then verify with rendered output.

## Checklist

1. Would a non-business reader understand every paragraph?
2. Every number: source or formula — and the source is external and authoritative?
3. Every citation clickable, and every web page archived with the capture date in its filename?
4. Abbreviations expanded at first use, with a per-document table and a master table?
5. Currency matches the audience; rate and date stated?
6. Uncertain funding excluded from the base case, shown as upside?
7. Cash bridge and buffer months visible?
8. Reading guide delivered with numbered steps and file paths?
9. Backups with checksums before edits, and human sign-off before applying them?
