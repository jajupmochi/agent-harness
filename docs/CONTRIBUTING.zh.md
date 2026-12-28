> **语言：** [English](CONTRIBUTING.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# 贡献指南

先查[功能清单](../INVENTORY.zh.md)，确认已有模块和具体缺口。先定义一个应当使用改动的任务、一个应当跳过的任务，以及哪些证据能说明发生了回归。测试使用合成数据。

[规则](#添加规则) · [技能](#添加技能) · [钩子](#添加钩子) · [其他材料](#其他材料) · [验证](#验证)

## 添加规则
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. 在 `rules/<name>/RULE.md` 写明触发条件、例外和理由。`snippet.md` 只放可复用的短指令。命名和范围参考[规则索引](../rules/README.md)。
2. 在[源清单](../adapters/manifest.source.json)的 `inventory.rules` 登记目录。登记后可按需选用。
3. 只有要把片段纳入 OpenCode、Claude Code 和 Codex 共享默认配置时才加入 `opencode.instructions`。测试[配置选择](CONSUMPTION.zh.md)、显式严格模式、本地覆盖和不相关的简短任务。

## 添加技能
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

`SKILL.md` 保持简短。目录名与 YAML 中的 `name` 要一致。`description` 同时写清适用与不适用的情形。脚本及参考资料放在源文件旁。通过链接访问时，先找到实际位置再解析引用。

需要分发时更新 `inventory.skills`。检查 `skills/general/` 下的来源是否需要 Claude 顶层入口和 `codex.skillWrappers` 映射。若 Codex 只允许显式调用，在 `agents/openai.yaml` 中把 `policy.allow_implicit_invocation` 设为布尔值 `false`。逐渠道验证元数据与交付。[仓库维护工具](../.agents/skills/)不进入分发清单。

## 添加钩子
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

在 `hooks/<name>/README.md` 写明宿主、事件、匹配条件、输入、权限、输出与失败行为。测试覆盖匹配事件、相似但不应匹配的事件、输入缺失、执行失败与重复事件。核对无关文件及原有命令保持不变。

共享部署方案登记在 `inventory.hooks`。Claude Code 需审查 `settings.snippet.json`，只安装选定命令。Codex 单独渲染[钩子模板](../hooks.json)。从其他工作目录测试。OpenCode 事件适配见[跨宿主指南](MULTI_AGENT_GUIDE.zh.md)。

## 其他材料
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| 改动 | 存放位置 | 检查内容 |
|---|---|---|
| 推荐 | [推荐清单](../recommendations/README.md) | 来源、范围、许可证、费用与限制。采用前重新核实时效性信息。 |
| 工具链 | [工具链](../tooling/README.md) | 现有项目约定、先决条件及会写文件的命令。 |
| 模板 | [模板](../templates/README.md) | 在临时目录实例化。核对变量替换、测试以及对已有文件重复运行的结果。 |

同步更新对应清单列表、模块索引与中英文功能清单。面向读者的新指南成对提供 `NAME.md` 和 `NAME.zh.md`，用相对路径互链。机器指令、模块元数据和历史报告保留原有格式。私人路径、账号标识和真实会话内容不要进入公开材料。

## 验证
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

在隔离副本中使用临时主目录与缓存。变更清单时先运行 `npm run build` 并审查生成差异，再运行 `npm run check:manifests`、`npm run check:docs` 和 `npm run test:projection`。按功能补充对应检查。

| 功能 | 本地检查 |
|---|---|
| 规则 | `npm run test:rule-activation` 与 `npm run test:instructions` |
| 技能 | `python3 scripts/test_skill_metadata.py`、`npm run test:deploy-skills` 与 `npm run test:codex-install` |
| 钩子 | `npm run test:deploy-hooks`、钩子自身的测试，改动 Codex 时另跑 `npm run verify:codex` |

查看差异时也要检查新增和未跟踪文件。单列未验证路径。[宿主审计](HOST_AUDIT.zh.md)说明了探针能证明什么。获准发布时按[发布检查](../PUBLISHING.zh.md)执行。准备改动不代表已获准提交、上传或安装。

## 保留文档内容
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

先列明旧版的章节、图表、使用示例、链接与历史记录。更新开头和目录时保留仍有效的正文。同步核对双语版本，原位置修正过时操作，并记录实质删除的明确授权。审阅时对照暂存差异，核验原有锚点、实际渲染和示例结果。

[本地提交钩子](../README.zh.md#提交规范)检查暂存区中的双语首页、使用指南和源清单。它能发现缺图、缺表项、使用示例丢失和历史改写。`npm run check:docs` 同时检查工作区的链接和结构。`npm run test:docs` 包含删减反例。钩子是本机可选设置，已安装的副本需在审阅新版本后单独更新。仅凭结构检查无法判断事实是否正确。
