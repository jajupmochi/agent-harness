> **Language:** English | [中文](codex-plugins.zh.md)

# Choosing a Codex plugin
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Choose the smallest capability that solves the task. Check the current session before installing another copy. On CLI 0.180.0, use [discovery checks](codex-marketplaces.md) for plugins and `codex mcp list` for configured Model Context Protocol (MCP) servers. Review the output locally. Server arguments can include sensitive settings.

| Symptom | Check | Action |
|---|---|---|
| Two skills seem identical | Compare the full name and publisher. `skill-creator` and `skill-creator:skill-creator` can come from separate providers. | Select one for the task. Keep the other intact until ownership is clear. |
| An installed plugin has no visible skill | Check its manifest and the actual session tools. It might contribute a connector, hook or another host’s command. | Check host compatibility before reinstalling. |
| A connector and an MCP server both offer GitHub access | Compare the account and repository scope. Listing a connector cannot prove access. | Use one authorized connection for the requested read. Keep writes, comment posting and publication within explicit scope. |
| A browser tool is present | Check whether it attaches to a signed-in profile or starts a separate one. | Prefer [isolated checks](opencode-browsers.md) for public pages and test fixtures. |

## Check automatic behavior separately

A local inspection on 2026-12-28 compared Codex CLI 0.180.0 registrations and package metadata with a live tool list. It used no model requests or authenticated service tests. These are examples from specific builds. Check the installed manifest and `/hooks` again after updates.

- **Superpowers 7.0.2** contained broad conversation startup language. The inspected Codex manifest had no startup hook. A skill description alone cannot establish automatic execution.
- **Remember 0.43.1** exposed lifecycle hooks including prompt and tool events. Check what is read, retained and shared across projects before enabling them. Registration alone cannot demonstrate a data transfer.
- **Ralph Loop 1.0.1** had a Stop hook that could read project state and request another turn. A missing owner or unlimited iterations can cross session or cost boundaries. Leave it inactive unless a bounded loop is requested and its session ownership, iteration cap, stop conditions and cancellation have been tested with disposable data. Keep file contents out of automatic continuation prompts. See [Codex hook semantics](https://learn.chatgpt.com/docs/hooks#stop).

Review hooks independently of the skills you want. Confirm the executable, inputs, network access, side effects and scope before trusting one.
