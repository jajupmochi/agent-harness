# OpenCode Browsers & Browser MCPs

> Browser access for OpenCode CLI sessions: the built-in (desktop-only) browser, the
> `chrome-devtools` MCP attached to the user's own Chrome, and Playwright MCP.
> **Verified 2026-09-22 on OpenCode v2.0.12 (Linux, Chrome 153).** Context: `opencode`.

## Master TOC

- [What works where (verified)](#what-works-where-verified)
- [chrome-devtools MCP → the user's own Chrome](#chrome-devtools-mcp--the-users-own-chrome)
- [Playwright MCP (managed browser)](#playwright-mcp-managed-browser)
- [Config shape as applied](#config-shape-as-applied)
- [Verified evidence](#verified-evidence)
- [Skip when](#skip-when)
- [Companion rule](#companion-rule)

## What works where (verified)

| Path | CLI session | Desktop app | Logged-in session |
|---|---|---|---|
| Built-in `browser.*` Code Mode tools | ❌ (`[browser.disconnected]`) | ✅ (attached to the session) | app's own profile |
| `chrome-devtools` MCP, `--autoConnect` | ✅ | ✅ | **the user's Chrome** |
| Playwright MCP | ✅ | ✅ | its own persistent profile |

The built-in namespace is attached by the desktop app through an internal RPC
(`experimental.browser`); a CLI-only session has no browser to attach, so the MCP route is
the supported way to get page automation + screenshots from the CLI.

## chrome-devtools MCP → the user's own Chrome

```sh
opencode mcp add chrome-devtools --global -- npx -y chrome-devtools-mcp@latest --autoConnect
```

- `--autoConnect` (Chrome **144+**) locates the running stable-channel Chrome through its
  `DevToolsActivePort` file and attaches to it — so the agent browses the **already signed-in**
  session (LinkedIn, mail, admin consoles) without copying cookies or profiles.
- One-time human step in that Chrome: open `chrome://inspect/#remote-debugging` and enable the
  local remote debugging server. Chrome will not open a debug port silently; check readiness with
  `cat ~/.config/google-chrome/DevToolsActivePort` (a port + a browser-UUID line appear once enabled).
- Chrome **136+** refuses `--remote-debugging-port` on the *default* profile; the
  `chrome://inspect` toggle is the supported escape hatch. Do not try `--user-data-dir` pointing at
  the default profile — the running instance already holds the lock.
- Failure mode when the toggle is off (seen 2026-09-22):
  `Could not connect to Chrome ... Could not find DevToolsActivePort for chrome at <profile>/DevToolsActivePort`.

## Playwright MCP (managed browser)

```sh
opencode mcp add playwright --global -- npx -y @playwright/mcp@latest \
  --browser chrome \
  --user-data-dir ~/.cache/playwright-mcp-profile \
  --viewport-size 1440x900 \
  --output-dir ~/.cache/playwright-mcp-output
```

- `--browser chrome` reuses the system Chrome (no extra browser download); `--user-data-dir` keeps
  a persistent profile so a login survives across sessions; `--output-dir` keeps auto-named
  snapshots/screenshots out of repositories.
- File writes are restricted to the output dir and the workspace; explicit absolute paths outside
  those roots are rejected (`File access denied: ... outside allowed roots`).

## Config shape as applied

`~/.config/opencode/opencode.json` (global; add `--global` to keep it out of single projects):

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "chrome-devtools": {
        "type": "local",
        "command": ["npx", "-y", "chrome-devtools-mcp@latest", "--autoConnect"]
      },
      "playwright": {
        "type": "local",
        "command": ["npx", "-y", "@playwright/mcp@latest", "--browser", "chrome",
                    "--user-data-dir", "~/.cache/playwright-mcp-profile",
                    "--viewport-size", "1440x900",
                    "--output-dir", "~/.cache/playwright-mcp-output"]
      }
    }
  }
}
```

New servers reach already-open sessions without a restart (observed 2026-09-22: the Code Mode
catalog refreshed in-session); `opencode mcp list` should show `✓ <name> connected`.

## Verified evidence

- `opencode mcp list` → `✓ chrome-devtools connected`, `✓ playwright connected`.
- chrome-devtools: attach to the signed-in Chrome → `new_page`, `navigate_page`, `take_snapshot`,
  `take_screenshot` all succeeded against a real logged-in site.
- Playwright: `browser_navigate` + 1440×900 `browser_take_screenshot` succeeded.
- Built-in browser from a CLI session: `[browser.disconnected] No desktop browser is connected to
  this session ...` (expected; desktop-only).

## Skip when

- No signed-in browsing is needed and a quick local render check suffices → the desktop app's
  built-in browser or a plain headless screenshot tool is lighter.
- The environment is a headless server with no Chrome and no display → use Playwright MCP with
  `--headless` (no interactive login) or skip browser tools entirely.

## Companion rule

`rules/browser-session-hygiene/` — close agent-opened tabs when the task ends, keep signed-in
browsing read-only, choose the tool per job.
