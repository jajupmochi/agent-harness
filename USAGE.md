> **Language:** English | [中文](USAGE.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# Set up one host

Use this guide from the root of a trusted local checkout. Start with a preview. For a single task, you can read [a skill](skills/README.md) directly without installing anything.

[Codex](#codex-local-activation) · [Claude Code](#claude-code) · [OpenCode](#opencode) · [Projects](#project-setup) · [Check](#check-an-installation) · [Undo](#rollback)

## Before you write
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. Check the checkout, current branch and local changes. Use `Node.js` 18 or later for the JavaScript tools. The offline adapter tests also use Git, Bash, Python 3 and PyYAML. Check the [host audit](docs/HOST_AUDIT.md) for the versions and limits of actual tests.
2. Select the host and scope. A project instruction, a user skill link, a plugin and an executable hook have different effects. Back up the files that would change and record existing link targets and enabled states privately.
3. Run only the relevant preview. If a target points elsewhere, an instruction is overridden, or a hook is already registered, inspect that difference before proceeding. Never force an install to clear a warning.

## Codex local activation
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Choose one skill source for a fresh setup. The two single-channel options leave existing channels, user instructions, hooks and role profiles alone.

| Scope | Preview | Effect after approval |
|---|---|---|
| User links | `node scripts/install-codex-local.js --links-only --dry-run` | Link 24 skills to this checkout. Future source edits can affect linked skills. |
| Local plugin | `node scripts/install-codex-local.js --plugin-only --dry-run` | Link this checkout as a plugin source and register it in the local marketplace. Check activation separately. |
| Full setup | `node scripts/install-codex-local.js --dry-run` | Request both channels, user instructions, hooks and four role profiles. Inspect each skip. |

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
**Removing `--dry-run` writes the selected changes.** `npm run install:codex` and `npm run activate:codex` invoke the full installer without a preview. The installer leaves `config.toml` alone. Keep explicit model settings. Review the [configuration example](codex/config.toml.example) separately.

By default, user links live under `~/.agents/skills/`. The plugin source link is `~/plugins/agent-harness` and the marketplace file is `~/.agents/plugins/marketplace.json`. `AGENT_HARNESS_HOME` redirects that base. `CODEX_HOME` selects the Codex instruction, hook and agent directory, normally `~/.codex/`. Setting only `CODEX_HOME` does not isolate user links. For tests, use a disposable home, both variables and separate caches.

After registration, inspect `codex plugin list --available --json`. Check the source, plugin ID, version, `installed` and `enabled`. If the selected entry still needs installing and that change is authorized, run `codex plugin add <pluginId>` with the exact listed ID. A plugin cache may contain an older copy. If an existing hook file has custom handlers or cannot be parsed, merge it manually. Even `--force` can skip it and can replace other settings or links. Open a fresh task and inspect `/skills` and `/hooks`. Trust only commands you have reviewed.

The plugin lists 25 skills and shares 23 names with user links. Both include `doc-writing`, `task-orchestrator`, `end-of-turn-marker` and `linux-freeze-triage`, which were missing from the 20-link installer. Only the link set includes `init-agent-config` for Claude projects. Only the plugin adds `agent-harness-general` and `claude-desktop-sessions`. In Codex, `autopilot`, `verify-visual` and `end-of-turn-marker` require explicit invocation.

## Claude Code
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Preview `node bin/deploy-skills.mjs --agent claude`. If all proposed links are wanted, add `--apply`. To use a plugin instead, follow the [Claude installation guide](docs/PLUGIN_INSTALL.md). Confirm that you can find the desired skill before invoking it. The [setup skill](setup/init-agent-config/SKILL.md) lives outside the ordinary plugin skill tree.

Preview a specific hook with `node bin/deploy-hooks.mjs --hook review-gate`. For existing registrations `--apply` fills missing scripts. To preview a new registration, name one hook and add `--enable-new`. Add `--apply` only after inspecting the commands and matchers. With a custom `CLAUDE_CONFIG_DIR`, avoid enabling `review-gate` or `task-ledger` because the installer rejects their hardcoded default paths. Do not assume a running session has reloaded anything.

## OpenCode
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Run `node bin/deploy-skills.mjs --agent opencode` and inspect the destinations under `XDG_CONFIG_HOME` or the default `~/.config`. Add `--apply` for authorized links. [`opencode.json`](opencode.json) lists project instruction paths. In a different project select only paths that resolve there. `node bin/rule-activation.mjs --agent opencode --check` checks the projection. Verify actual loading in the target host.

The [project idle handler](.opencode/plugin/review-gate.js) and [V2 server handler](adapters/opencode-v2/review-gate.mjs) use different events. Select the supported integration and avoid duplicate delivery. Keep trusted global code independent of the project being checked.

## Project setup
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. For a new Python package, preview [the research starter](templates/research-package-py/TEMPLATE_README.md). For a multilingual website, inspect [the static site starter](templates/personal-cite-static/TEMPLATE_README.md). Work in a scratch directory first. Fill only known values and choose the tests that exercise the project.
2. In an existing project, inspect its instructions, local configuration, hooks and untracked files. Ask [the Claude setup skill](setup/init-agent-config/SKILL.md) or [the Codex setup skill](skills/init-codex-config/SKILL.md) to propose a file list and diff. Keep manual settings and other hosts intact.
3. For shared preferences, [preview a managed block](docs/CONSUMPTION.md). Choose `adaptive` for direct authorized edits or `strict` for phase and edit approvals. Recheck project overrides and nested instructions after applying. Repeating setup should leave no unexpected changes.

## Check an installation
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

With Python 3.11 or later and PyYAML, `npm run --silent audit:local` reads user skill directories and summarizes enabled settings for Codex and Claude Code. It reports local metadata and link issues. It cannot show which source a session loaded or invoked. Verify one harmless example in a fresh session, such as requesting a single sentence edit and checking the chosen skill path, output and unexpected side effects.

| Symptom | Check |
|---|---|
| A skill is missing or outdated | Compare the resolved user link, plugin cache, current revision and invocation policy. A skipped target needs review. |
| An old preference returns | Compare the [selected profile](docs/CONSUMPTION.md), overrides and project files. Try a new thread alongside the resumed one. |
| An edit gets no review | Verify all [required events](docs/USER_GUIDE.md#review-gate), script locations, permissions and trust. A legacy Stop-only entry misses the edit. |
| A reviewer can write | Check the parent session’s permissions and external tools. Use the [read-only procedure](docs/MODEL_ROUTING.md#review-permissions). |

Use `npm run check:manifests` and `npm run check:docs` for source consistency. In a disposable checkout, `npm run verify:codex` exercises local adapters. The [host audit](docs/HOST_AUDIT.md) distinguishes file checks, synthetic events, runtime observations and untested behavior.

## Rollback
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. Compare the current configuration with your recorded changes. Disable only the plugin or hook you just enabled. Preserve registrations that already existed.
2. Remove a newly created link only if it still points to the expected source. Restore only the affected instruction block or settings entry. If someone has edited it since installation, merge those changes first.
3. Start a fresh session. Confirm the original paths, permissions and expected behavior. If a checkout update is needed later, review the incoming diff before changing a linked source. See [release checks](PUBLISHING.md) for publication.
