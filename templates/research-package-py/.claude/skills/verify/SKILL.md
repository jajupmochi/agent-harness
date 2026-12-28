---
name: verify
description: Run the relevant Python checks for the research package and report untested assumptions.
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Verify the research package

Read the project configuration and use the prepared environment. For a focused fix start with the smallest failing test. Before release, check the applicable package and tests.

```sh
uv run --no-sync ruff check <PACKAGE_NAME>/ tests/
uv run --no-sync ruff format --check <PACKAGE_NAME>/ tests/
uv run --no-sync mypy <PACKAGE_NAME>/
uv run --no-sync pytest -m "not slow and not download" -v
```

Report failing checks and omitted slow or data-dependent tests separately. Keep verification read-only with respect to source. Check experimental conclusions against the actual inputs, methods and outputs. A passing test does not validate a scientific conclusion.
