> **Language:** English | [中文](MODEL_ROUTING.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# Model choice and reviewer permissions
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

See the [host audit](HOST_AUDIT.md) for the tested client versions. The checks below separate offline configuration from permission enforcement.

> Keep the user's model, provider and effort settings. Run sensitive reviews in a read-only parent session.

## Master TOC

- [Default behavior](#default-behavior)
- [Offline checks](#offline-checks)
- [Review permissions](#review-permissions)

## Default behavior

The distributed profiles leave model and effort unset. [Codex](https://learn.chatgpt.com/docs/agent-configuration/subagents) gives profile settings precedence over explicit spawn arguments. Without profile pins, Codex uses explicit arguments, then agent defaults, then the parent. Selecting another model can change the default effort. [Claude Code](https://code.claude.com/docs/en/sub-agents) also has native inheritance and account controls. [OpenCode](https://opencode.ai/docs/models/) applies its own defaults and availability rules. The generated project file omits both `model` and `small_model`. Check the effective provider and price before authorizing a run.

Existing personal settings stay in place. Compare installed profiles with [the four source profiles](../codex/agents/). Keep intentional overrides. To opt into inheritance, remove only unwanted model and effort assignments after backing up the installed files, then start a fresh session. The [example](../codex/config.toml.example) uses the current thread limit key. Avoid copying the old alias alongside it. No multi-agent feature switch is needed.

## Offline checks

Run `node scripts/resolve_model.mjs codex verify --json`. The default is `{"source":"host","model":null,"effort":null}`. A blank line from a single field query means omit that argument, including the flag. Use `--effort` to query effort. Check the exit status before using stdout. This helper never makes a model request or edits host configuration.

To check explicit choices, supply `--model ID` and optionally `--set-effort LEVEL` with `--capabilities FILE`. Build that private JSON file from the active provider's allowed models and supported effort levels. This synthetic example describes two models on one provider.

```json
{"agent":"codex","provider":"local","inherit":true,"currentModel":"chosen","models":{"chosen":["medium"],"basic":["low"]}}
```

An empty array permits a model with no effort argument. For OpenCode use provider qualified IDs. Never include secrets. The helper trusts this snapshot, which can become stale. A bundled catalog cannot prove account access.

Only when the host cannot inherit, set `inherit` to `false` in that snapshot. Copy [the tier map](../adapters/models.config.json) privately and set, for example, `agents.codex.mid` to `{"provider":"local","model":"basic","effort":"low"}`. Supply the copy with `--config FILE`. Explicit choices win. Missing routes, unavailable models, provider conflicts and unsupported effort values fail with a diagnostic. Verify the selection in the host before use. Run `npm run test:models` for offline regression tests.

## Review permissions

[Codex subagents inherit parent permissions](https://learn.chatgpt.com/docs/agent-configuration/subagents#approvals-and-sandbox-controls). A profile's no-edit instruction describes expected behavior. For enforced local isolation, use a separate parent with `codex --sandbox read-only --ask-for-approval never` and disable external tools that can write. Leave normal secret handling, SSH restrictions and review gates enabled.

On Linux with Python 3.11+ and Codex CLI 0.180.0, run `python3 scripts/test_codex_reviewer.py` separately. It requires loopback sockets and a working Codex sandbox. Temporary homes contain no account credentials. A local response fixture supplies a spawn request and a shell command. The CLI loads the repository reviewer and performs the real file operations. The same probe must read its input in both cases, write a disposable file with a writable parent and encounter an operating system denial with a read-only parent. It also checks the requested model and effort on both threads. This checks permission enforcement and routing, without measuring model compliance, service access or billing.
