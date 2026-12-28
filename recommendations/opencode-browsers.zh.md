> **语言：** [English](opencode-browsers.md) | 中文

# 在 OpenCode 中检查浏览器
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

根据当前会话可用工具选择浏览器。只有在获准连接相关服务的环境中，才用 `opencode mcp list` 查看模型上下文协议（MCP）服务。配置中出现的服务可能仍处于断开状态。参见 [OpenCode MCP 配置](https://opencode.ai/docs/mcp-servers/)。

| 任务 | 选择 | 边界 |
|---|---|---|
| 测试公开页面或本地样例 | [Playwright MCP](https://github.com/microsoft/playwright-mcp) 的隔离环境，例如 `--isolated` | 避免导入登录凭证、解锁其他配置或让多个客户端共用持久资料。 |
| 查看已授权且需要现有登录的页面 | 已获准的 [Chrome DevTools 连接](https://github.com/ChromeDevTools/chrome-devtools-mcp)，只开放所需工具 | 保持只读，不改变用户已有标签页。提交和购买由用户操作。 |
| 桌面浏览器断开 | 核实宿主支持和当前连接 | 任务允许时才尝试可用的隔离浏览器。不要因此开放调试端口或替换用户配置。 |

获准测试后，另开标签页，核对一个已知元素并记录结果。结束时只关闭自己打开的标签页。不要分享凭据、调试地址、私密页面内容或含敏感信息的截图。

## 复现条件

优先复用已审查的本地版本和锁文件。检查重复登记，以及启动时可能下载代码的启动器。调整时使用获准的独立配置，保留托管插件缓存原样。

- 2026-09-22，Linux 上的 OpenCode 2.0.12 命令行会话显示桌面浏览器未连接。当时 Chrome DevTools 可以检查页面，Playwright 可以截取 1440 × 900 的截图，运行中的会话也发现了新增服务。其他版本可能需要重开会话。
- 2026-12-28 的本地检查发现 `@playwright/mcp` 0.0.88 和 `chrome-devtools-mcp` 1.10.1。入口脚本通过语法检查，已记录的完整性字段与本地锁文件元数据一致。本次检查未验证软件包来源，也没有启动浏览器。版本应按项目自己的验证结果选择。

测量方法见[网页检查](web-auditing.zh.md)。
