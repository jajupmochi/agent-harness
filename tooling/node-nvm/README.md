<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Node.js projects

Use the runtime and package manager the project already declares. Read `.nvmrc`, `engines`, `packageManager` and the lockfile first. Check `node --version` and the selected manager's version. The Harness package declares its own minimum in [package.json](../../package.json). An MCP server can require a newer runtime.

If nvm is already installed and the project has a reviewed `.nvmrc`, `nvm use` switches the current shell. Consult [nvm](https://github.com/nvm-sh/nvm) and [supported Node releases](https://nodejs.org/en/about/previous-releases) before a new installation. Preserve shell startup files and the global default unless asked to change them.

Prefer an existing project script or a pinned local binary. A package runner may download and execute dependencies. For a reviewed npm lockfile, a clean disposable checkout and authorized dependency setup, `npm ci --ignore-scripts` avoids lifecycle scripts. Some projects require a separate reviewed build. Verify the actual command in isolation before adding it to an agent's startup.
