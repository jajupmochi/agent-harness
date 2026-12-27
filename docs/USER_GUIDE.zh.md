# agent-harness 用户指南

> 先看当前默认行为和本地验证方法。2026 年 7 月的示例只记录当时的一次安装。

> **语言：** [English](USER_GUIDE.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
> 这份旧指南中的部署状态与测试数字记录的是当时的环境。当前 Codex 安装和验证见[用法说明](../USAGE.zh.md#codex-本地激活)。

> **当前源码版本**　软件包和 Claude Code 为 `0.2.0`，Codex 为 `0.2.0+codex.20261227`。更新前先看[清单](../INVENTORY.zh.md)、[规则预演](CONSUMPTION.zh.md)与[审计限制](strategy/AUDIT_REPORT_2026-12-27.zh.md)。

## Master TOC

1. [先读这一节：注册、部署、真正触发](#先读这一节注册部署真正触发)
2. [每项能力靠什么运行](#每项能力靠什么运行)
3. [你问到的七项能力](#你问到的七项能力)
4. [本轮新增](#本轮新增)
5. [Rules](#rules)
6. [Skills](#skills)
7. [Hooks](#hooks)
8. [斜杠命令](#斜杠命令)
9. [仓库工具](#仓库工具)
10. [模板、工具链、推荐清单、scaffold](#模板工具链推荐清单scaffold)
11. [这台机器上的部署是怎么回事](#这台机器上的部署是怎么回事)
12. [验证记录](#验证记录)
13. [已知过期文档](#已知过期文档)

从仓库根目录运行命令。历史结果及“本机状态”描述的是 2026-07-18 的 `feat/harness-meta-optimization-2026-07-18` 分支。当前安装需另行核对。

## 先读这一节：注册、部署、真正触发
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

分别核对以下三个环节。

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
| [Rules](#rules) | 32 项注册规则，默认共用 10 段 | 查看所选配置和实际生效的项目指令。 |
| [Skills](#skills) | 注册 24 项 | 核对来源路径与调用策略。 |
| [Hooks](#hooks) | 注册 8 项，另有 Claude 专用的 Stop 覆盖项 | 检查事件匹配、脚本与信任状态。 |
| [斜杠命令](#斜杠命令) | 2 条 Claude 命令 | 检查已启用的插件。 |
| [仓库工具](#仓库工具) | 下文列出部分命令 | 核对命令退出码和输出。 |
| [模板与工具链](#模板工具链推荐清单scaffold) | 3 个模板、3 组工具链、22 项推荐 | 按项目选用。 |

[审查提醒](#review-gate)和阻断检查作用不同，都不能证明审查已完成。

## 你问到的七项能力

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

### 5. 自适应工具

**它做什么。** [`skills/agent-update-watcher`](../skills/agent-update-watcher/SKILL.md) 把一份被监视源的列表和你上次记录的版本做对比，只打印真正变了的那些，并用一个最小间隔做保护，所以重复运行几乎不花钱。

**它无法自驱，这是你依赖它之前必须先搞清楚的局限。** 这个 skill 有 diff 引擎，没有抓取器。它不联网。每个源的最新版本必须以 `--snapshot` 文件的形式喂给它，而那段把每个被监视 URL 变成 snapshot 的代码被有意留给调用方，且从未写出来。仓库里没有任何东西去抓它，也没有定时器去跑它。所以它是一个你手动驱动的比较器，不是一个会自己盯着的 watcher。

**怎么调用。** `Skill(agent-update-watcher)`，或者直接用配置、状态文件和 snapshot 调脚本。

**怎么测。** 下面这段同时验证 diff 和间隔保护。

```bash
cp skills/agent-update-watcher/scripts/sources.example.json /tmp/sources.json
printf '{"claude-code":"99.99.99","codex":"99.99.99","opencode":"99.99.99"}' > /tmp/latest.json
python3 skills/agent-update-watcher/scripts/check_updates.py \
  --config /tmp/sources.json --state /tmp/state.json --snapshot /tmp/latest.json --min-interval-days 7
python3 skills/agent-update-watcher/scripts/check_updates.py \
  --config /tmp/sources.json --state /tmp/state.json --snapshot /tmp/latest.json --min-interval-days 7
```

预期输出。第一次运行打印 `[agent-update-watcher] 3 update(s) of 3 source(s).`，后面跟三行以 `UPDATE` 开头的制表符分隔行。第二次运行打印 `[agent-update-watcher] skipped: checked 0d ago (< 7d). Use --force to override.`。两者都实际观察到了。单元测试 `python3 skills/agent-update-watcher/scripts/test_check_updates.py` 报告 `check_updates.py: all 6 tests PASS`。

**是否活着。** skill 可被发现，比较器能跑。作为一项完整能力，状态是 `incomplete`，因为让它变得自适应的那个抓取器并不存在。

### 6. 自动 plugin 策展

**这个东西不存在。** 没有任何工具、脚本、hook 或 skill 在做 plugin 策展。

这个说法来自 [`docs/OVERHAUL_DELIVERY.md`](OVERHAUL_DELIVERY.md) 的第 7 行，写着 `Plugin hygiene | rename leftovers, dead-knob templates, malformed-YAML fixes`。那是 overhaul 期间的三次一次性手工修改，不是一项还会再跑的能力。在这一点上，`docs/strategy/agent-harness-overhaul-2026-07-09/STATUS.md` 反而更准确，它把第 7 项标为部分完成，并明确写出周期性清理工具尚未落地。

最接近的现存物是 [`recommendations/cc-plugins.md`](../recommendations/cc-plugins.md)，一份手工维护、没有任何自动化的 plugin 清单，以及 `rules/plugin-preflight`，它要求模型在调用某个 plugin 前先确认它已安装且未废弃。两者都不做策展。

**怎么测。** 诚实的测试是两次搜索都什么也搜不到。第一条找的是有没有发布任何名字与 plugin 或策展相关的东西，第二条在已注册清单里找同样的东西。

```bash
ls bin scripts hooks skills commands | grep -i "plugin\|curat"
grep -io "plugin[a-z-]*curation\|curate-plugins\|plugin-hygiene" \
  adapters/manifest.source.json .claude-plugin/plugin.json
```

这台机器上的结果：两条都无输出、退出码 1。单纯搜 `curate` 这个词不是有效的测试，因为它会命中 prompt library 的文档字符串，那里策展的是 prompt 而不是 plugin。状态 `incomplete`，意思是这个功能被描述过，但从未被构建。

### 7. TUI（terminal user interface，终端用户界面）工具推荐

**它做什么。** 这是七项里唯一一项端到端做完的。[`recommendations/tui-for-agents.md`](../recommendations/tui-for-agents.md) 是那份调研，面向完整编辑器会崩溃的机器，覆盖并发 session、子 agent 切换、diff 审查和批准或拒绝流程，并对每条论断标注了已核实或未核实。[`skills/tui-installer`](../skills/tui-installer/SKILL.md) 把这份调研变成一个针对四个工具的安装器：`zellij`、`claude-squad`、`lazygit`、`delta`。默认是 dry run，`--apply` 会逐个工具问你 yes 或 no，没有干净安装包的工具会被标为 manual 并给出上游 URL，而不是编一条命令出来。

**怎么调用。** `Skill(tui-installer)`，或者直接调脚本。调研文件用任何阅读器打开即可。

**怎么测。** 只读，不安装任何东西。

```bash
bash skills/tui-installer/scripts/install-tui.sh --check
```

在四个工具都没装的机器上的预期输出：四行各以 `MISSING` 开头，然后是 `4 of 4 recommended tools missing.`。这台机器打印的正是这个，也就是说这套栈被推荐了但还没装。单元测试 `bash skills/tui-installer/scripts/test_install_tui.sh` 报告 `install-tui.sh: all 11 checks PASS`。

**是否活着。** 是，作为 skill 可被发现，推荐文件也可读。状态 `advisory`，功能完整。

## 本轮新增

### rules/native-capability-first
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[原生能力优先](../rules/native-capability-first/RULE.md)已纳入 10 段共享指令。选用能完成任务的简便工具，保留隐私、权限和核验要求。反馈按需填写。分别核对各宿主[选用的指令](#rules)。

### hooks/task-ledger
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Claude 的 `UserPromptSubmit` 钩子只在活动轮次中接收以 `ledger: summary` 或 `记账： 摘要` 格式提交的单行简要说明。`Stop` 可在所属会话中阻止尚有未处理任务、缺失证据或未分流条目的轮次结束。旧轮次可能按项目生效。普通提示词不进入收件箱。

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

### skills/prompt-library 及其挖掘出的语料
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

从[提示词库](../recommendations/prompt-library/)选用脱敏示例。仅在明确要求时导入私人历史，分享前先核实范围并脱敏。

**怎么调用。** `Skill(prompt-library)`，或者用脚本的 `scan`、`add`、`index`、`find`、`mine`。

**怎么测。**

```bash
python3 skills/prompt-library/scripts/plib.py find --query "documentation audit"
python3 skills/prompt-library/scripts/test_plib.py
```

预期输出。`find` 按分数从高到低打印路径。这台机器返回四条命中，最高的是分数 `9` 的 `documentation-completeness-audit-and-backlog-consolidation.md`。测试脚本报告 `plib.py + plib_mine.py: all 24 tests PASS`。

`--root` 默认指向工作目录下的 `recommendations/prompt-library`。使用另一份仓库副本时请显式指定。

### `hooks/review-gate/scripts/statsbar.sh`

**它做什么。** 把一份计数拆解渲染成对齐的彩色条，这样一条报告 12 个文件、10 个干净、1 个已修、1 个待修的审查是一眼看懂的，而不是当句子去解析。两种输出格式，因为这些数字会在两个地方被读。终端上默认 `ansi`，给 Markdown 阅读器的是 `md`，一个等宽围栏块，颜色由 emoji 承担，因为转义码在阅读器里会变成一堆乱字符。`NO_COLOR` 强制无转义输出。它是共享渲染器，所以 review-gate、task-ledger 以及别的任何东西报出来的形状是一致的。

**怎么调用。**

```bash
bash hooks/review-gate/scripts/statsbar.sh --title "review-gate" --unit files --total 12 \
  --stat "OK:10:green" --stat "fixed:1:yellow" --stat "open:1:red"
```

颜色可选 `green`、`yellow`、`red`、`blue`、`grey`，省略颜色即为 grey。省略 `--total` 则取各项之和。

**怎么测。**

```bash
bash hooks/review-gate/scripts/statsbar.sh --help
bash hooks/review-gate/scripts/test_statsbar.sh
```

预期输出。`--help` 打印文件头部注释块，包含两个格式名和用法示例。测试脚本报告 `statsbar.sh: all 20 checks PASS`。

渲染器按需使用。单凭输出不能证明审查已经完成。

### review-gate 的 brief 文件
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

2026 年 7 月的实现曾在 Stop 时写入 Markdown 审查说明。当前[审查钩子](#review-gate)默认在编辑当轮提醒，停止时只做本地检查。迁移时需要同时更新整套脚本和事件登记。

## Rules
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[清单](../INVENTORY.zh.md)登记了 32 项规则，默认共用 10 段指令。`adaptive` 允许直接执行已授权且可逆的编辑。选用 `strict` 会增加阶段与编辑确认。两者都保留明确的限制与发布权限要求。

运行 `node bin/rule-activation.mjs --agent codex --check --verbose`，或将 `codex` 改成 `claude`，核对配置文件。OpenCode 检查 [`opencode.json`](../opencode.json) 中明列的路径。用 `npm run probe:instructions` 和 `npm run probe:resume` 检查本地 Codex 向合成端点提交的上下文。恢复旧会话时新旧偏好可能同时存在，修改偏好后请用新会话验证。

## Skills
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

**2026 年 7 月的历史示例。** 下表结果只对应当时的安装。

| Skill | 测试命令 | 结果 | 是否活着 |
|---|---|---|---|
| [`memory-flywheel`](../skills/memory-flywheel/SKILL.md) | `python3 skills/memory-flywheel/scripts/test_mem.py` | `all 11 tests PASS` | 是 |
| [`memory-flywheel`](../skills/memory-flywheel/SKILL.md) 评测器 | `python3 skills/memory-flywheel/scripts/test_mem_eval.py` | `all 3 tests PASS` | 是 |
| [`memory-flywheel`](../skills/memory-flywheel/SKILL.md) 自动记录 hook | `python3 skills/memory-flywheel/scripts/test_supervise.py` | `all 7 checks PASS` | 只有脚本，hook 未安装且默认关闭 |
| [`prompt-library`](../skills/prompt-library/SKILL.md) | `python3 skills/prompt-library/scripts/test_plib.py` | `all 24 tests PASS` | 是，注意 `--root` 那个缺口 |
| [`agent-update-watcher`](../skills/agent-update-watcher/SKILL.md) | `python3 skills/agent-update-watcher/scripts/test_check_updates.py` | `all 6 tests PASS` | 是，但没有抓取器 |
| [`tui-installer`](../skills/tui-installer/SKILL.md) | `bash skills/tui-installer/scripts/test_install_tui.sh` | `all 11 checks PASS` | 是 |
| [`task-relationship-analysis`](../skills/task-relationship-analysis/SKILL.md) | `python3 skills/task-relationship-analysis/scripts/test_scaffold.py` | `all 6 tests PASS` | 是 |
| [`doc-writing`](../skills/doc-writing/SKILL.md) | `python3 skills/doc-writing/scripts/test_doccheck.py` | `20/20 tests PASS` | 已注册，部署状态按环境核对 |
| [`figma-design-fetch`](../skills/figma-design-fetch/SKILL.md) | `node skills/figma-design-fetch/scripts/test_visual_diff.mjs` | 未运行，需要 pixelmatch 依赖 | 作为 skill 是活的 |

核实结论要看测试内容、实际输出和退出码。清单里能看到 `code-verifier`，不能证明已执行验证。

## Hooks
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[清单登记了 8 项钩子](../INVENTORY.zh.md#hooks)。Claude Code 用 `node bin/deploy-hooks.mjs` 预演安装。检查计划并备份相关文件。`--apply` 更新已有登记，加 `--enable-new` 才补充未登记项。检查安装后的脚本与事件匹配。Codex 在 `/hooks` 中核对并信任实际生成的命令。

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
| `/harness-sync` | 查看可用更新，应用前审查拟议变更。 | 参见 [`commands/harness-sync.md`](../commands/harness-sync.md)。 |
| `/figma-fetch` | 通过 Figma MCP 把一个 Figma 设计节点，也就是它的代码、素材和截图，取进一个被 gitignore 的导入目录。 | 输入 `/figma-fetch <node-url>`，或读 [`commands/figma-fetch.md`](../commands/figma-fetch.md) |

核对所选插件的来源和启用状态。已有会话可能仍保留旧指令。

## 仓库工具
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

下表列举部分仓库工具。结果栏保留历史示例，含后来更新的模型和安装器记录。当前结果以重新运行测试为准。

| 工具 | 它做什么 | 调用 | 测试 | 结果 |
|---|---|---|---|---|
| [`bin/rule-activation.mjs`](../bin/rule-activation.mjs) | 核对选定指令 | `node bin/rule-activation.mjs --check` | `npm run test:rule-activation` | 随本地配置变化 |
| [`bin/harness-feedback.mjs`](../bin/harness-feedback.mjs) | 记录一项不合用的 harness 功能 | `node bin/harness-feedback.mjs --list` | `npm run test:harness-feedback` | `all 9 tests PASS` |
| [`bin/deploy-skills.mjs`](../bin/deploy-skills.mjs) | 预演 Claude Code 和 OpenCode 链接 | `node bin/deploy-skills.mjs` | `npm run test:deploy-skills` | 使用 `--apply` 前先核对目标 |
| [`build.mjs`](../build.mjs) | 从唯一的规范源重新生成三个 agent 的 manifest | `node build.mjs` | `npm run check:manifests` | `check OK: all manifests match source` |
| [`adapters/test-projection.mjs`](../adapters/test-projection.mjs) | 源清单与各生成 manifest 之间的逐字节一致性闸门 | `npm run test:projection` | 同左 | `all 3 parity test(s) PASS` |
| [`scripts/resolve_model.mjs`](../scripts/resolve_model.mjs) | 按宿主核验[模型选项](MODEL_ROUTING.zh.md) | `node scripts/resolve_model.mjs claude research --json` | `npm run test:models` | `{"source":"host","model":null,"effort":null}` | <!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
| [`scripts/install-codex-local.js`](../scripts/install-codex-local.js) | 预演链接、市场登记、指令、钩子和角色 | `node scripts/install-codex-local.js --dry-run` | `npm run test:codex-install` | 启用状态需另查 |
| [`scripts/verify-codex-adapter.js`](../scripts/verify-codex-adapter.js) | 对整个 Codex adapter 做结构性检查 | `npm run verify:codex` | 同左 | 一并跑安装器、模型、ruff 和 review-gate 测试 |
| [`scripts/codex-update-safe.js`](../scripts/codex-update-safe.js) | 面向发布资产灰度窗口的 Codex 安全更新器 | `npm run update:codex` | 无专门测试 | 未验证 |

还有两个脚本，[`scripts/actions-budget.mjs`](../scripts/actions-budget.mjs) 和 [`templates/actions-frugal-ci/`](../templates/actions-frugal-ci) 下的工作流模板，与本轮同期落地，但归属另一条工作线，本文不做记录。`node scripts/actions-budget.mjs --help` 描述的是一个对磁盘上 `.github/workflows` 的离线预算检查，报告哪些工作流会在 pull request、合并和定时上触发、各自扇出多大，以及计费分钟数下限。

**重跑 7 月示例中的十项检查。** 首次失败时停止并保留输出。

```bash
(
  set -e
  for t in check:manifests test:projection test:opencode-review test:deploy-skills \
           test:rule-activation test:models test:codex-install test:harness-feedback \
           test:task-ledger test:review-gate-core; do
    npm run "$t"
  done
)
```

原始记录显示 2026-07-18 十项成功。这组检查不含可选的宿主探针。

## 模板、工具链、推荐清单、scaffold

全部 `advisory`。这些东西是被读或被拷贝的，从不对你强制执行。

| 领域 | 内容 | 位置 |
|---|---|---|
| 模板 | 一个用 uv、ruff、pytest 的 Python 研究包；一个带国际化的静态学术个人站；一套节俭的持续集成工作流 | [`templates/README.md`](../templates/README.md) |
| 工具链 | uv 加 ruff 的 Python、nvm 的 Node，以及一份权限白名单片段 | [`tooling/README.md`](../tooling/README.md) |
| 推荐 | 22 项清单条目，涵盖工具、研究和工作流程 | [`recommendations/README.md`](../recommendations/README.md) |
| scaffold | 把上面这些的正确子集组合进一个项目的交互式脚手架 | [`setup/init-agent-config/SKILL.md`](../setup/init-agent-config/SKILL.md) |

脚手架用 `/init-agent-config` 或 `Skill(init-agent-config)` 调用。它会问项目类型、语言偏好和上下文标签，然后写出项目专属的 `CLAUDE.md`、一份 settings 文件和起步文件。新建 Python 研究包、新建静态站、以及接入已有项目的分步走查已经在 [`USAGE.md`](../USAGE.md) 里，本指南不重复。

## 这台机器上的部署是怎么回事
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

**2026-07-18 历史案例。** 下文两份仓库副本和统计数字属于旧安装，说明为什么要核对实际来源。

这台机器上有两份这个仓库的副本，而 agent 读的是另外那一份。

1. **这个 checkout**，在分支 `feat/harness-meta-optimization-2026-07-18` 上，是干活的地方。
2. **位于 `~/.claude/agent-harness` 的另一个 clone**，停在 `main` 上，是 plugin marketplace 指向的对象，也是每一个已部署 skill 符号链接最终解析到的地方。

所以在这个分支上新增的 skill，在那个 clone 被更新、或者从这个 checkout 跑一次 `node bin/deploy-skills.mjs --apply` 把符号链接重新指过来之前，都不是活的。dry run 报出来的正是这件事：38 个目标里有 30 个被标记为需要重新链接，因为它们此刻指向那个 clone。

**尽管如此，本分支上仍然是活的部分**，因为它们在这一轮里被手工拷贝或应用过。

1. review-gate 的 `core.sh`、`gate.sh`、`track.sh`、`statsbar.sh`，与分支副本逐字节一致。
2. `~/.claude/CLAUDE.md` 里的托管 rules 块，由 `rule-activation.mjs --apply` 写入。

**本分支上没活的部分。** 本轮其余的新东西全都没活，包括 `rules/native-capability-first`、`hooks/task-ledger`、`bin/rule-activation.mjs`、`bin/harness-feedback.mjs`、`skills/doc-writing` 和 `recommendations/prompt-library/`。它们在那个 clone 里都不存在。从这个 checkout 按路径调用它们都能跑。

**还有一处反方向的偏离。** 已部署的 `precommit.sh` 比分支副本新。它带着本分支切出之后才落到 `main` 上的 ssh-guard 工作，而本分支根本没有 `hooks/ssh-guard` 这个目录。rebase 到 `main` 由另一条工作线跟踪。

**当前 Codex 核查方法。** 用户链接随源文件变化。插件可能读取缓存副本。完整设置包括 24 个用户链接、本地市场登记、指令、钩子和 4 个角色。插件有 25 项，其中 23 项与链接同名。设置 `CODEX_HOME` 后，Codex 配置使用该位置，用户链接仍在 `~/.agents/skills/`。

```bash
node scripts/install-codex-local.js --dry-run
codex plugin list --available --json
node bin/rule-activation.mjs --agent codex --check
```

获准安装后先核对实际市场标识和启用状态。仅列为可用不能证明已启用。新开任务检查 `/skills` 和 `/hooks`。详见 [Codex 本地激活](../USAGE.zh.md#codex-本地激活)。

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

## 已知过期文档
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

**保留 2026 年 7 月的历史发现，方便追溯。** 下列数量与文件位置描述旧快照，当前源码请查[最新清单](../INVENTORY.zh.md)。

1. **`docs/strategy/agent-harness-overhaul-2026-07-09/STATUS.md` 与 [`docs/OVERHAUL_DELIVERY.md`](OVERHAUL_DELIVERY.md) 互相矛盾，而两者日期相同。** 状态看板把终端栈的第 8 项和 prompt library 的第 9 项标为未开始、把记忆相关的第 3 和第 4 项标为缺失、把第 5 项标为只做了设计。交付摘要说这五项都已发布，而代码站在交付摘要这一边。状态看板自报的统计是 1 完成、8 部分、2 已研究、4 缺失，这已经不再描述任何东西。
2. **同一份状态看板自相矛盾。** 它的头部写着 review-gate 的解耦已在三个 agent 上全部完成，而它自己推荐的下一步序列第一条就是把同一件解耦当成下一步来做。
3. **[`docs/OVERHAUL_DELIVERY.md`](OVERHAUL_DELIVERY.md) 数少了。** 它写 16 个已发布 skill 和 20 条 rule。仓库现在有 23 个顶层 skill 目录和 27 个 rule 目录。它的第 7 行读起来也像 plugin 卫生是一项已发布能力，而背后那三件事只是一次性手工修改。
4. **[`INVENTORY.md`](../INVENTORY.md) 的标题数字落后于它自己的表格。** rules 一节写 14 条，随后列了 26 行。skills 一节写 general 桶 8 个，随后列了 11 行，同时完全漏掉了 `memory-flywheel`、`prompt-library`、`agent-update-watcher`、`tui-installer`、`task-relationship-analysis`、`doc-writing` 和 `task-orchestrator`。hooks 一节写 2 个，列了 4 行，漏掉 `review-gate` 和 `task-ledger`。注册归属另一条工作线，所以本指南只记录这份漂移，不去修它。
5. **[`README.md`](../README.md) 的章节标题是约数。** 上面写 15 条以上的工作流 rule 和 8 个 hook，而实际是 27 个 rule 目录和 6 个 hook 目录。

## 遗留缺口
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

7 月的清单曾指出启用缺失、仓库副本不一致、规则未注册、钩子缺失与自动化不足。当前源码已注册 `native-capability-first` 并提供账本。实际安装仍要核对目标配置、技能路径和事件登记。更新快照比对工具仍需外部提供数据。上述检查不能证明已实现自动插件维护，也不能证明上下文用量有所下降。
