## Browser session hygiene

- **Close what you open.** Tabs/windows opened through any browser tool (built-in browser, `chrome-devtools` MCP, Playwright MCP) are closed when the task ends; never close or navigate the user's own tabs.
- **Signed-in browsing stays read-only.** When attached to the user's signed-in browser, only navigate, read, and screenshot; never click, type, send, or submit on the user's behalf — hand state-changing actions back to the user.
- **Pick the tool per job.** Logged-in sites → `chrome-devtools` MCP attached to the user's Chrome (`--autoConnect`); isolated or scripted browsing → Playwright MCP with its own profile. If the intended browser is unavailable, say so instead of silently switching.
