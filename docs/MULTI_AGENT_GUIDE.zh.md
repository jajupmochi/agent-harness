> **语言：** [English](MULTI_AGENT_GUIDE.md) | 中文
# 让同一工具适配 Claude Code、Codex 和 OpenCode
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

参见[宿主审计](HOST_AUDIT.zh.md)了解当前覆盖。分别检查本地配置、技能发现、事件送达与模型行为。

```mermaid
flowchart LR
  A[源清单] --> B[宿主配置文件]
  C[共用检查逻辑] --> D[宿主事件处理]
  B --> E[核对本地配置和信任]
  D --> E
  E --> F[在隔离会话里验证]
```

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

任务 12 总结了两种跨宿主复用方式。从同一份源清单生成各宿主的配置，在宿主接口允许时共用钩子逻辑，再分别验证。源码版本见[功能清单](../INVENTORY.zh.md)。

## 方式一　从统一来源生成各宿主的配置

工具需要不同宿主的清单或配置时，将定义放在一处，再按宿主生成原生文件。

- `adapters/manifest.source.json` 保存功能目录与各宿主的配置。[模型选择](MODEL_ROUTING.zh.md)由宿主负责。
- `adapters/claude.mjs`、`adapters/codex.mjs`、`adapters/opencode.mjs` 各提供一个纯函数 `render(source) -> string`。`build.mjs` 运行这些函数，`build.mjs --check` 检查生成文件有无偏差，`adapters/test-projection.mjs` 逐字节核对已提交的结果。
- 新增宿主时，将生成器接入 `build.mjs` 和一致性测试。`node build.mjs --check` 能核对生成文件，实际加载情况需另查。

## 方式二　共用检查逻辑，分别处理宿主事件

[审查钩子](../hooks/review-gate/README.md)在 [`core.sh`](../hooks/review-gate/scripts/core.sh) 中共用本地检查。各宿主分别确定哪些编辑属于当前轮次，以及如何提示用户。

- **Claude Code** 使用[这组事件](../hooks/review-gate/settings.snippet.json)。`track.sh` 在 `UserPromptSubmit` 清除过期记录，在 `PostToolUse` 跟踪 `Write` 和 `Edit`。`precommit.sh` 在 Bash 的 `PreToolUse` 检查发布权限。`gate.sh` 在 `Stop` 本地检查。升级时连同 `review_session.sh` 一起更新。只有显式选择 `block` 或 `feedback` 模式才会请求额外一轮审查。
- **Codex** 使用 [`hooks.json`](../hooks.json)。[适配脚本](../scripts/codex_review_gate.sh)调用 [`codex_turn.py`](../hooks/review-gate/scripts/codex_turn.py)。`PreToolUse` 在 Git 仓库内可能写文件的 Bash 命令前记录元数据。`PostToolUse` 识别本轮修改并至多提醒审查一次。`Stop` 报告本地静态检查或 Git 风险。需检查并信任这三个事件。只注册 Stop 的旧配置缺少编辑跟踪。
- **OpenCode** 可选处理 `session.idle` 的[项目空闲事件适配程序](../.opencode/plugin/review-gate.js)，或处理 `session.execution.succeeded` 的 [V2 服务端适配程序](../adapters/opencode-v2/review-gate.mjs)。先核对目标宿主支持哪种接口，再启用审查过的一种。两者都只作提示。

Codex 的 [Ruff](../scripts/codex_ruff_format_on_edit.sh) 与 [JSON](../scripts/codex_jq_validate_json.sh) 检查默认只在本地运行，不下载工具，也不改写文件。缺少 Ruff 时仅检查 Python 语法。获准改写后，在安装的 Ruff 命令中显式加 `--format` 启用格式化，或加 `--fix` 启用安全修复。

提醒本身不能证明审查已完成。默认流程不增加模型回合，也不强制生成 Markdown 报告。

## 各宿主的原生入口

| 功能 | Claude Code | Codex | OpenCode |
|---|---|---|---|
| 技能 | `node bin/deploy-skills.mjs --agent claude` | `node scripts/install-codex-local.js --dry-run` | `node bin/deploy-skills.mjs --agent opencode` |
| 规则 | `CLAUDE.md` 中的选定指令块 | `AGENTS.md` 中的选定指令块 | `opencode.json` 的 `instructions` 明列路径 |
| 钩子 | `settings.json` 和审查过的脚本 | 从 `hooks.json` 生成绝对命令路径，检查 `/hooks` | 选用项目或 V2 适配程序 |
| 模型选择 | 继承宿主设置 | 角色配置不指定模型和推理强度 | 不指定提供商和模型 |

以上三个技能命令只做预演。链接工具加 `--apply` 才写入，Codex 安装器省略 `--dry-run` 就会写入。更改已有安装前，检查[宿主路径和冲突](../USAGE.zh.md)以及[配置选择](CONSUMPTION.zh.md)。

## 新工具接入清单

1. 确定工具提供的是配置还是行为。
   - 配置按方式一接入源清单与生成器。
   - 行为按方式二接入共享检查与各宿主的适配层。
2. 共用检查逻辑。分别测试每个宿主的事件处理、权限和失败路径。
3. 逐字节核对生成文件，为共享逻辑补充测试。
4. 保留显式设置，缺省时继承宿主选择。需要时离线检查兼容选项。
5. 服务提供商由用户选择。
6. 私人数据保存在不发布的本地文件中，测试使用合成示例。

## 验证状态

依次运行 `npm run test:projection`、`npm run test:review-gate-core`、`bash scripts/test_codex_review_gate.sh`、`npm run test:opencode-review` 和 `npm run test:opencode-v2`。另可用 `npm run probe:hooks` 在隔离会话中用合成响应检查 Codex 宿主。实际启用的钩子和配置需逐个在目标环境核对。
