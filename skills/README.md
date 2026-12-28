<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Skills

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
> On-demand instructions for Claude Code, Codex and OpenCode. See the [host guide](../docs/MULTI_AGENT_GUIDE.md) for discovery and verification.

## Master TOC

- [How to use](#how-to-use)
- [Skill index](#skill-index)
- [Adding a new skill](#adding-a-new-skill)

## How to use
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

1. Run `npm run --silent audit:local` for an aggregate [local inventory](../docs/HOST_AUDIT.md). Preview the Claude Code and OpenCode links with `node bin/deploy-skills.mjs`. Use `--apply` after reviewing targets. Conflicting destinations block the batch. Keep each existing link until its purpose is known.
2. Preview Codex with `node scripts/install-codex-local.js --dry-run`. Omitting `--dry-run` writes changes. Choose `--links-only` or `--plugin-only` for a single channel. Marketplace registration and plugin activation are separate steps.
3. Check the resolved skill in the host. In the table, “auto” means eligible for selection. Slash commands are host specific. Codex requires an explicit request for `verify-visual`, `autopilot` and `end-of-turn-marker`.

## Skill index
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The 23 skills below and [`init-agent-config`](../setup/init-agent-config/SKILL.md) make up the [24 registered skills](../adapters/manifest.source.json). The [Codex plugin](../.codex-plugin/plugin.json) lists 25 directories, with 23 names shared by both Codex channels. The four maintenance skills under `.agents/skills/` are for this repository only.

| Skill | Bucket | Trigger | Purpose |
|---|---|---|---|
| [`verify-template`](general/verify-template/SKILL.md) | general | `/verify` | Run CI gates locally (ruff + mypy + pytest); customize body per project |
| [`preview-template`](general/preview-template/SKILL.md) | general | `/preview` | Start local dev server; customize per project type |
| [`long-running-tasks`](general/long-running-tasks/SKILL.md) | general | auto / `/long-running-tasks` | Decision tree for handling long-running operations (background subagent vs Monitor vs explicit timeout) |
| [`verify-visual`](general/verify-visual/SKILL.md) | general | explicit in Codex | Compare rendered output with a reference and report visible differences. |
| [`privacy-redact`](general/privacy-redact/SKILL.md) | general | `/privacy-redact <file>` | Scan a file for usernames, absolute paths, secrets, project codenames; redact with placeholders |
| [`code-verifier`](general/code-verifier/SKILL.md) | general | auto / `/code-verifier` | Optional deeper checks for a disputed or consequential "tests pass" / "code works" / "results show X" claim — detects FAKE-RUN patterns (hardcoded results, `assert True`, mocks-only tests, etc.) |
| [`research-critic`](general/research-critic/SKILL.md) | general | research judgments | Check methods, comparisons and the evidence behind a conclusion. Skip routine copy editing. |
| [`system-cleanup`](general/system-cleanup/SKILL.md) | general | auto / `/system-cleanup` | Diagnose a full Linux disk then give a prioritized, risk-tagged cleanup (safe user-level deletions + sudo items for the user); covers VS Code WebStorage bloat, old kernels, snap/journal/apt/docker, NTFS data-disk write failures. Ships `cleanup.sh`. |
| [`autoresearch-toolfinder`](general/autoresearch-toolfinder/SKILL.md) | general | auto / `/autoresearch-toolfinder` | Find the right autoresearch / research-agent tool from a local cached index of two awesome-autoresearch lists (alvinreal + yibie) when available. `query.py` returns only the matching few (never loads the whole catalog into context); optional weekly systemd refresh + SHA-based upstream update tracking |
| [`figma-design-fetch`](figma-design-fetch/SKILL.md) | general | by requested Figma outcome / `/figma-fetch <node-url>` | Read a single property, extract assets or implement. Optional full Figma→code path via the official MCP includes OAuth connect, pre-fetch design lint, 5-step flow (extract → map to design-system tokens → implement → visual self-check gate → report), gitignored `.design-imports/`; ships `scripts/visual-diff.mjs` (pixelmatch objective gate) + the 6 tested gotchas |
| [`figma-authoring-constraints`](figma-authoring-constraints/SKILL.md) | general | auto (designer asks / empty variables / pixel-snapshot output) | The 20 Figma-side authoring constraints (variables/tokens, auto layout, components/variants, naming, Dev Mode/Code Connect, no raster placeholders) that make a design cleanly code-able — the design half of the figma-design-fetch pipeline |
| [`linux-freeze-triage`](general/linux-freeze-triage/SKILL.md) | general | auto / `/linux-freeze-triage` | Find the real cause of a Linux freeze/black-screen by evidence (rule out sleep, NVIDIA driver kernel/userspace mismatch from auto-upgrades, OOM, PCIe link, DPMS hang); bundles a near-zero-cost watchdog + read-only diagnostic battery |
| [`autopilot`](general/autopilot/SKILL.md) | general | explicit in Codex | Coordinate authorized background work. |
| [`doc-writing`](doc-writing/SKILL.md) | general | on demand | Write project documents, proposals and papers. Preserve meaning when editing. Load the [academic guide](doc-writing/references/academic-editing.md) for substantive academic work. |
| [`task-orchestrator`](task-orchestrator/SKILL.md) | general | on demand | Plan work with dependencies, substantial risk or a handoff between sessions. |
| [`task-relationship-analysis`](task-relationship-analysis/SKILL.md) | general | shared dependencies or conflicts | Order dependent work. Even three or more independent edits need no matrix. Use the optional script for a requested matrix or many overlapping dependencies. |
| [`memory-flywheel`](memory-flywheel/SKILL.md) | general | on demand | Recall decisions or save a short approved handoff. |
| [`prompt-library`](prompt-library/SKILL.md) | general | on demand | Reuse sanitized prompts. Import private history only on explicit request. |
| [`agent-update-watcher`](agent-update-watcher/SKILL.md) | general | auto / `/agent-update-watcher` | Track the agent ecosystem (new or updated CLIs, plugins, skills) without constant polling. Checks a declared source list only after a minimum interval, then reports only what changed against the recorded version |
| [`tui-installer`](tui-installer/SKILL.md) | general | `/tui-installer` | Install, or only plan, the terminal stack for driving several coding agents on Ubuntu (zellij + claude-squad + lazygit + delta). Dry-run by default; `--apply` asks per tool. Companion to [`recommendations/tui-for-agents.md`](../recommendations/tui-for-agents.md) |
| [`agent-config-adapter`](agent-config-adapter/SKILL.md) | general | auto / `/agent-config-adapter` | Adapt an agent configuration or plugin to another agent or model route — Claude Code, Codex, Gemini, Cursor, local models, or a non-native backend such as DeepSeek |
| [`init-codex-config`](init-codex-config/SKILL.md) | general | `/init-codex-config` | Scaffold or migrate a project to use agent-harness from Codex through `AGENTS.md`, `.codex/hooks.json`, and `.agents/skills`, leaving the original Claude setup untouched |
| [`end-of-turn-marker`](end-of-turn-marker/SKILL.md) | general | explicit in Codex | Add a requested [status marker](../rules/end-of-turn-marker/RULE.md) when the output format permits. |

Future buckets (populated in P7 with templates):

- `research-pkg/` — skills for Python research packages (`new-adapter`, `new-experiment`, …)
- `static-site/` — skills for static personal sites (`new-round`, `deploy-round`, `i18n-sync`)

## Adding a new skill

See [`docs/CONTRIBUTING.md`](../docs/CONTRIBUTING.md) §"Adding a skill".

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
For [capability guidance](../docs/CAPABILITY_GUIDE.md), match the tool to the outcome. Use a template only for the needed steps. Diagnose disk space or freezes before considering any changes. Separate authority is needed for disk repair, watchdogs, timers, persistent memory, terminal installs and publishing. A handoff or background worker is optional.
