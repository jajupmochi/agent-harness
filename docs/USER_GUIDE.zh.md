> **语言：** [English](USER_GUIDE.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# agent-harness 用户指南

> 第一次使用请看[单个宿主的设置与回退](../USAGE.zh.md)。排查现有安装时，先核对[宿主审计](HOST_AUDIT.zh.md)的测试范围，再检查实际选用的副本。

[规则](#规则) · [技能](#技能) · [审查事件](#review-gate) · [仓库工具](#仓库工具) · [旧版本记录](#验证记录)

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
> 文末的部署观察和测试数量属于旧环境。当前版本以[功能清单](../INVENTORY.zh.md)为准。

## 先读这一节：注册、部署、真正触发
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

`npm run --silent audit:local` 需要 Python 3.11 或更高版本与 PyYAML。它读取用户技能目录，汇总 Codex 和 Claude Code 的启用配置，报告元数据和链接问题。它无法判断某次会话实际加载或调用了哪个来源。

```mermaid
flowchart LR
    A["源清单登记"] --> B["宿主可见"]
    B --> C["本次选用"]
    C --> D["在目标输入上执行"]
    D --> E["核验结果"]
```

| 状态 | 含义 | 在哪里查 |
|---|---|---|
| 已注册 | 它的路径出现在那份生成所有 agent manifest 的规范清单里。仅凭这一点，运行时什么都不会发生。 | [`adapters/manifest.source.json`](../adapters/manifest.source.json) |
| 已部署 | 文件已经躺在 agent 真正会去读的目录里。 | `~/.claude/skills/`、`~/.claude/hooks/`、`~/.claude/settings.json` |
| 真正触发 | 有东西让它在真实的一轮对话中跑起来。 | 一个 hook 事件、你输入的斜杠命令，或者模型自己决定用它 |

**核对宿主实际读到了什么。** [Claude 清单生成器](../adapters/claude.mjs)不生成 `rules` 加载器。Claude Code 与 Codex 分别使用 `CLAUDE.md`、`AGENTS.md` 中选定的指令。OpenCode 按 `opencode.json` 明列的路径加载。宿主能找到技能，模型仍可能没有调用。验证结论时，查看实际运行的命令和读取的文件。

## 每项能力靠什么运行
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

已登记的钩子可能尚未启用、未获信任、未匹配事件，或仅作提示。能否阻断由宿主和配置决定。

| 状态 | 含义 |
|---|---|
| `enforced` | 条件满足时，宿主或受信任的钩子阻止指定动作。 |
| `advisory` | 模型读到的文本，或它可以调用的工具。它跑不跑取决于模型自己的选择，或者你亲手输入命令。 |
| `incomplete` | 东西发出来了，但完成它所描述的工作还缺一块，所以它自己做不完那件事。 |

总览如下，细节在后面各节。

| 领域 | 源清单 | 核查方式 |
|---|---|---|
| [规则](#规则) | 32 项注册规则，默认共用 10 段 | 查看所选配置和实际生效的项目指令。 |
| [技能](#技能) | 注册 24 项 | 核对来源路径与调用策略。 |
| [钩子](#钩子) | 注册 8 项，另有 Claude 专用的 Stop 覆盖项 | 检查事件匹配、脚本与信任状态。 |
| [斜杠命令](#斜杠命令) | 2 条 Claude 命令 | 检查已启用的插件。 |
| [仓库工具](#仓库工具) | 下文列出部分命令 | 核对命令退出码和输出。 |
| [模板与工具链](#模板工具链推荐清单scaffold) | 3 个模板、3 组工具链、22 项推荐 | 按项目选用。 |

[审查提醒](#review-gate)和阻断检查作用不同，都不能证明审查已完成。

## 如何选择工作流程
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### 1. 两种设计模式
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

可选的[设计模式规则](../rules/design-modes/RULE.md)按风险确定验证范围。原型和生产迁移都要实际验证。只有选择会影响工作时才需澄清模式。可通过[配置预演](CONSUMPTION.zh.md)查看包含的规则。

### 2. 上下文优化
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[先给结论](../rules/output-brevity/RULE.md)，[复用可靠上下文](../rules/no-reread-files/RULE.md)，证据变化时再核对相关细节。需要回顾决定时再读[项目记忆](../skills/memory-flywheel/SKILL.md)。用 `npm run test:instructions` 检查指令传递。单看文件大小无法判断宿主在一轮中实际带入了什么。

### 3. 跨 session 信息
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[`mem.py`](../skills/memory-flywheel/scripts/mem.py)可找回获准保存的项目决定。交接获授权后，用 `Decision:`、`Evidence:`、`Change:` 或 `Next:` 标记简短摘要。排除提示词原文、回答和敏感材料。始终使用相同的 `--root` 与 `--project`。在隔离环境运行 `npm run test:memory` 检查记录、检索和隐私保护。

### 4. 多粒度文档记忆
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

先读项目的 `INDEX.md`，再用 `recall` 选择 `rounds/` 下相关且获准读取的记录。旧记录可能包含敏感文字。用当前证据复核历史决定。Claude 的可选 Stop 监督钩子启用后默认只记活动次数。

### 5. 检查更新
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

[更新检查技能](../skills/agent-update-watcher/SKILL.md)将提供的版本快照与已有记录比对，不会抓取版本、设置定时器或替你筛选插件。用 `python3 skills/agent-update-watcher/scripts/test_check_updates.py` 检查合成示例。批准更新前另行核实发布信息。

### 6. 核查已有工具
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

使用前核对工具来源、本地版本、权限和任务范围。[推荐清单](../recommendations/README.md)供查阅，实际可用性及作用范围以宿主为准。

### 7. 终端工具
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

[终端工具调研](../recommendations/tui-for-agents.md)比较多会话选项。`bash skills/tui-installer/scripts/install-tui.sh --check` 只检查工具在本机是否可用。是否安装需另行决定。

## 项目记录与写作

### rules/native-capability-first
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[原生能力优先](../rules/native-capability-first/RULE.md)已纳入 10 段共享指令。选用能完成任务的简便工具，保留隐私、权限和核验要求。反馈按需填写。分别核对各宿主[选用的指令](#规则)。

### hooks/task-ledger
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

在活动轮次中，Claude 的 `UserPromptSubmit` 钩子接收简短的单行摘要，例如 `ledger: verify the sample` 或 `记账： 核验示例`。前缀后有一个空格。所属会话的 `Stop` 可阻断未解决任务、缺失证据或尚未分流的条目。旧轮次可能按项目生效。普通提示词不进入收件箱。

**怎么调用。** 装好之后，两个 hook 在上述事件上触发。命令行是 `python3 hooks/task-ledger/scripts/ledger.py <subcommand>`，子命令有 `open`、`add`、`inbox`、`triage`、`start`、`done`、`block`、`drop`、`status`、`check`、`approvals`、`brief`、`view`、`close`。

**怎么测。**

```bash
python3 hooks/task-ledger/scripts/ledger.py status
npm run test:task-ledger
```

`status` 显示当前选定的轮次。对照[账本安装说明](../hooks/task-ledger/README.md)核对事件登记情况。仅凭命令可运行，无法确认钩子已触发。

### `bin/rule-activation.mjs`
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

写入前先[预演所选配置](CONSUMPTION.zh.md)。以下命令不改目标文件。

```bash
node bin/rule-activation.mjs --agent claude --profile adaptive --apply --dry-run
node bin/rule-activation.mjs --agent codex --profile adaptive --apply --dry-run
node bin/rule-activation.mjs --agent opencode --check
npm run test:rule-activation
```

旧托管块未标明配置时需明确选择。保留用户主动选择的 `strict`。更改前先排查覆盖文件和托管块之外的冲突指令。

### `bin/harness-feedback.mjs`
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

获准提交建议时，只记录简短、脱敏的问题描述与修改建议。跳过工具不会自动生成条目。用 `node bin/harness-feedback.mjs --list` 查看获准访问的本地队列，用 `npm run test:harness-feedback` 测试命令，避免提交真实建议。

### skills/doc-writing
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

手册、技术报告和算法说明可查[项目文档参考](../skills/doc-writing/references/project-docs.md)。论文、审稿回复与项目书按需查[学术编辑参考](../skills/doc-writing/references/academic-editing.md)。简短润色直接返回所需修改，保留原意、顺序和限定条件。只有判断科研证据或方法时才用 `research-critic`。普通校对与单纯翻译无需科研审查。

用 `npm run test:doccheck` 测试 [`doccheck.py`](../skills/doc-writing/scripts/doccheck.py)。格式检查无法证实科研结论是否准确。参考文件应从宿主实际选用的技能副本解析。

### 复用提示词
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

从[提示词库](../recommendations/prompt-library/)选用脱敏示例。仅在明确要求时导入私人历史，分享前先核实范围并脱敏。

运行 `python3 skills/prompt-library/scripts/test_plib.py` 测试检索与隐私检查。默认位置取决于工作目录。选择其他获准使用的提示词库时显式传入 `--root`。

### `hooks/review-gate/scripts/statsbar.sh`
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

[可选渲染器](../hooks/review-gate/scripts/statsbar.sh)将统计数量排成终端或 Markdown 可读的格式。用 `npm run test:statsbar` 测试。格式化摘要无法证明已完成审查。

### review-gate 的 brief 文件
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

2026 年 7 月的实现曾在 Stop 时写入 Markdown 审查说明。当前[审查钩子](#review-gate)默认在编辑当轮提醒，停止时只做本地检查。迁移时需要同时更新整套脚本和事件登记。

## 规则
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[清单](../INVENTORY.zh.md)登记了 32 项规则，默认共用 10 段指令。`adaptive` 允许直接执行已授权且可逆的编辑。选用 `strict` 会增加阶段与编辑确认。两者都保留明确的限制与发布权限要求。

运行 `node bin/rule-activation.mjs --agent codex --check --verbose`，或将 `codex` 改成 `claude`，核对配置文件。OpenCode 检查 [`opencode.json`](../opencode.json) 中明列的路径。用 `npm run probe:instructions` 和 `npm run probe:resume` 检查本地 Codex 向合成端点提交的上下文。恢复旧会话时新旧偏好可能同时存在，修改偏好后请用新会话验证。

## 技能
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[技能索引](../skills/README.md)涵盖 24 项注册技能。插件与用户条目同名时，尤其要核对实际选用的路径。Codex 中的 `verify-visual`、`autopilot` 和 `end-of-turn-marker` 需显式调用。输出格式有严格要求时，以该格式为准。

- 共享输入、编辑冲突或先后顺序会影响工作时，用[依赖分析](../skills/task-relationship-analysis/SKILL.md)。三项以上的独立任务也可直接做。确有需要时才列完整矩阵。
- [视觉核验](../skills/general/verify-visual/SKILL.md)对照用户提供的参考检查实际渲染，并说明缺少的证据。
- 项目文档或科研写作可查[写作支持](#skillsdoc-writing)。单纯校对无需科研审查。

在准备使用的仓库副本中分别预演。

```bash
node bin/deploy-skills.mjs
node scripts/install-codex-local.js --dry-run
```

第一条命令需要加 `--apply` 才写入 Claude Code 和 OpenCode 链接。第二条命令**省略 `--dry-run` 就会写入**。全新环境可用 `--links-only` 或 `--plugin-only` 选择单一渠道。已有的其他渠道会保留。用 `npm run probe:skills` 另行检查本地 Codex 的技能发现与显式调用。

单渠道预演和插件核对见[本地使用指南](../USAGE.zh.md)。验证按需调用时，分别试一个匹配请求和一个无关请求。排查失败时保留命令、退出码与实际结果，排除私人原始数据。

### 定时任务
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

只有明确要求安排日程或维护现有任务时才用 [autopilot](../skills/general/autopilot/SKILL.md)。一次性任务留在当前宿主中。旧提示词可能在任务完成后继续运行、自行续期或擅自创建提交。现行[受限提示词](autopilot/PROMPT.zh.md)要求明确范围、负责人、日程、到期日和预算。

- [安装程序](../skills/general/autopilot/scripts/install.sh)默认预演。只有显式选择 `--enable-monitor` 才启用本地监测和摘要定时器。实际工作由宿主调度。
- [单次前台 Claude 调用](../skills/general/autopilot/scripts/run.sh)要求 `--approve-claude-once`，并需明确批准此客户端及费用。先核对 `repo`、`role_scope` 和暂停状态。默认时限为 900 秒，不自动重试。
- 停止后续工作时，暂停或取消目标宿主日程，另查监测定时器。[skip.sh](../skills/general/autopilot/scripts/skip.sh) 写入的本地暂停标志无法取消宿主计划。状态查询不代表授权重启或恢复。

## 钩子
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Claude Code 用 `node bin/deploy-hooks.mjs --hook review-gate` 预演单个钩子。对已登记项，`--apply` 仅补缺失脚本。预演新登记时，`--enable-new` 需配合一个 `--hook`。先检查命令并备份目标，获准后才加 `--apply`。使用自定义 `CLAUDE_CONFIG_DIR` 时，`review-gate` 和 `task-ledger` 等写死默认根目录的命令不适用。Codex 需在 `/hooks` 核对生成命令的路径和信任状态。参见[钩子清单](../INVENTORY.zh.md#钩子)。

Claude 单独提供的 [`needs-user-stop` 覆盖项](../hooks/needs-user-stop/README.md)可能取消 Stop 阻断。必须阻断时请保持此项关闭。

### review-gate
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[现行审查钩子](../hooks/review-gate/README.md)在编辑当轮提醒审查。默认 Stop 只做本地检查，不强制增加模型回合或输出 Markdown 报告。旧登记可能仍沿用旧行为。

| 宿主 | 事件 | 行为 |
|---|---|---|
| Claude Code | `UserPromptSubmit` | `track.sh` 清除上轮中断留下的跟踪记录。 |
| Claude Code | `PostToolUse` | 根据 `Write` 和 `Edit` 记录路径并提醒审查。Shell 写入需另查。 |
| Claude Code | `PreToolUse` | `precommit.sh` 检查 Bash 发布动作。默认允许本地提交，发布仍需授权。 |
| Claude Code | `Stop` | `gate.sh` 运行本地检查。默认 `stop_mode=local`。明确选用 `block` 或 `feedback` 才可能请求额外一轮审查。 |
| Codex | `PreToolUse` | 在 Git 仓库内可能写文件的 Bash 命令前记录元数据。 |
| Codex | `PostToolUse` | 识别 Bash、`apply_patch`、Edit 和 Write 的修改，通过 `additionalContext` 至多提醒一次。 |
| Codex | `Stop` | 通过 `systemMessage` 报告本地静态检查或相关 Git 风险，清理本轮记录。 |
| OpenCode | `session.idle` | 通过[空闲事件处理器](../.opencode/plugin/review-gate.js)给出审查提示。 |

更新 [Claude 事件登记](../hooks/review-gate/settings.snippet.json)时，同步更新包含 `review_session.sh` 的整套脚本。Codex 的[模板](../hooks.json)调用[适配脚本](../scripts/codex_review_gate.sh)与 [`codex_turn.py`](../hooks/review-gate/scripts/codex_turn.py)。只登记 Stop 会漏掉编辑事件。跟踪范围之外的改动需另行审查。

Codex 的 [Ruff](../scripts/codex_ruff_format_on_edit.sh) 与 [JSON](../scripts/codex_jq_validate_json.sh) 检查默认只在本地运行，不下载工具，也不改写文件。缺少 Ruff 时仅检查 Python 语法。获准改写后，在安装的 Ruff 命令中显式加 `--format` 启用格式化，或加 `--fix` 启用安全修复。

```bash
npm run test:review-gate-core
bash hooks/review-gate/scripts/test_precommit.sh
bash scripts/test_codex_review_gate.sh
npm run test:opencode-review
```

`npm run probe:hooks` 另用合成响应驱动本地 Codex 会话，验证事件是否送达，无法评判模型审查质量。格式化、JSON 校验、类型检查、环境文件保护、SSH 防护、任务账本和可选记忆计数见[全部钩子](../hooks/README.md)。

## 斜杠命令
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

先看当前 Claude 会话实际提供的插件命令，按需调用。

| 命令 | 它做什么 | 测试 |
|---|---|---|
| `/harness-sync` | 不带参数时，只与本地已知的上游引用对比。抓取、集成和部署分别需要授权。 | [命令](../commands/harness-sync.md) |
| `/figma-fetch` | 通过 Figma 连接获取指定设计节点。抓取前核对账号权限与范围。 | [命令](../commands/figma-fetch.md) |

核对所选插件的来源和启用状态。已有会话可能仍保留旧指令。

## 仓库工具
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| 问题 | 本地检查 | 能验证什么 |
|---|---|---|
| 生成文件与来源一致吗？ | `npm run check:manifests` | 生成清单与源配置一致。 |
| 指南入口有效吗？ | `npm run check:docs` | 本地文档链接与部分入口是否一致。 |
| 安装会保留现有文件吗？ | `npm run test:codex-install` | 在隔离样本中测试。实际机器的跳过项仍需另查。 |
| 请求了什么模型？ | `node scripts/resolve_model.mjs claude research --json` | 默认结果 `host` 表示由客户端决定模型和推理强度。 |
| 审查适配程序能处理事件吗？ | `npm run test:review-gate-core` 和 `npm run test:opencode-v2` | 检查本地逻辑与模拟事件。实际送达需另查。 |

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
[模型指南](MODEL_ROUTING.zh.md)说明了继承关系。用[独立评测用例](SEMANTIC_EVAL.zh.md)核对指令更改是否影响结果。变更客户端版本的命令需另行授权。

## 模板、工具链、推荐清单、scaffold

全部 `advisory`。这些东西是被读或被拷贝的，从不对你强制执行。

| 领域 | 内容 | 位置 |
|---|---|---|
| 模板 | 一个用 uv、ruff、pytest 的 Python 研究包；一个带国际化的静态学术个人站；一套节俭的持续集成工作流 | [`templates/README.md`](../templates/README.md) |
| 工具链 | uv 加 ruff 的 Python、nvm 的 Node，以及一份权限白名单片段 | [`tooling/README.md`](../tooling/README.md) |
| 推荐 | 22 项清单条目，涵盖工具、研究和工作流程 | [`recommendations/README.md`](../recommendations/README.md) |
| scaffold | 把上面这些的正确子集组合进一个项目的交互式脚手架 | [`setup/init-agent-config/SKILL.md`](../setup/init-agent-config/SKILL.md) |

新项目与已有项目可参照[项目配置](../USAGE.zh.md#项目配置)。写入前逐项检查拟议文件与本地钩子。

## 哪份副本在生效？
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

2026 年 7 月的案例中，开发分支、链接指向的仓库和手工复制的脚本并不一致。排查时，逐项核对技能来源、已启用的插件版本和各事件实际执行的命令。缓存副本和源链接可能不同，替换文件前先比较差异。详见[本地检查](../USAGE.zh.md#检查现有安装)。

## 验证记录
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

保留 2026 年 7 月的记录以便对照。`test:models`、`test:codex-install` 与 `resolve_model.mjs` 包含后续适配示例。旧数量、部署计划和规则覆盖情况仅反映当时观察。当前证据见[十二月审计](strategy/AUDIT_REPORT_2026-12-27.zh.md)。

| 命令 | 结果 |
|---|---|
| `npm run check:manifests` | `check OK: all manifests match source` |
| `npm run test:projection` | `projection: all 3 parity test(s) PASS` |
| `npm run test:opencode-review` | 检查安装的审查脚本、路径隔离和事件处理 |
| `npm run test:deploy-skills` | `deploy-skills.mjs: all 9 checks PASS` |
| `npm run test:rule-activation` | `rule-activation.mjs: all 26 checks PASS` |
| `npm run test:models` | `# fail 0` |
| `npm run test:codex-install` | `install-codex-local: isolated 24-skill/user-surface install PASS` |
| `npm run test:harness-feedback` | `harness-feedback.mjs: all 9 tests PASS` |
| `npm run test:task-ledger` | `task-ledger hooks: all 11 tests PASS` |
| `npm run test:review-gate-core` | `core.sh: all 22 checks PASS` |
| `bash hooks/review-gate/scripts/test_statsbar.sh` | `statsbar.sh: all 20 checks PASS` |
| `bash hooks/review-gate/scripts/test_precommit.sh` | `precommit.sh: all 22 tests PASS` |
| `bash hooks/block-env-read/test_block_env.sh` | `block-env.sh: all 12 checks PASS` |
| `python3 skills/doc-writing/scripts/test_doccheck.py` | `doccheck.py: 20/20 tests PASS` |
| `python3 skills/memory-flywheel/scripts/test_mem.py` | `mem.py: all 11 tests PASS` |
| `python3 skills/memory-flywheel/scripts/test_mem_eval.py` | `mem_eval.py: all 3 tests PASS` |
| `python3 skills/memory-flywheel/scripts/test_supervise.py` | `supervise.py: all 7 checks PASS` |
| `python3 skills/prompt-library/scripts/test_plib.py` | `plib.py + plib_mine.py: all 24 tests PASS` |
| `python3 skills/agent-update-watcher/scripts/test_check_updates.py` | `check_updates.py: all 6 tests PASS` |
| `python3 skills/task-relationship-analysis/scripts/test_scaffold.py` | `scaffold.py: all 6 tests PASS` |
| `bash skills/tui-installer/scripts/test_install_tui.sh` | `install-tui.sh: all 11 checks PASS` |
| `node bin/rule-activation.mjs --check` | `all registered rules are reachable`，三个 agent 全部 26/26 |
| `node bin/harness-feedback.mjs --list` | `no open entries` |
| `python3 hooks/task-ledger/scripts/ledger.py status` | `Harness meta optimization — 8/16 settled · 8 todo` |
| `bash skills/tui-installer/scripts/install-tui.sh --check` | `4 of 4 recommended tools missing.` |
| `node scripts/resolve_model.mjs claude research --json` | `{"source":"host","model":null,"effort":null}` |
| `node bin/deploy-skills.mjs` | `plan: link=4 relink=30 ok=0 kept=4 nosrc=0` |

有两项测试没有运行，两者的结果都不作声明。[`hooks/typecheck-on-edit/test_typecheck.sh`](../hooks/typecheck-on-edit/test_typecheck.sh) 需要 TypeScript 工具链，[`skills/figma-design-fetch/scripts/test_visual_diff.mjs`](../skills/figma-design-fetch/scripts/test_visual_diff.mjs) 需要 pixelmatch 依赖。

## 如何看旧报告
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[7 月交付摘要](OVERHAUL_DELIVERY.md)与上表中的分支记录来自不同开发阶段。当前数量查[源码清单](../INVENTORY.zh.md)，运行观察查[宿主审计](HOST_AUDIT.zh.md)。

## 遗留缺口
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

7 月的清单曾指出启用缺失、仓库副本不一致、规则未注册、钩子缺失与自动化不足。当前源码已注册 `native-capability-first` 并提供账本。实际安装仍要核对目标配置、技能路径和事件登记。更新快照比对工具仍需外部提供数据。上述检查不能证明已实现自动插件维护，也不能证明上下文用量有所下降。
