# jq-validate-json

> `PostToolUse:Write|Edit` hook that blocks the next tool call if Claude wrote invalid JSON to selected paths.

## What it does

After Claude writes or edits a file matching the configured paths (default: `*/locales/*.json` and `*/data/*.json`), this hook runs `jq empty` to validate the JSON:

- If valid: hook is a no-op, edit proceeds
- If invalid: hook returns `decision: "block"` with the jq error message; Claude receives a system message and must fix the JSON before continuing

## Why

A single typo in `locales/en.json` can break a deployed static site (CORS-loaded JSON returns 500 or partial data). This hook catches the typo at edit time, before the next tool call piles on.

Sourced from `<personal-site>`'s i18n setup — the four `locales/{en,zh,fr,de}.json` files must remain valid AND have parity (parity is enforced separately by a git pre-commit hook).

## Install
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Preview `node bin/deploy-hooks.mjs --hook jq-validate-json --enable-new` from
the repository root. Follow the [installation steps](../README.md#how-to-install-a-hook)
if the default glob `*/locales/*.json|*/data/*.json` fits. For other layouts,
adapt that glob in a project copy of the snippet before registering it locally.

## Caveats

- Validates ONLY the configured globs — wider validation needs a wider glob
- Does NOT validate JSON5 / JSONC (with comments) — use a different validator (e.g., `json5` package)
- Performance: ~10–50 ms per JSON edit
- Does NOT enforce key parity across multiple locales (e.g., `en.json` vs `zh.json`) — that needs a separate pre-commit hook (`scripts/check_i18n_parity.py` pattern)

## Companion

For full i18n discipline, pair with:
- `.githooks/pre-commit` script that enforces key parity across `locales/*.json`
- `templates/personal-cite-static/` (P7) ships with both
