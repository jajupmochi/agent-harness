> **语言：** [English](README.md) | 中文

# 工具选择指南
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

先确认项目已有工具和锁文件能否满足当前任务。`always` 之类的标签只表示某一主题可能适用于多个项目。安装软件、启动服务、修改设置、信任钩子或访问账号都需要在已获授权的范围内进行。

[初始化技能](../setup/init-agent-config/SKILL.md)优先使用现有工具。旧版 P8 指的是早期流程，匹配标签不会触发自动安装。执行已授权的变更前，核实发布者、具体版本、作用范围、可能影响和撤销方法。报告里不要放凭据或原始配置。

## 按任务选择

| 要解决的问题 | 建议先看 |
|---|---|
| Codex 技能缺失或重复 | [发现机制与市场](codex-marketplaces.zh.md) · [插件与钩子](codex-plugins.zh.md) |
| 评估 Claude Code 扩展 | [插件](cc-plugins.zh.md) · [市场与技能包](cc-marketplaces-and-skill-bundles.zh.md) |
| 检查浏览器或网页 | [OpenCode 与浏览器连接](opencode-browsers.zh.md) · [网页检查](web-auditing.zh.md) |
| 配置终端或代码审查 | [命令行工具](cli-tools.zh.md) · [终端界面](tui-for-agents.md) · [编程助手](ai-coding-tools.zh.md) |
| 开发或测试网页项目 | [界面与设计](js-ui-and-design.md) · [动画与 3D](js-animation-and-3d.md) · [构建、测试和样式](js-build-test-style.md) · [状态与数据](js-state-data.md) |
| 制作素材或项目文档 | [图片、视频和 PDF](image-video-pdf.md) · [文档工具](docs-tools.md) · [参考项目](reference-projects.md) |
| 规划算力或自动化 | [GitHub Actions 成本](github-actions-frugality.md) · [集群任务](cluster-hpc.zh.md) · [科研工具](ml-research.md) · [Orchestra 技能](orchestra-ml-skills.md) |

## 历史资料

[软件包清单](reference/apt-packages.md)、[编辑器扩展](reference/vscode-extensions.md)和[提示词示例](prompt-library/INDEX.md)记录了过去的选择。复用前请核对当前可用性和项目需求。

补充建议时，说明工具解决的问题、适合跳过的场景和验证方法。详见[贡献指南](../docs/CONTRIBUTING.md)和[清单来源](../adapters/manifest.source.json)。
