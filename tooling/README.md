<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Tooling Preferences

> The author's opinionated toolchain choices, with **agent-executable bootstrap commands**. Each subfolder gives a "why this over alternatives" + drop-in template configs.

## Master TOC

- [How to use](#how-to-use)
- [Tooling index](#tooling-index)
- [Adding a new tooling category](#adding-a-new-tooling-category)

## How to use

Use project tooling first. Review versions and permissions before selecting individual examples. Preserve local settings and credentials.

## Tooling index

| Folder | Context | What it gives you |
|---|---|---|
| [python-uv-ruff/](python-uv-ruff/README.md) | `research-pkg` | Python toolchain: `uv` (pkg mgr) + `ruff` (lint+format). Drop-in `pyproject.template.toml` with extras pattern, ruff config, pytest config |
| [node-nvm/](node-nvm/README.md) | `ui-project`, `electron-or-desktop` | Select a project runtime and reproducible command source |
| [permissions-allowlist/](permissions-allowlist/README.md) | optional | Review narrow version probes and keep existing permission boundaries |

## Adding a new tooling category

See [`docs/CONTRIBUTING.md`](../docs/CONTRIBUTING.md) §"Adding tooling". Each tooling subfolder contains:

- `README.md` — what it is, when to choose it over alternatives, install commands with provenance
- Template config files (`pyproject.template.toml`, `package.template.json`, etc.) using `<PROJECT_NAME>` and similar placeholders
- (Optional) a `bootstrap.sh` for one-shot setup
