> **Language:** English | [中文](ONBOARD_PROMPT.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# Inspect a local installation

Paste this into a session with access to a trusted local checkout. The request authorizes a preview only. Use the [setup guide](../USAGE.md) to choose any later changes.

```text
Check agent-harness for the host I am using. Work only with my existing, trusted local checkout. If you cannot identify that copy, tell me what is missing.

Do not download, pull, update, install, remove, link or trust anything. Do not start another model, inspect conversation history or change settings. Keep personal paths, prompts and secrets out of shared output.

From the repository root, run only the preview for my host.
Codex          node scripts/install-codex-local.js --links-only --dry-run
Claude Code    node bin/deploy-skills.mjs --agent claude
OpenCode       node bin/deploy-skills.mjs --agent opencode

Tell me which sources are registered, which ones the current host can actually find, and what remains unverified. Flag duplicate names, conflicts, overrides or missing event registrations. Recommend one next step with a way to undo it. Stop after the report.
```

The [host audit](HOST_AUDIT.md) distinguishes discovery from actual invocation. An older session can keep earlier instructions.
