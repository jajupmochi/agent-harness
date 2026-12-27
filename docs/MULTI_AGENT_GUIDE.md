# Making a tool work across all agents (Claude Code · Codex · opencode)

> **Language:** English | [中文](MULTI_AGENT_GUIDE.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Task 12 documented two ways to share work across hosts. Generate configuration from one source, share hook logic where the host contracts match, and verify each host separately. See [the inventory](../INVENTORY.md) for the source versions.

## Pattern 1 — Config projection (one canonical source → generated per-agent config)

When a tool needs a per-agent *manifest / config file*, do NOT hand-maintain N copies. Declare it once in a
canonical source and **generate** each agent's native file with a projector.

- The canonical source for inventory and per-agent blocks is `adapters/manifest.source.json`.
  [Model selection](MODEL_ROUTING.md) stays with each host.
- Projectors: `adapters/claude.mjs`, `adapters/codex.mjs`, `adapters/opencode.mjs` — each a pure function
  `render(source) -> string`. `build.mjs` runs them; `build.mjs --check` is the CI drift gate;
  `adapters/test-projection.mjs` asserts byte-parity with the committed output.
- When adding a host, register its projector in `build.mjs` and the parity test. Use `node build.mjs --check` to check the generated files. This cannot establish what an installed host loaded.

## Pattern 2 — Shared logic + thin per-agent shims (for hooks / behavior)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The [review gate](../hooks/review-gate/README.md) shares local checks in [`core.sh`](../hooks/review-gate/scripts/core.sh). Each host determines which edits it can attribute and how it can respond.

- **Claude Code** uses [these events](../hooks/review-gate/settings.snippet.json). `track.sh` clears stale records on `UserPromptSubmit` and tracks `Write` and `Edit` on `PostToolUse`. `precommit.sh` guards publishing on `PreToolUse` for Bash. `gate.sh` runs local checks at `Stop`. Update the scripts together, including `review_session.sh`. Only explicit `block` or `feedback` mode requests an extra review turn.
- **Codex** uses [`hooks.json`](../hooks.json). [The shell adapter](../scripts/codex_review_gate.sh) calls [`codex_turn.py`](../hooks/review-gate/scripts/codex_turn.py). `PreToolUse` snapshots metadata before possible Bash writes in Git. `PostToolUse` attributes edits and can send one review reminder. `Stop` reports local lint or Git warnings. Review and trust all three registrations. A legacy Stop-only setup lacks edit tracking.
- **OpenCode** calls the core through its [idle handler](../.opencode/plugin/review-gate.js). The result is advisory.

Codex [Ruff](../scripts/codex_ruff_format_on_edit.sh) and [JSON](../scripts/codex_jq_validate_json.sh) checks run locally without downloads or file changes by default. If Ruff is missing, only Python syntax is checked. For authorized edits, set `--format` for formatting or `--fix` for safe fixes on the installed Ruff command.

A reminder cannot establish that a review took place. The default flow adds no model turn or mandatory Markdown report.

## Native-format bridges (map one artifact to each agent's discovery path)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

| Artifact | Claude Code | Codex | OpenCode |
|---|---|---|---|
| Skills | `bin/deploy-skills.mjs` previews links | `scripts/install-codex-local.js --dry-run` previews links and marketplace registration. Plugin activation is separate. | `bin/deploy-skills.mjs` previews links |
| Rules | Selected block in `CLAUDE.md` | Selected block in `AGENTS.md` | Explicit `instructions` paths in `opencode.json` |
| Hooks | `settings.json` and installed scripts | Render absolute commands from `hooks.json` and check `/hooks` | `.opencode/plugin/` |
| Model selection | Inherit host settings | Keep model and effort unset in role profiles | Keep provider and model unset |

Run the JavaScript commands with `node`. The link deployer writes with `--apply`. The Codex installer writes **unless** `--dry-run` is present. See [profile selection](CONSUMPTION.md) before updating an older managed block.

## Checklist — generalizing a new tool

1. Is it **config** (a file an agent reads) or **behavior** (a hook/action)?
   - Config → Pattern 1 (add to the canonical source; extend/add a projector).
   - Behavior → Pattern 2 (core + one shim per agent).
2. Share the checks. Test each host’s event handling, permissions and failure paths separately.
3. Check generated files byte for byte and add a test for the shared logic.
4. Preserve explicit settings, then use native inheritance. Check compatibility options offline when needed. <!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
5. Leave provider selection to the user.
6. Keep private data in unpublished local files. Use synthetic examples for tests.

## Status
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Run `npm run test:projection`, `npm run test:review-gate-core`, `bash scripts/test_codex_review_gate.sh` and `npm run test:opencode-review`. For a separate Codex host check, `npm run probe:hooks` exercises an isolated session with synthetic responses. Confirm active hooks and effective settings in each target installation.
