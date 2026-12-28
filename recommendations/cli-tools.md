> **Language:** English | [中文](cli-tools.zh.md)

# Command line tools
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Check the project environment first. In a shell such as Bash, `command -v rg` shows how the shell resolves a command. Replace `rg` with the executable below. A resolved path does not establish that the tool is trustworthy or the version is compatible. Inspect the source and project lockfile before running it.

| Task | Candidate executables | When to skip |
|---|---|---|
| Search or inspect data | `rg`, `jq`, `fd` or `fdfind`, `bat`, `fzf` | Existing editor or shell tools already answer the question. |
| Review a change | `git`, `delta`, `lazygit`, `shellcheck` | Git’s own diff or the project’s existing lint check is sufficient. |
| Python development | `uv`, `ruff`, `mypy`, `pre-commit` | The project already manages its environment and checks differently. Installing a hook changes the checkout. |
| Research and documentation | `hf`, `gpustat`, `mkdocs` | The task needs neither the service, GPU nor site generator. |
| Remote or expensive operations | `gh`, `http`, `act`, `hyperfine` | A local inspection suffices. Requests, workflow containers and repeated commands can have side effects. |

Only add a dependency within the approved scope. Prefer a version compatible with the project and a reviewed installer. A missing executable alone does not authorize a system install, a package download, an account login or a change to shell startup files. See the [reference package list](reference/apt-packages.md).
