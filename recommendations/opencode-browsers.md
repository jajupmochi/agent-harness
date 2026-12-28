> **Language:** English | [中文](opencode-browsers.zh.md)

# Browser checks in OpenCode
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use the current tool list to choose a browser. Check available Model Context Protocol (MCP) servers with `opencode mcp list` only in an environment where contacting those services is authorized. A server listed in configuration may be disconnected. See [OpenCode MCP configuration](https://opencode.ai/docs/mcp-servers/).

| Task | Choice | Boundary |
|---|---|---|
| Test a public page or local fixture | An isolated [Playwright MCP](https://github.com/microsoft/playwright-mcp) profile such as `--isolated` | Avoid importing cookies, unlocking another profile or sharing a persistent profile between clients. |
| Inspect an authorized page that requires an existing login | An approved [Chrome DevTools connection](https://github.com/ChromeDevTools/chrome-devtools-mcp) with only the required tools | Keep the session read only. Do not change the user’s tabs. Leave submissions and purchases to the user. |
| A desktop browser is disconnected | Check host support and the active connection | Try an available isolated browser only if the task permits it. Do not expose a debugging port or replace the user’s configuration as a workaround. |

For an authorized test, open a dedicated tab, verify a known element and record the result. Close only the tabs you opened. Do not share credentials, debugging endpoints, private page data or screenshots containing sensitive content.

## Reproducibility

Reuse reviewed local versions and lockfiles. Check for duplicate registrations and package launchers that download code at startup. Use a separate approved configuration for changes. Leave managed plugin caches intact.

- On 2026-09-22, OpenCode 2.0.12 on Linux reported a disconnected desktop browser from the CLI. In that setup Chrome DevTools could inspect a page and Playwright captured a 1440 × 900 screenshot. The running session discovered new servers. Other versions may need a fresh session.
- On 2026-12-28, a local check found `@playwright/mcp` 0.0.88 and `chrome-devtools-mcp` 1.10.1. The entry scripts passed syntax checks and the recorded integrity values matched the local lock metadata. This check did not establish package origin or launch a browser. Choose versions according to the project’s own verification.

See [web auditing](web-auditing.md) for measurement guidance.
