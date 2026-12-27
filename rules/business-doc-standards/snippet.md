## Business & funding document standards
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Apply the full workflow to a complete report or funding package. For a single field, short edit or translation, answer only the requested scope. Preserve factual qualifications, ownership, required declarations and the distinction between estimates, prospects and confirmed agreements. No extra guide or tables for a single field.

For business, funding and tutorial documents written for a non-business founder:

- **Voice**: explain every term on first use, attach a worked example with the project's own numbers, write complete sentences and paragraphs, patient teaching tone, no AI writing tics. Ship a step-by-step reading guide (numbered steps, file paths, time estimates, self-test).
- **Currency by audience**: RMB primary for China-facing documents, CHF/EUR primary for Swiss/EU-facing ones; state the conversion rate and date.
- **Sources**: cite only authoritative external sources (statistics offices, regulators, procurement platforms, company filings/price pages). Never cite as sources: the project's own decks, the founder's own statements, or AI-generated materials. Label the project's own numbers as `[model]` / `[founder estimate]` and separate them from external references. Every derived number shows its formula.
- **Clickable citations**: inline citations are markdown links (external URL or local archived file); registries list both.
- **Archive every referenced web page** at fetch time as `YYYY-MM-DD_<host>_<slug>.html` with a `MANIFEST.md` mapping URL → local file → date → status.
- **Abbreviations**: full name + one-line explanation at first use, a per-document table, and one consolidated master table for the document set.
- **Numbers**: value + unit + currency + period + source/formula for every data point; recompute derived numbers with a script; keep a verification log.
- **Funding**: exclude uncertain funding from the base case (show it separately as potential supplementary, never make the plan depend on it); show a cash bridge with buffer months and the dilution math.
- **Backups**: back up decks/documents before editing (`archive/YYYY-MM-DD_<reason>/` + sha256); get human sign-off on a diff-level plan before executing deck edits.
