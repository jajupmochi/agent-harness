> **语言：** [English](cc-plugins.md) | 中文

# Claude Code 插件
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

先用 `claude plugin list` 和交互界面 `/plugin` 查看启用状态、完整名称、来源和作用范围。用户级插件可能已覆盖当前项目。已有入口满足任务时可直接复用。详见 [Claude Code 插件管理](https://code.claude.com/docs/en/plugins/install)。

## 按任务查找

下列名称来自早期目录。使用前请核实当前登记、发布者和软件包内容。

| 任务 | 候选名称 | 检查事项 |
|---|---|---|
| 代码审查与开发 | `superpowers`、`code-review`、`code-simplifier`、`feature-dev`、`coderabbit`、`optibot`、`qodo-skills` | 会增加会话钩子、启动其他智能体、传输仓库数据或发布审查意见吗？ |
| 项目指引 | `claude-md-management`、`hookify`、`claude-code-setup`、`skill-creator`、`learning-output-style`、`remember` | 会改写指令或跨会话保留对话记录吗？ |
| Git 与外部服务 | `commit-commands`、`github`、`figma`、`cloudinary`、`microsoft-docs`、`sourcegraph` | 核实账号范围，以及读取时是否可能发布或写入。 |
| 浏览器与搜索 | `chrome-devtools-mcp`、`playwright`、`searchfit-seo` | 用独立环境测试页面，仅在用户提出要求时进行站点审计。 |
| 专项工作 | `mcp-server-dev`、`atomic-agents`、`data-engineering`、`migration-to-aws`、`huggingface-skills`、`product-tracking-skills` | 核对运行依赖、服务费用和上传目的地。 |
| 通知 | `pagerduty`、`circleback`、`telegram` | 发送前确认接收方和发送权限。 |

## 启用前

检查[来源](cc-marketplaces-and-skill-bundles.zh.md)、依赖和启动命令。用 `/hooks` 核对[钩子](https://code.claude.com/docs/en/hooks)，特别是会话启动、工具事件及 Stop。若要使用 `ralph-loop` 等循环工具，先在隔离项目中测试取消和有限轮数。仅要求审查时，不应额外发布、启动无人值守循环或持久修改配置。

已获安装授权时，选择满足需求的最小作用范围。记录原有状态，在新会话中确认能找到目标功能。安装成功提示本身不能证明账号可访问，也不能说明其他宿主中的行为。
