<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Template: research-package-py

> Python research package starter. Based on the patterns in `<research-pkg-A>` and `<research-pkg-C>` (uv + ruff + pytest, optional torch / data / logging extras, manifest-based data, CLI subcommands).

## What you get

| File | Purpose |
|---|---|
| `CLAUDE.template.md` | Project's `CLAUDE.md` skeleton with project-specific checks |
| `README.template.md` | Project README skeleton |
| `pyproject.template.toml` | uv + ruff + mypy + pytest config with research-specific extras (torch, data, logging) |
| `.gitignore` | Standard Python ignores + research-specific (artifacts/, checkpoints/, wandb/, ray_results/) |
| `.claude/settings.template.json` | PostToolUse:Write\|Edit hook running `uv run ruff format` + `ruff check --fix` |
| `.claude/skills/verify/SKILL.md` | Project-specific `/verify` — runs ruff + mypy + pytest |

## Placeholders to replace

After copying:

| Placeholder | Replace with |
|---|---|
| `<PROJECT_NAME>` | Project's name (e.g., `my-research-pkg`) |
| `<PACKAGE_NAME>` | Python module name (e.g., `my_research_pkg`) |
| `<DESCRIPTION>` | One-line description |
| `<AUTHOR_NAME>` | Your name |
| `<AUTHOR_EMAIL>` | Your email |

## Try the starter

Work in an empty staging directory. Remove the `.template` component from selected file names. Replace only the intended fields, check for unresolved placeholders and review all links. Retain the project's license. Keep hook examples inactive until the exact commands and paths have been reviewed. A project with existing settings requires a per-entry merge.

Create the package and tests directories. Review the project metadata and the optional development dependencies. Once dependency installation is authorized, use `uv sync --extra dev` in the staging project. Inspect the resulting lockfile and run the checks in the verification skill. Formatting and automatic fixes modify source.
