> **Language:** English | [中文](README.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# agent-harness

Use a skill for a specific task, keep project instructions close to the code, or add local checks after edits. Pick one host and preview the changes first.

| I want to… | Start here |
|---|---|
| Try a skill without changing settings | [Read a skill](skills/README.md) and follow its instructions on a synthetic example. |
| Set up one host | [Codex](USAGE.md#codex-local-activation) · [Claude Code](USAGE.md#claude-code) · [OpenCode](USAGE.md#opencode) |
| Check an existing installation | [Audit the local setup](USAGE.md#check-an-installation) or use the [read-only prompt](docs/ONBOARD_PROMPT.md). |
| See what was actually verified | [Host audit](docs/HOST_AUDIT.md) · [Evaluation method](docs/SEMANTIC_EVAL.md) |
| Change this repository | [Contribution guide](docs/CONTRIBUTING.md) · [Release checks](PUBLISHING.md) |

## Quick start
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

From a trusted checkout with `Node.js`, run the line for your host. Each command previews only that host.

```sh
node scripts/install-codex-local.js --links-only --dry-run
node bin/deploy-skills.mjs --agent claude
node bin/deploy-skills.mjs --agent opencode
```

Inspect the proposed targets and conflicts before writing. **Codex writes if you omit `--dry-run`.** The other two commands write only with `--apply`. Skills, managed instructions and hooks can be configured separately. See the [setup and rollback guide](USAGE.md).

## Claude Code plugin
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

If you chose the plugin channel and have not registered the marketplace, use this [one-step installation](https://code.claude.com/docs/en/plugins/install) in a compatible Claude Code session. It changes settings. Skip it when local links already deliver the same skills.

```text
/plugin install agent-harness --marketplace jajupmochi/agent-harness
```

## What to expect
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The 24 Codex user links and 25 plugin entries share 23 names. On a fresh installation, [choose one channel](USAGE.md#codex-local-activation). Check the actual skill path when both appear.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Default review does not start a new conversation turn. A local warning can identify a problem, but a clean check cannot certify that someone reviewed the code. [Check event coverage](docs/USER_GUIDE.md#review-gate).

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
The default profile allows authorized, reversible work. Select [strict checkpoints](docs/CONSUMPTION.md) when you need phase and edit approvals. [Model and reviewer settings](docs/MODEL_ROUTING.md) follow host permissions. A role name cannot make a writable session read-only.

With Python 3.11 or later and PyYAML, `npm run --silent audit:local` performs a read-only check of user skill directories and summarizes enabled settings for Codex and Claude Code. It reports local metadata and link issues. It cannot show which source a session loaded or invoked.

## More detail
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The [inventory](INVENTORY.md) maps the registered rules, skills, hooks and templates. The [user guide](docs/USER_GUIDE.md) explains how to check a missing skill, unexpected review or stale preference. See [host integration](docs/MULTI_AGENT_GUIDE.md) to adapt a tool.

Source versions are `0.2.1` for the package and Claude plugin and `0.2.1+codex.20261228` for Codex. Installed versions may differ. [License](LICENSE).

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Earlier evidence is in the [0.2.0 release notes](docs/ADAPTIVE_RELEASE.md) and [initial audit](docs/strategy/AUDIT_REPORT_2026-12-27.md).
