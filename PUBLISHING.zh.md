> **语言：** [English](PUBLISHING.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# 发布前检查

发布检查仅限本地操作。提交、打标签、推送、发布软件包、提交目录收录申请或更改安装，都要获得对应动作及目标的授权。对外说明状态前需核对实际渠道。以往的申请或本地清单无法证明当前可用。

## 确认候选版本
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. 记录目标、修订号、版本与上一个已知可用版本。检查分支、已暂存和未暂存的改动、未跟踪文件与可执行权限变化。
2. 对照[软件包元数据](package.json)、[源清单](adapters/manifest.source.json)与 [Claude 市场登记](.claude-plugin/marketplace.json)。本仓库的软件包和 Claude 插件目标版本为 `0.2.1`，Codex 为 `0.2.1+codex.20261228`。市场条目单独维护。
3. 只有获准改动源文件时，才更新对应来源并运行 `npm run build`。审查生成的 [Claude 清单](.claude-plugin/plugin.json)、[Codex 清单](.codex-plugin/plugin.json)和 [OpenCode 配置](opencode.json)，保留各渠道独立的版本体系。核对[功能清单](INVENTORY.zh.md)及受影响指南的中英文版本。

## 本地验证
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

使用隔离的临时仓库、设置与缓存，不带账号或个人历史。选择覆盖本次发布的检查，失败即停。

```sh
npm run check:manifests
npm run check:docs
npm run test:projection
npm run test:deploy-skills
npm run test:deploy-hooks
npm run test:instructions
npm run verify:codex
npm pack --dry-run --ignore-scripts --json
```

逐项检查包内文件，排查遗漏脚本和引用、意外链接、未审查的可执行文件、私人提示词、日志和凭据。对照[宿主实测](docs/HOST_AUDIT.zh.md)核实拟发布的结论，列明未测客户端、跳过项和缺失条件。打包预演无法预留注册名，也不能证明安装成功。

## 分渠道核验
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| 渠道 | 仅在授权范围内收集的证据 |
|---|---|
| Git 和项目发布页 | 核对仓库、目标修订号与标签。发布后记录远端修订号或发布链接。 |
| Claude Code | 比对市场源与插件版本，按 [Claude 设置](docs/PLUGIN_INSTALL.zh.md)在干净会话中核验发现情况。 |
| Codex | 核对实际列出的插件标识、安装和启用状态、技能来源与受信任事件处理器。[登记和启用](USAGE.zh.md#codex-本地激活)分开检查。 |
| OpenCode | 核对选定指令路径、所选事件适配程序与目标宿主的实际加载。 |
| 软件包注册表或收录目录 | 核对所有权、当前提交要求和具体产物。以渠道自身的确认结果为证，认证信息留在本地。 |

## 检查失败时
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

发布前发现问题，保留本地候选版本并报告失败命令与最小复现方式。已安装试用副本时，[只撤回本次试用的改动](USAGE.zh.md#回退)。若影响已发布版本，记录影响、上一个可用版本和恢复选项。变更远端状态前取得授权。不得重写历史或替换已发布产物来掩盖失败。

## 发布前核对历史与渠道
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

[旧版发布手册](https://github.com/jajupmochi/agent-harness/blob/79fb217919ab115140b83fef244882bd1cf765c2/PUBLISHING.zh.md)保留当时的渠道、操作示例及历史状态。对照当前提交核实以下事项。

| 渠道 | 保留的核对要点 |
|---|---|
| awesome-claude-code | 检查已有条目、关联的合并请求与收录要求，避免重复申请。 |
| Anthropic 插件市场 | 区分本地市场安装、提交申请和官方上架，分别保存可核验的依据。 |
| claudemarketplaces.com 与 buildwithclaude.com | 分别核实目录中的仓库链接与版本，无法从源码推断是否收录。 |
| npm | 运行 `npm pack --dry-run --ignore-scripts`，检查清单、私有文件排除和可执行入口，在临时目录验包。 |
| GitHub Topics | 逐项对照实际主题与插件功能，仓库主题更改需单独授权。 |

核对双语首页、使用示例和构建历程的删除差异。逐项解释获准移除的内容，保留此前的发布证据。运行 `npm run check:docs` 与 `npm run test:docs`，另行验证渲染和命令。
