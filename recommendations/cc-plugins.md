> **Language:** English | [中文](cc-plugins.zh.md)

# Claude Code plugins
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Start with `claude plugin list` and the interactive `/plugin` view. Check the enabled state, exact name, marketplace and scope. An entry from a user account may already cover a project. Reuse it when it meets the task. See [Claude Code plugin management](https://code.claude.com/docs/en/plugins/install).

## Search by task

The names below come from earlier catalogs. Check the current listing, publisher and package contents before relying on a name.

| Task | Candidate names | What to check |
|---|---|---|
| Code review and development | `superpowers`, `code-review`, `code-simplifier`, `feature-dev`, `coderabbit`, `optibot`, `qodo-skills` | Does it add a session hook, start another agent, transfer repository data or post a review? |
| Project guidance | `claude-md-management`, `hookify`, `claude-code-setup`, `skill-creator`, `learning-output-style`, `remember` | Does it change instructions or retain transcripts across sessions? |
| Git and services | `commit-commands`, `github`, `figma`, `cloudinary`, `microsoft-docs`, `sourcegraph` | Check account scope and whether a read can trigger publishing or writes. |
| Browser and search | `chrome-devtools-mcp`, `playwright`, `searchfit-seo` | Use a separate profile for test pages. Run a site audit only when requested. |
| Specialized workflows | `mcp-server-dev`, `atomic-agents`, `data-engineering`, `migration-to-aws`, `huggingface-skills`, `product-tracking-skills` | Check runtime dependencies, service charges and upload destinations. |
| Notifications | `pagerduty`, `circleback`, `telegram` | Verify the recipient and authority to send before dispatch. |

## Before enabling a plugin

Inspect the [source](cc-marketplaces-and-skill-bundles.md), dependencies and startup commands. Check [hooks](https://code.claude.com/docs/en/hooks) in `/hooks`, especially session startup, tool events and Stop. For a loop such as `ralph-loop`, test cancellation and a finite iteration limit in an isolated project before use. A request for review alone leaves publishing, unattended loops and persistent configuration changes outside scope.

For an authorized installation, target the narrowest suitable scope. Record the previous state and confirm discovery in a fresh session. A successful install message alone says nothing about account access or the behavior of another host.
