> **语言：** [English](PLUGIN_INSTALL.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# 配置 Claude Code

选定可信的本地来源，每项技能只选一种交付方式。同时使用插件和全套用户链接可能加载两份副本。实测版本及检查范围见[宿主审计](HOST_AUDIT.zh.md)。

## 本地仓库
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

在可信仓库根目录预演目标，只选择需要的操作。

```sh
node bin/install.js --dry-run
node bin/deploy-skills.mjs --agent claude
node bin/rule-activation.mjs --agent claude --profile adaptive --apply --dry-run
```

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. **只需要初始化技能。** [引导安装器](../bin/install.js)使用 `CLAUDE_CONFIG_DIR` 下的 `agent-harness` 仓库，配置目录默认为 `~/.claude`。去掉 `--dry-run` 后可能克隆源仓库并链接 `init-agent-config`。目标已存在且内容不同时需先检查。此命令与插件安装分开。
2. **需要全部登记技能。** [链接工具](../bin/deploy-skills.mjs)使用当前仓库。先在所选 Claude 配置下检查拟建链接。确认要使用全套技能且冲突已解决后，再加 `--apply`。若已有本地仓库，可用此方式避免另建副本。
3. **需要共享指令。** 备份现有文件并查看[所选配置](CONSUMPTION.zh.md)。需要写入托管块时才去掉最后一行的 `--dry-run`。保留严格模式和手动导入。

## 插件
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

本地支持时，用 `claude plugin validate --json .` 检查来源。核对[市场条目](../.claude-plugin/marketplace.json)和[插件清单](../.claude-plugin/plugin.json)。对于这份本地市场，`claude plugin marketplace add .` 登记来源，`claude plugin install agent-harness@agent-harness` 安装匹配条目。两者都会改配置，先检查是否已有同名来源。

新开会话检查实际可见的技能和命令。[项目初始化技能](../setup/init-agent-config/SKILL.md)位于常规插件技能目录之外。插件根目录的 `CLAUDE.md` 用于维护本仓库，目标项目指令需另查。宿主约定见[插件参考](https://code.claude.com/docs/en/plugins-reference)。

## 验证与回退
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

[钩子安装](../hooks/README.md#how-to-install-a-hook)是单独的操作。点名一个钩子，启用前检查其命令、配置位置及权限。分别验证登记状态和一个无副作用的匹配事件。不带参数的[同步命令](../commands/harness-sync.md)只预览本地状态。

撤回试用时，只停用本次启用的插件或钩子，只移除本次创建且仍指向预期目标的链接，只恢复改动过的指令块。保留后续编辑。新开会话确认原有行为已恢复。

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
Claude Code 2.1.358 的本地校验提示，包含 `bin/` 的插件可在命令行加载，无法按现有结构提交到 claude.ai。仓库根目录的 `CLAUDE.md` 供项目维护使用，不会作为插件用户的项目规则载入。
