> **语言：** [English](README.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# agent-harness

可以单独用一项技能，也可以为项目写入指令，或在编辑后做本地检查。先选一个宿主，预演会改动哪些设置。

| 想做的事 | 从这里开始 |
|---|---|
| 不改配置，先试一项技能 | 阅读[技能索引](skills/README.md)，选一项，用虚构示例试做。 |
| 配置一个宿主 | [Codex](USAGE.zh.md#codex-本地激活) · [Claude Code](USAGE.zh.md#claude-code) · [OpenCode](USAGE.zh.md#opencode) |
| 检查已有安装 | [核查本地配置](USAGE.zh.md#检查现有安装)，或使用[只读提示词](docs/ONBOARD_PROMPT.zh.md)。 |
| 了解哪些结论有实测依据 | [宿主审计](docs/HOST_AUDIT.zh.md) · [评测方法](docs/SEMANTIC_EVAL.zh.md) |
| 维护本仓库 | [贡献指南](docs/CONTRIBUTING.zh.md) · [发布检查](PUBLISHING.zh.md) |

## 快速开始
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

准备好 `Node.js`，在可信仓库的根目录运行对应宿主的那一行。三条命令都只做预演。

```sh
node scripts/install-codex-local.js --links-only --dry-run
node bin/deploy-skills.mjs --agent claude
node bin/deploy-skills.mjs --agent opencode
```

写入前先看目标和冲突。**Codex 命令省略 `--dry-run` 就会写入。** 另两条命令加 `--apply` 才会写入。技能、托管指令和钩子可分别配置，详见[使用与回退说明](USAGE.zh.md)。

## Claude Code 插件安装
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

如选用插件渠道且尚未建立此市场，可在支持[一步安装](https://code.claude.com/docs/en/plugins/install)的 Claude Code 中执行以下命令。它会修改配置。已通过本地链接提供相同技能时跳过此步。

```text
/plugin install agent-harness --marketplace jajupmochi/agent-harness
```

## 默认行为
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Codex 的 24 个用户链接和 25 个插件入口有 23 个同名。新安装可按[用法说明](USAGE.zh.md#codex-本地激活)只选一个来源。若两者同时出现，请核对实际加载的技能路径。

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
默认审查不追加模型对话。本地检查能提醒你可能存在的问题，但检查通过无法证明有人审查过代码。参见[审查事件及范围](docs/USER_GUIDE.zh.md#review-gate)。

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
默认配置允许直接完成已授权且可逆的工作。需要逐阶段、逐次编辑确认时，可选择[严格模式](docs/CONSUMPTION.zh.md)。[模型选择和审查权限](docs/MODEL_ROUTING.zh.md)沿用宿主设置。给角色取名“审查员”不能让可写会话变为只读。

`npm run --silent audit:local` 需要 Python 3.11 或更高版本与 PyYAML。它读取用户技能目录，汇总 Codex 和 Claude Code 的启用配置，报告元数据和链接问题。它无法判断某次会话实际加载或调用了哪个来源。

## 深入了解
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

[功能清单](INVENTORY.zh.md)列出已登记的规则、技能、钩子和模板。技能找不到、审查意外触发或偏好未更新时，请查[用户指南](docs/USER_GUIDE.zh.md)。适配工具请看[跨宿主指南](docs/MULTI_AGENT_GUIDE.zh.md)。

源码中的软件包和 Claude 插件版本为 `0.2.1`，Codex 为 `0.2.1+codex.20261228`。已安装版本可能不同。参见[许可证](LICENSE)。

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
此前的结果保留在 [0.2.0 版本记录](docs/ADAPTIVE_RELEASE.zh.md)和[初次审计](docs/strategy/AUDIT_REPORT_2026-12-27.zh.md)。
