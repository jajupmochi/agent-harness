> **Language:** English | [中文](README.zh.md)

# Recommendations
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Pick a tool for a specific gap. Start with the project’s current tools and lockfile. A context tag such as `always` means a topic may matter across projects. It grants no permission to install software, start services, edit settings, trust hooks or contact an account.

The [setup skill](../setup/init-agent-config/SKILL.md) uses existing tooling. Old references to P8 describe an earlier workflow. No automatic installation follows from a match. For an authorized change, check the publisher, exact version, scope, side effects and rollback first. Keep credentials and raw configuration out of reports.

## Find a guide

| Task | Start here |
|---|---|
| A Codex skill is missing or duplicated | [Discovery and marketplaces](codex-marketplaces.md) · [Plugins and hooks](codex-plugins.md) |
| Evaluate a Claude Code integration | [Plugins](cc-plugins.md) · [Marketplaces and skill bundles](cc-marketplaces-and-skill-bundles.md) |
| Check a browser or page | [OpenCode and browser connections](opencode-browsers.md) · [Web auditing](web-auditing.md) |
| Equip a terminal or review workflow | [Command line tools](cli-tools.md) · [Terminal interfaces](tui-for-agents.md) · [Coding assistants](ai-coding-tools.md) |
| Build or test a web project | [UI and design](js-ui-and-design.md) · [Animation and 3D](js-animation-and-3d.md) · [Build, test and style](js-build-test-style.md) · [State and data](js-state-data.md) |
| Produce assets or project documentation | [Images, video and PDF](image-video-pdf.md) · [Documentation](docs-tools.md) · [Reference projects](reference-projects.md) |
| Plan compute or automation | [GitHub Actions costs](github-actions-frugality.md) · [Cluster jobs](cluster-hpc.md) · [Research tooling](ml-research.md) · [Orchestra skills](orchestra-ml-skills.md) |

## Historical material

[Package inventory](reference/apt-packages.md), [editor extensions](reference/vscode-extensions.md) and [prompt examples](prompt-library/INDEX.md) record earlier choices. Confirm current availability and project requirements before reuse.

For changes, explain what problem the tool solves, when to skip it and how to check it. See [Contributing](../docs/CONTRIBUTING.md) and the [inventory source](../adapters/manifest.source.json).
