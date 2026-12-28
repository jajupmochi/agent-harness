---
name: feature-audit-template
template-for: systematic audit of all features for gaps and missing adaptations
min-capability: low
last-updated: 2026-12-28
template-version: 2
version-history:
  - version: 2
    date: 2026-12-28
    author: codex/gpt-6
    changes: Check actual host discovery and evidence for each relevant capability
  - version: 1
    date: 2026-07-08
    author: codex/deepseek-v3
    changes: Initial template for comprehensive feature auditing
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# feature-audit-template

## RESEARCH phase

For a focused question inspect the relevant component directly. For a complete review:

1. Start with `adapters/manifest.source.json` and each supported host's generated entries.
   Cross-check the working tree using `rg --files --hidden skills setup rules hooks scripts templates`.
   Include nested sources, wrappers, hooks (including `hooks.json`), scripts, templates and setup.
   Classify references, disabled entries and private helpers separately from active capabilities.
2. For each component, check the job it helps with, where the host already succeeds unaided,
   what evidence would justify a hint or a guided fallback, and any unnecessary constraints.
   Compare Claude Code, Codex and OpenCode where applicable. Check tool availability, permission
   and actual discovery separately from invocation and output quality.
3. Exercise a realistic match and a near miss with synthetic data. Compare unaided, light guidance
   and assisted results under matched host, model, effort, version and budget where available.
   For a model without vision, distinguish programmatic assertions from visual evidence.
   Record missing measurements as unknown. Include untested surfaces and version drift.

## AUDIT MATRIX

Example rows show what to test. Fill cells from current evidence, including the host version
and whether explicit invocation is required. Keep results in the requested format.

| Feature | Claude Code | Codex | OpenCode | What to verify | Status |
|---|---|---|---|---|---|
| code-verifier | source | wrapper | resolved source | skipped tests vs real execution | untested |
| research-critic | source | wrapper | resolved source | unsupported claim vs plain copy edit | untested |
| verify-visual | rendered view | explicit request | host tools | non-vision limits and actual render | untested |
| review-gate | hook events | hooks.json events | event adapter if present | unauthorized publication vs local status | untested |
| ... | ... | ... | ... | ... | ... |

## Common gaps found

1. Skill has Claude source but no Codex wrapper
2. Codex wrapper exists but has no frontmatter (not discoverable)
3. The actual invocation policy differs from the intended scope. Check explicit-only behavior in the host.
4. Codex hook script missing for Claude hook equivalent
5. Claude tool name (Write|Edit|Bash) not mapped to Codex equivalent
6. Visual feature assumes model vision capability

## GENERATE recommendations

For each gap, weigh keeping, simplifying, limiting to explicit use, replacing or adding a capability. Prioritize blocking issues (P0), important gaps (P1) and optional improvements (P2). Verify the chosen response against both cases.
