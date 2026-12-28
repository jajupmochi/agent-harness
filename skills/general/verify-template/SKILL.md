---
name: verify-template
description: "Find project checks and reproduce CI locally for release readiness or a broad regression review."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# /verify

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Match the user's claim or requested suite to the project's CI and documented commands,
including on a clean checkout. A narrow issue may need only a targeted reproduction and a
near miss. For release readiness, include the required gates and identify any missing coverage.

Use these examples only when relevant. Inspect scripts first. Prefer an existing isolated
environment and installed dependencies. Avoid downloads, automatic fixes and runs against
live systems without authorization. Respect project-specific timeouts and costs.

## Default Python (uv + ruff + pytest)

```bash
uv run --offline --no-sync ruff check <SRC_DIRS>
uv run --offline --no-sync ruff format --check <SRC_DIRS>
uv run --offline --no-sync mypy <SRC_DIRS>  # if configured
uv run --offline --no-sync pytest -m "not slow and not download" -v  # a subset
```

Replace `<SRC_DIRS>` with the project's source dirs (e.g., `src/ tests/` or `<package-name>/ tests/ plugins/`).

## Default Node.js (TypeScript)

```bash
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/prettier --check .
./node_modules/.bin/eslint .       # if configured
./node_modules/.bin/vitest run     # or ./node_modules/.bin/jest
```

## Static site (HTML / CSS / JSON i18n)

```bash
# Validate JSON in a separate Bash step. Inspect each command's exit status.
(
  checked=0
  for f in locales/*.json data/*.json; do
    [ -f "$f" ] || continue
    jq -e -s 'length == 1' "$f" >/dev/null || { echo "Invalid: $f"; exit 1; }
    checked=$((checked + 1))
  done
  echo "Checked $checked JSON files"
  [ "$checked" -gt 0 ]
)

# i18n parity (if applicable)
python3 scripts/check_i18n_parity.py

# Optional: HTML validation
./node_modules/.bin/html-validate index*.html
```

## Notes for the agent

- Verify the command, revision, target, test count, skips, exit status and relevant output.
  No collected tests or a filtered subset cannot establish full coverage.
- If blocked, isolate the failed prerequisite. Continue independent checks where safe.
  Distinguish environmental failures from product defects. Respect a requested fail-fast run.
- If `ruff format --check` fails, identify affected files. Run a formatter only for an authorized
  repair, then review its diff and repeat the failed check.
- For research packages, a quick CPU test can precede full accelerator or dataset checks.
  State which conditions the result covers.

## Customization checklist

When using this template in a new project:

- [ ] Replace `<SRC_DIRS>` with the project's source directories
- [ ] Adjust pytest flags (markers, parallelism)
- [ ] Add or remove mypy step based on whether the project uses it
- [ ] Check whether `pre-commit run --all-files` rewrites files or installs dependencies before considering it
- [ ] Use only matching commands in a project-specific copy (e.g., Python checks for a Python project)
