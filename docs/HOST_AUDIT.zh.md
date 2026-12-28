<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# 0.2.1 宿主审计

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
[能力分级与实测](CAPABILITY_GUIDE.zh.md)说明如何在直接执行、一句工具提示和具体检查步骤之间选择。保留用户偏好和必要审查。弱项按实际结果加强，工具故障单独诊断。

[English](HOST_AUDIT.md) · [安装与恢复](../USAGE.zh.md) · [前次实验](ADAPTIVE_RELEASE.zh.md)

2026 年 12 月 28 日核对了软件包与 Claude Code 插件 `0.2.1`，以及 Codex 适配器 `0.2.1+codex.20261228`。共享配置仍加载十段规则，保留用户在相应范围内的偏好和宿主选定的模型。确认安装、发现技能、实际调用、任务质量，需要分别取证。

## 本机检查

```sh
npm run --silent audit:local
npm run check:docs
npm run check:manifests
```

离线盘点需要 Python 3.11 及以上版本和 PyYAML。它统计个人技能、可见子目录与链接，以及 Codex 和 Claude 配置中声明的插件状态。配置根目录见[使用指南](../USAGE.zh.md)。跳过私人同步区、隐藏存储和内置技能目录。目录不存在、达到扫描限额或读取失败都会影响覆盖范围。输出不含正文、名称、路径或配置值。不会执行插件或下载更新。

先看 `summary`。两条记录可能指向同一文件，可能内容相同，也可能是不同宿主的适配入口。移除链接前要检查实际加载来源、相对路径、用途和内容。已启用的插件也可能只提供命令或钩子。缓存、登录账号和新启动的命令行进程可能看到不同的能力。文档检查覆盖可分发 Markdown 的站内链接与标题、成对的主要入口和版本号，排除私有状态及历史任务记录。外部页面和示例代码里的地址需另行核实。

## 核验结果与改动

| 范围 | 观察和使用建议 |
|---|---|
| Codex CLI 0.180.0 | 隔离环境中，链接与插件分别发现 24 和 25 项，同时打开会出现 49 个入口、23 个重名。每项选一个入口。[钩子信任](https://developers.openai.com/codex/hooks/)单独核实。安装器处理含特殊字符的路径，保留普通文件，强制模式也会跳过无法确认来源的钩子。注意查看跳过提示。 |
| Claude Code 2.1.358 | 市场与插件通过校验。使用方不会自动获得插件根目录的项目指令，应使用[技能](https://code.claude.com/docs/en/skills)或已核对的项目指令。引导安装器检查现有仓库与初始化目标，批量链接前先检查冲突。钩子安装保留自定义脚本，新增登记须指定具体对象。 |
| OpenCode 2.0.32 | 在临时环境等待已知样本出现后再判断空列表。同名时原生入口优先于共享入口，已有父技能的目录内仍可发现子技能。换版本后应重测[发现规则](https://opencode.ai/docs/skills/)，此结果只覆盖实测版本。 |
| 周期任务 | [Autopilot](../skills/general/autopilot/SKILL.md)将单次执行与日程分开。取消最低时长、暗中重试、权限绕过和自动重启。开启本机监测和单独授权 Claude 运行一次各有独立参数。已有外部定时器需另查。 |
| 模板和建议 | 项目模板保留已有文件，采用本地指令，缩小预览暴露范围，取消固定迭代次数。按需审阅[权限示例](../tooling/permissions-allowlist/README.md)和[工具目录](../recommendations/README.zh.md)。 |

## 验证与边界

用 [Claude Code](https://code.claude.com/docs/en/model-config) 指定 [Fable 5.2](https://platform.claude.com/docs/en/models/fable-5-2/overview) 和 `max`，集中复核 0.2.0 的四份公开源码。首次大范围调用超时，缩小输入后收到完整成功结果，随后命令行进程以 143 退出。复核指出旧脚本会因当前目录不同误判链接归属。我们在本机复现，并把有效相对链接和同前缀的相邻仓库加入[回归测试](../scripts/test_native_install.py)。仓库内的链接也可能是用户有意选择，因此保留全部不同目标及断链。这次模型复核只覆盖所给文件。

原生测试采用临时主目录、合成输入和本地应答，核对指令优先级、技能发现、编辑事件、权限继承和会话恢复。仅设置审查者角色无法消除写权限。握手成功可证明工具可列出，尚不能证明真实登录态浏览器操作正常。[Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) 分别提供用量统计与真实用户性能数据开关。[Playwright MCP](https://github.com/microsoft/playwright-mcp) 区分持久配置和临时隔离会话。

第三方记忆、自动续跑、语音和启动指令需要单独检查触发事件、数据去向、授权与停止条件。保持改动可回退。手改缓存可能在升级时丢失，应优先使用宿主支持的开关和核验过的版本。公开包不分发本机选择、用户对话或账号设置。

[学术编辑说明](../skills/doc-writing/references/academic-editing.md)保留了两个写作项目的来源和采纳范围。[评测说明](SEMANTIC_EVAL.zh.md)介绍十一道合成题和人工判断的边界。安装与回归检查无法单独证明写作质量、用量或推理表现改善，这些结论需要控制条件的配对实验。
