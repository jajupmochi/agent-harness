> **Language:** English | [中文](web-auditing.zh.md)

# Web auditing
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Start with one authorized URL or fixture and the question to answer. Use the [browser profile](opencode-browsers.md) appropriate to that page. Check which tools the host actually exposes. A browser connection alone does not guarantee access to Lighthouse.

| Question | Evidence to collect |
|---|---|
| What broke after a change? | Compare the same viewport, build and test data. Inspect console errors, failed requests and the affected element. |
| Has performance changed? | Use an existing Lighthouse or `@lhci/cli` configuration. Record versions, throttling, cache state and variation across repeated measurements. |
| Are there accessibility barriers? | Use the project’s `axe-core`, `pa11y` or `pa11y-ci` checks if present. Also try the keyboard path and inspect accessible names. |
| Is the markup valid? | Use the existing `html-validate` configuration. Report the failing element and rule. |

Prefer a pinned project command. Package runners can download software if a binary is missing. A wider crawl, external report upload or search engine optimization audit needs separate scope. Keep private URLs, cookies and request bodies out of shared evidence.
