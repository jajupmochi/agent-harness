---
name: browser-session-hygiene
description: Close every browser tab the agent opened when the task ends, keep signed-in browsing read-only, and pick the right browser tool (chrome-devtools autoConnect vs Playwright) per task.
scope: personal
rationale: Browser automation runs inside the user's real, signed-in Chrome, where a stray click can send messages, submit forms, or buy things, and where dozens of agent tabs pile up. A short standing rule keeps sessions tidy and keeps the human in control of anything that changes state.
---

# browser-session-hygiene

> Tidy tabs, read-only signed-in browsing, deliberate tool choice.

## Master TOC

- [Rule](#rule)
- [When this triggers](#when-this-triggers)
- [Close-out procedure](#close-out-procedure)
- [Read-only boundary](#read-only-boundary)
- [Tool choice](#tool-choice)
- [Pre-flight](#pre-flight)
- [Override](#override)

## Rule

Three obligations whenever a browser tool is used:

1. **Close what you open.** Any tab or window the agent opened through a browser tool (the built-in `browser.*` tools, `chrome-devtools` MCP, Playwright MCP) is closed by the agent when the task ends.
2. **Signed-in browsing stays read-only.** When attached to the user's own signed-in browser, only navigate, read, and screenshot. Never click, type, send, post, purchase, or submit on the user's behalf.
3. **Pick the tool per job.** Logged-in sites → `chrome-devtools` MCP attached to the user's Chrome; isolated or scripted browsing → Playwright MCP with its own profile. If the intended browser is unavailable, say so instead of silently switching.

## When this triggers

- Any task that opens pages through a browser tool.
- Any read of a signed-in site (mail, LinkedIn, admin consoles, banks, internal dashboards).
- Before ending a turn in which a browser tool ran.

## Close-out procedure

1. List pages/tabs (`list_pages` / `browser.tabs.list`).
2. Identify the pages the agent opened (match URL and creation order against the session's own actions — never guess).
3. Close exactly those (`close_page` / `browser.tabs.close`).
4. Confirm with a second list call; if a page cannot be closed, say so in the final summary instead of leaving it silently.

Never close, navigate, or reposition the user's own tabs — even when they show the same URL the agent visited.

## Read-only boundary

A signed-in session is the user's authority, not the agent's. Reading is fine; acting is not. State-changing actions (send, submit, accept, delete, buy, connect, follow) are handed back to the user with the exact page and element identified, unless the user explicitly asked for that specific action in the current session.

## Tool choice

| Situation | Tool |
|---|---|
| Logged-in site; user's own cookies/session needed | `chrome-devtools` MCP with `--autoConnect` (attaches to the running Chrome via its DevToolsActivePort) |
| Clean-slate browsing, scripted flows, storage isolation | Playwright MCP with a dedicated `--user-data-dir` |
| Desktop-app review of local files/screenshots | built-in `browser.preview` (desktop app only) |

See `recommendations/opencode-browsers.md` for the verified OpenCode setup commands and failure modes.

## Pre-flight

- Confirm which browser the current session can actually reach (a CLI-only session cannot use the desktop app's built-in browser).
- Confirm the close-out tools exist (`close_page` / `browser.tabs.close`) before opening the first tab.
- Do not request credentials; never log in on the user's behalf.

## Override

The user may explicitly ask the agent to perform a state-changing action in their browser ("submit this form", "click send") — then act exactly on the named target and nothing else. The close-out obligation still applies.
