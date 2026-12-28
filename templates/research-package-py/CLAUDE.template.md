<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Master TOC

- [Project](#project)
- [Build & Run](#build--run)
- [Code Style](#code-style)
- [Architecture](#architecture)
- [Workflow](#workflow)

## Project

`<PROJECT_NAME>` — `<DESCRIPTION>`.

## Build & Run

```bash
# Setup (Python 3.12+, uv as package manager)
uv sync --python 3.12 --extra dev

# CLI (if exposed via [project.scripts])
<PROJECT_NAME> --help

# Tests
uv run pytest -m "not slow and not download" -v
uv run pytest -k 'test_name' -v   # single test

# Lint & format
uv run ruff check <PACKAGE_NAME>/ tests/
uv run ruff format --check <PACKAGE_NAME>/ tests/

# Type-check (if mypy configured)
uv run mypy <PACKAGE_NAME>/
```

For a one-shot CI gate run, use `/verify` (defined in `.claude/skills/verify/SKILL.md`).

## Code Style

- **Formatter**: `ruff format` — single quotes, line-length 88, target py312
- `from __future__ import annotations` in every module
- Google-style docstrings (Args, Returns, Raises)
- Type annotations on all public function signatures
- Imports: stdlib > third-party > local, each group separated by a blank line

See `pyproject.toml` `[tool.ruff]` for the canonical config.

## Architecture

`<DESCRIBE THE LAYER BOUNDARY OR KEY INVARIANT — replace with project specifics>`

Layer → directory map:

- `<PACKAGE_NAME>/` — main package
- `tests/` — pytest test suite
- `experiments/` — per-experiment configs + runners (separate from tests)
- `manifests/*.yaml` — data manifests (if applicable)

## Workflow

Prefer existing project conventions. Keep optional local imports explicit and check their resolved content in a fresh session. A plugin installation alone does not import these workflow rules. Distinguish source changes from permission changes and publication.
