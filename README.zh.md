> **语言：** [English](README.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# agent-harness

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![GitHub](https://img.shields.io/badge/GitHub-jajupmochi%2Fagent--harness-181717?logo=github)](https://github.com/jajupmochi/agent-harness) [![Privacy Scan](https://github.com/jajupmochi/agent-harness/actions/workflows/privacy-scan.yml/badge.svg)](https://github.com/jajupmochi/agent-harness/actions/workflows/privacy-scan.yml) [![Install Matrix](https://github.com/jajupmochi/agent-harness/actions/workflows/install-verify.yml/badge.svg)](https://github.com/jajupmochi/agent-harness/actions/workflows/install-verify.yml)

可以单独用一项技能，也可以为项目写入指令，或在编辑后做本地检查。先选一个宿主，预演会改动哪些设置。

| 想做的事 | 从这里开始 |
|---|---|
| 不改配置，先试一项技能 | 阅读[技能索引](skills/README.md)，选一项，用虚构示例试做。 |
| 配置一个宿主 | [Codex](USAGE.zh.md#codex-本地激活) · [Claude Code](USAGE.zh.md#claude-code) · [OpenCode](USAGE.zh.md#opencode) |
| 检查已有安装 | [核查本地配置](USAGE.zh.md#检查现有安装)，或使用[只读提示词](docs/ONBOARD_PROMPT.zh.md)。 |
| 了解哪些结论有实测依据 | [宿主审计](docs/HOST_AUDIT.zh.md) · [评测方法](docs/SEMANTIC_EVAL.zh.md) |
| 按能力选择辅助程度 | [能力分级与实测](docs/CAPABILITY_GUIDE.zh.md) |
| 测试误触发和点名调用 | [语义评测](docs/SEMANTIC_EVAL.zh.md)与 `npm run test:feedback` |
| 维护本仓库 | [贡献指南](docs/CONTRIBUTING.zh.md) · [发布检查](PUBLISHING.zh.md) |

**直达**　[架构图](#多-agent-架构) · [技能表](#可复用技能) · [构建历程](#构建历程) · [总目录](#目录)

<a id="master-toc"></a>

## 目录
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

- [这是什么](#这是什么)
- [快速开始](#快速开始)
- [Claude Code 插件安装](#claude-code-插件安装)
- [默认行为](#默认行为)
- [仓库结构](#仓库结构)
- [工作流规则](#工作流规则)
- [可复用技能](#可复用技能)
- [钩子](#钩子)
- [推荐清单](#推荐清单)
- [工具链](#工具链)
- [项目模板](#项目模板)
- [安装技能](#安装技能)
- [多 Agent 架构](#多-agent-架构)
- [提交规范](#提交规范)
- [给维护者](#给维护者)
- [构建历程](#构建历程)
- [贡献](#贡献)
- [许可](#许可)
- [深入了解](#深入了解)

## 这是什么
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Agent Harness 整理了自 2026 年初以来在科研软件包、网站等项目中积累的做法。研究者可以检查一项对比能否支持论文结论，网站维护者可以预览双语页面、校验翻译文件并对照截图。两者可以共用同一套资料，各自选取需要的配置。

1. **共用一份源清单。** [源清单](adapters/manifest.source.json)登记模块，适配器据此生成各宿主的配置。改源清单后一起重新生成。
2. **按项目选用。** 例如 `research-pkg`、`ui-project`、`static-site` 各有侧重。先看已有文件，再提议补哪些内容。
3. **人可以直接读。** 下表直达规则、技能和钩子的源文件，便于核对示例、适用范围和例外。
4. **沿用宿主的模型选择。** 尊重指定的服务商和权限。纯文本模型可以收集布局测量值，把尚未看过的画面留给人工复核。

| 宿主 | 入口 | 可选能力 | 设置入口 |
|---|---|---|---|
| Claude Code | [plugin.json](.claude-plugin/plugin.json) | 技能目录、命令与 8 项可单独部署的钩子方案 | `init-agent-config` |
| Codex | [plugin.json](.codex-plugin/plugin.json) | 24 个用户链接或 25 个插件入口、4 个角色和[钩子模板](hooks.json) | `init-codex-config` |
| OpenCode | [opencode.json](opencode.json) | 共享指令、按需技能及分版本事件处理器 | `deploy-skills.mjs` |
| 其他宿主 | [可移植性](docs/SKILL_PORTABILITY.zh.md) | 逐项映射能力，分别测试发现与调用 | `agent-config-adapter` |

[设计理念](docs/PHILOSOPHY.zh.md) · [配置模式](docs/CONSUMPTION.zh.md) · [实测范围与限制](docs/HOST_AUDIT.zh.md)

<a id="快速上手"></a>

## 快速开始
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

准备 Git 和 `Node.js` 18 或更高版本。首次试用请选择空目录，已有副本时跳过克隆。

```sh
git clone https://github.com/jajupmochi/agent-harness.git
cd agent-harness
```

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

### 其他安装方式
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

**Claude Code。** 若只需要项目设置技能，用 `node bin/install.js --dry-run` 预演。独立安装命令 `npx github:jajupmochi/agent-harness` 可能下载代码并将 `init-agent-config` 链接到 Claude 配置目录，先核对来源和目标。使用本地市场或比较三种方式，请看[安装指南](docs/PLUGIN_INSTALL.zh.md)。在项目中打开 Claude Code，用 `/init-agent-config` 先查看拟改文件。

**Codex。** 在临时副本中准备 Git、Bash、Python 3 和 PyYAML。下面依次运行适配测试、预演插件渠道、预演完整设置、检查可用插件。

```sh
npm run verify:codex
node scripts/install-codex-local.js --plugin-only --dry-run
npm run activate:codex -- --dry-run
codex plugin list --available --json
```

完整运行 `npm run activate:codex` 会尝试**写入**两种技能渠道、托管指令、钩子配置和角色文件。检查跳过的目标、已有处理器和重复来源。核对选定来源和启用状态，再在新任务用 `/skills` 和 `/hooks` 验证。只信任已审阅的命令。

**OpenCode。** 核对技能目录和实际版本，先查看 `node bin/deploy-skills.mjs --agent opencode` 的结果。确认要创建的链接后才加 `--apply`。事件处理单独配置，兼容性见[跨宿主指南](docs/MULTI_AGENT_GUIDE.zh.md)。

## 默认行为
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Codex 的 24 个用户链接和 25 个插件入口有 23 个同名。新安装可按[用法说明](USAGE.zh.md#codex-本地激活)只选一个来源。若两者同时出现，请核对实际加载的技能路径。

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
默认审查不追加模型对话。本地检查能提醒你可能存在的问题，但检查通过无法证明有人审查过代码。参见[审查事件及范围](docs/USER_GUIDE.zh.md#review-gate)。

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
默认配置允许直接完成已授权且可逆的工作。需要逐阶段、逐次编辑确认时，可选择[严格模式](docs/CONSUMPTION.zh.md)。[模型选择和审查权限](docs/MODEL_ROUTING.zh.md)沿用宿主设置。给角色取名“审查员”不能让可写会话变为只读。

`npm run --silent audit:local` 需要 Python 3.11 或更高版本与 PyYAML。它读取用户技能目录，汇总 Codex 和 Claude Code 的启用配置，报告元数据和链接问题。它无法判断某次会话实际加载或调用了哪个来源。

## 仓库结构
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

查登记信息看源清单，查实际行为看技能或钩子，查可运行的例子看测试。

```text
agent-harness/
├── README.md · README.zh.md
├── USAGE.md · USAGE.zh.md · INVENTORY.md · INVENTORY.zh.md
├── AGENTS.md · CLAUDE.md · PUBLISHING.md · PUBLISHING.zh.md · LICENSE
├── package.json · build.mjs
├── adapters/
│   ├── manifest.source.json
│   ├── lib/codex-skills.cjs
│   └── opencode-v2/review-gate.mjs
├── .claude-plugin/{plugin,marketplace}.json
├── .codex-plugin/plugin.json
├── opencode.json · .opencode/plugin/review-gate.js
├── codex/AGENTS.md · codex/agents/
├── rules/
│   ├── commit-discipline/ · chinese-output/ · native-capability-first/
│   └── <name>/{RULE,snippet}.md
├── setup/init-agent-config/SKILL.md
├── skills/
│   ├── general/SKILL.md · general/<name>/SKILL.md
│   ├── init-codex-config/ · agent-config-adapter/
│   ├── code-verifier/ · research-critic/ · verify-visual/
│   ├── verify-template/ · preview-template/ · long-running-tasks/
│   ├── privacy-redact/ · system-cleanup/ · autoresearch-toolfinder/
│   └── doc-writing/ · task-orchestrator/ · …
├── hooks.json
├── hooks/
│   ├── ruff-format-on-edit/ · jq-validate-json/ · review-gate/
│   └── <name>/README.md
├── bin/{install.js,deploy-skills.mjs,deploy-hooks.mjs}
├── commands/
├── scripts/
│   ├── codex_review_gate.sh · codex_visual_verify.sh
│   ├── codex_ruff_format_on_edit.sh · codex_jq_validate_json.sh
│   ├── codex_commit_msg.sh
│   ├── install-codex-local.js · verify-codex-adapter.js · codex-update-safe.js
│   └── check_docs.py · check_readme.py · semantic-eval.mjs
├── recommendations/ · tooling/ · templates/
├── docs/
│   ├── PHILOSOPHY.md · CONSUMPTION.md · CONTRIBUTING.md
│   ├── HOST_AUDIT.md · SEMANTIC_EVAL.md · MODEL_ROUTING.md
│   └── CODEX_ADAPTATION_PLAN.md
└── .claude/skills/ · .agents/skills/
```

[命令目录](commands/)提供用户入口，[适配器](adapters/)处理宿主差异，[维护技能](.agents/skills/)用于本仓库。[架构记录](docs/CODEX_ADAPTATION_PLAN.md)保留了当时的取舍。

<a id="工作流规则15"></a>

## 工作流规则
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

[规则索引](rules/README.md)解释适用范围。`RULE.md` 说明使用时机，同目录的 `snippet.md` 提供精简指令。★ 表示 32 条规则中的 10 条共享默认项。适用范围只描述场景，不授予权限。

| 规则 | 范围 | 典型场景 |
|---|---|---|
| [`native-capability-first`](rules/native-capability-first/RULE.md) | ★ universal | 先用满足任务的宿主能力，沿用指定模型与权限。 |
| [`pre-edit-confirmation`](rules/pre-edit-confirmation/RULE.md) | ★ universal | 可逆且获准的修改直接做，范围不清、不可逆操作及严格检查点先确认。 |
| [`phased-planning`](rules/phased-planning/RULE.md) | ★ universal | 给相互依赖的任务排序，在约定检查点暂停。 |
| [`autorun-mode`](rules/autorun-mode/RULE.md) | ★ personal | 在授权范围内连续做到验证结束，发布需获授权。 |
| [`always-on-verification`](rules/always-on-verification/RULE.md) | ★ research-pkg | 验证实际结果，研究结论要排查其他解释。 |
| [`no-ssh-username-probing`](rules/no-ssh-username-probing/RULE.md) | ★ universal | 核准 SSH 账号、主机、端口和密钥。尝试一次，失败先诊断，禁止轮试身份。 |
| [`browser-session-hygiene`](rules/browser-session-hygiene/RULE.md) | ★ personal | 登录页面用已连接的 Chrome 只读查看，脚本测试单独隔离，只关自己开的标签。 |
| [`output-brevity`](rules/output-brevity/RULE.md) | ★ personal | 聊天先说结论，更新已有文档时保留细节。 |
| [`writing-style`](rules/writing-style/RULE.md) | ★ personal | 保留作者措辞、技术区别、数字与限定条件。 |
| [`latex-edit-policy`](rules/latex-edit-policy/RULE.md) | ★ research-pkg | 直接修语法。实质改动在相邻的带日期注释中保留 LaTeX 原文。 |
| [`chinese-output`](rules/chinese-output/RULE.md) | personal | 默认用中文答复，交付物按指定语言。 |
| [`human-readable-output`](rules/human-readable-output/RULE.md) | personal | 用读者能理解的语言解释结果和下一步。 |
| [`clickable-links`](rules/clickable-links/RULE.md) | personal | 给出可打开的链接，公开文档避免本机私有路径。 |
| [`bilingual-docs`](rules/bilingual-docs/RULE.md) | optional | 中英文指南成对更新，保留互链。 |
| [`business-doc-standards`](rules/business-doc-standards/RULE.md) | personal | 融资报告解释术语，归档权威来源，按受众币种提供可复算数字。 |
| [`end-of-turn-marker`](rules/end-of-turn-marker/RULE.md) | personal | 需要状态标记且格式允许时才添加。 |
| [`plugin-preflight`](rules/plugin-preflight/RULE.md) | universal | 核对所需插件的来源、可用性、兼容性与权限。 |
| [`tool-proactivity`](rules/tool-proactivity/RULE.md) | personal | 工具有帮助且已获授权时主动使用。 |
| [`no-reread-files`](rules/no-reread-files/RULE.md) | personal | 复用可靠信息，发生变化时重查受影响的部分。 |
| [`ui-iteration-loop`](rules/ui-iteration-loop/RULE.md) | ui-project | 下一轮修改前把实际渲染和参考图对照。 |
| [`multi-round-redesign`](rules/multi-round-redesign/RULE.md) | ui-project | 根据需求和实测差距决定迭代轮次。 |
| [`design-artifacts`](rules/design-artifacts/RULE.md) | personal | 为待评审的设计提供可测试端点、预览或截图。 |
| [`design-modes`](rules/design-modes/RULE.md) | personal | 根据风险与目标选择设计和验证深度。 |
| [`test-first`](rules/test-first/RULE.md) | personal | 先明确可观察行为和能推翻判断的用例。 |
| [`regression-test-on-bugfix`](rules/regression-test-on-bugfix/RULE.md) | universal | 复现失败，修复后用同一个测试证明通过。 |
| [`root-cause-before-fix`](rules/root-cause-before-fix/RULE.md) | personal | 从症状追查根因，发生回归时检查历史。 |
| [`fallback-discipline`](rules/fallback-discipline/RULE.md) | personal | 备用路径掩盖主操作失败时，明确报告触发原因。 |
| [`incremental-delivery`](rules/incremental-delivery/RULE.md) | universal | 各独立成果达到可用状态时分别验证。 |
| [`parity-restoration`](rules/parity-restoration/RULE.md) | universal | 逐项对照组件，保护参照环境。 |
| [`commit-discipline`](rules/commit-discipline/RULE.md) | universal | 获准提交时使用说明原因的约定式消息。 |
| [`deploy-process`](rules/deploy-process/RULE.md) | optional | 获准部署时准备备份和回退方案。 |
| [`ai-provenance`](rules/ai-provenance/RULE.md) | universal | 标注生成工具、模型、推理强度和日期，提交时附尾注。 |

## 可复用技能
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

下表列出共享清单的 24 项，含[通用目录](skills/general/SKILL.md)中的 11 项。首列的 Codex 链接指向宿主包装技能。**显式调用**表示在 Codex 中需要直接指定。其余入口能否被调用取决于发现结果、任务范围和宿主设置。

| 源文件与包装技能 | 场景 | 具体用途 |
|---|---|---|
| [`init-agent-config`](setup/init-agent-config/SKILL.md) | Claude 设置 | 检查新建或已有项目，列出建议的指令、技能链接和可选钩子。 |
| [`init-codex-config`](skills/init-codex-config/SKILL.md) | Codex 设置 | 结合已有设置规划 `AGENTS.md`、`.codex/hooks.json` 和 `.agents/skills`。 |
| [`agent-config-adapter`](skills/agent-config-adapter/SKILL.md) | 跨宿主迁移 | 映射指令、权限、工具与模型选择，提前列出目标端缺少的能力。 |
| [`code-verifier`](skills/general/code-verifier/SKILL.md) · [Codex](skills/code-verifier/SKILL.md) | 执行结果 | 查跳过的测试、过期产物及成功退出却没有收集用例的命令。 |
| [`research-critic`](skills/general/research-critic/SKILL.md) · [Codex](skills/research-critic/SKILL.md) | 科研判断 | 从可证伪性、设计、对照、泄漏、结论与其他解释六方面审查。纯润色时跳过。 |
| [`doc-writing`](skills/doc-writing/SKILL.md) | 写作 | 编辑论文、答辩回复、项目书、商业报告与说明书，保留原定范围、数据和历程。 |
| [`verify-template`](skills/general/verify-template/SKILL.md) · [Codex](skills/verify-template/SKILL.md) | 本地检查 | 用项目已有的 Ruff、mypy、pytest 等命令组成可重复检查。 |
| [`preview-template`](skills/general/preview-template/SKILL.md) · [Codex](skills/preview-template/SKILL.md) | 本地预览 | 选用已有的网页、Vite、`Next.js`、MkDocs 或 Storybook 预览，检查实际页面。 |
| [`verify-visual`](skills/general/verify-visual/SKILL.md) · [Codex](skills/verify-visual/SKILL.md) | **显式调用** | 匹配视口，复现界面问题，对照实测尺寸和实际渲染。 |
| [`figma-design-fetch`](skills/figma-design-fetch/SKILL.md) | 设计交付 | 按请求查单项、提取素材或实现界面。完整复刻时核对画框和连接，提取数值、映射设计变量、实现界面、比对渲染并报告差异。 |
| [`figma-authoring-constraints`](skills/figma-authoring-constraints/SKILL.md) | 设计源文件 | 交付前核对变量、自动布局、组件变体、命名、开发模式和组件映射。 |
| [`task-orchestrator`](skills/task-orchestrator/SKILL.md) | 复杂任务 | 跨步骤或会话记录依赖、决定与证据，从已验证的检查点继续。 |
| [`task-relationship-analysis`](skills/task-relationship-analysis/SKILL.md) | 关联任务 | 找出共同前提、冲突与可安全并行的部分。 |
| [`long-running-tasks`](skills/general/long-running-tasks/SKILL.md) · [Codex](skills/long-running-tasks/SKILL.md) | 长任务 | 保留进程标识，选择有时限的轮询或后台监控，核对完成状态。 |
| [`autopilot`](skills/general/autopilot/SKILL.md) · [Codex](skills/autopilot/SKILL.md) | **显式调用** | 检查或设置被明确要求的计划。一次性执行不留下周期定时器。 |
| [`memory-flywheel`](skills/memory-flywheel/SKILL.md) | 跨会话衔接 | 查找决定或保存获准的简短交接，避免抄录私人草稿。 |
| [`prompt-library`](skills/prompt-library/SKILL.md) | 复用 | 复用去敏模板，只有明确要求时才导入私人历史。 |
| [`privacy-redact`](skills/general/privacy-redact/SKILL.md) · [Codex](skills/privacy-redact/SKILL.md) | 隐私 | 分享前定位个人路径、用户名、令牌和内部代号，核对替换结果。 |
| [`autoresearch-toolfinder`](skills/general/autoresearch-toolfinder/SKILL.md) · [Codex](skills/autoresearch-toolfinder/SKILL.md) | 科研工具 | 从本地目录查找科研工具，单独评估是否安装。 |
| [`agent-update-watcher`](skills/agent-update-watcher/SKILL.md) | 版本变化 | 用提供的快照对照已知版本，指出待验证的变化。 |
| [`tui-installer`](skills/tui-installer/SKILL.md) | 终端 | 先查终端工具和依赖，再选择安装方案。 |
| [`system-cleanup`](skills/general/system-cleanup/SKILL.md) · [Codex](skills/system-cleanup/SKILL.md) | 磁盘空间 | 测量缓存与闲置数据大小，区分空间估算和获准清理。 |
| [`linux-freeze-triage`](skills/general/linux-freeze-triage/SKILL.md) | Linux | 用日志和资源读数区分显示卡顿、资源耗尽和系统冻结。 |
| [`end-of-turn-marker`](skills/end-of-turn-marker/SKILL.md) | **显式调用** | 在精确输出格式允许时提供指定的状态标记。 |

**为什么插件有 25 项？** 在 Codex 的两个渠道中，表内的 `init-agent-config` 只随用户链接提供。插件包含其余 23 项，另加查源目录的 [agent-harness-general](skills/agent-harness-general/SKILL.md) 和排查桌面端会话缺失的 [claude-desktop-sessions](skills/claude-desktop-sessions/SKILL.md)。迁移会话索引需明确要求。名称映射见[生成逻辑](adapters/lib/codex-skills.cjs)。

## 钩子
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

以下 8 项 [Claude Code 钩子方案](hooks/README.md)需注册才运行。启用前检查事件、匹配条件和副作用。

| 方案 | 事件与对象 | 效果 |
|---|---|---|
| [`ruff-format-on-edit`](hooks/ruff-format-on-edit/README.md) | PostToolUse · Write, Edit | 对已编辑的 Python 运行 `ruff format`，再运行 `ruff check --fix`，两步都可能改动文件。 |
| [`jq-validate-json`](hooks/jq-validate-json/README.md) | PostToolUse · Write, Edit | 校验 `locales` 或 `data` 下选定的 JSON，非法内容触发阻断错误。 |
| [`review-gate`](hooks/review-gate/README.md) | UserPromptSubmit, PreToolUse, PostToolUse, Stop | 重置当轮状态、核查发布权限、跟踪改动并在结束时运行本地检查。 |
| [`typecheck-on-edit`](hooks/typecheck-on-edit/README.md) | PostToolUse · Write, Edit | 用 Prettier 格式化 TypeScript，再执行 `tsc --noEmit`，类型错误返回退出码 2。 |
| [`block-env-read`](hooks/block-env-read/README.md) | PreToolUse · Read | 依赖 jq，拦截匹配 `.env`、`.env.*` 和 `*.env` 的读取，放行 example、sample、template、dist 等模板。其他工具需独立控制。 |
| [`ssh-guard`](hooks/ssh-guard/README.md) | PreToolUse · Bash | 阻止短时间内对同一主机轮换用户名，连接前仍要核实主机与凭据。 |
| [`task-ledger`](hooks/task-ledger/README.md) | UserPromptSubmit, Stop | 检查所属会话中的进行中任务，接收明确提供的交接摘要。 |
| [`memory-supervisor`](hooks/memory-supervisor/README.md) | Stop | 需配套技能。启用后统计成功编辑的次数，跳过没有编辑的轮次。 |

用 `node bin/deploy-hooks.mjs --hook block-env-read --enable-new` 预演一项方案，核对注册情况后才加 `--apply`。可选的 [needs-user-stop](hooks/needs-user-stop/README.md) 可能抢先结束其他 Stop 处理器。有强制检查时保持关闭。

**Codex 的 [hooks.json](hooks.json) 有 3 个脚本、5 个注册位置。** [审查脚本](scripts/codex_review_gate.sh)在 Bash 前、匹配工具后及 Stop 时运行。另两项在匹配编辑后运行。[Ruff](scripts/codex_ruff_format_on_edit.sh) 检查 Python，缺少工具时可做语法检查，格式化与修复需单独开启。[jq](scripts/codex_jq_validate_json.sh) 提醒数据或翻译 JSON 错误。请在实际使用的 Codex 配置中核对路径和信任状态。

<a id="推荐清单17-类"></a>

## 推荐清单
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

这 22 份[推荐资料](recommendations/README.md)按任务列出选项。表中示例反映仓库收录内容。安装前检查来源、许可、当前兼容性、数据处理和费用。

| 清单 | 适用场景 | 示例与选择依据 |
|---|---|---|
| [`cc-plugins`](recommendations/cc-plugins.md) | Claude Code | 对照工作流插件、集成与专业工具。 |
| [`cc-marketplaces-and-skill-bundles`](recommendations/cc-marketplaces-and-skill-bundles.md) | Claude Code | 核查第三方市场和技能包的来源。 |
| [`codex-marketplaces`](recommendations/codex-marketplaces.md) | Codex | 查找技能集合，检查重复来源。 |
| [`codex-plugins`](recommendations/codex-plugins.md) | Codex | 对照插件、外部工具及模型上下文协议（MCP）服务。 |
| [`opencode-browsers`](recommendations/opencode-browsers.md) | OpenCode | 比较桌面浏览、Chrome DevTools MCP 与隔离的 Playwright MCP。 |
| [`cli-tools`](recommendations/cli-tools.md) | 命令行 | 查找 jq、gh、ripgrep、fd、uv 与 Ruff。 |
| [`tui-for-agents`](recommendations/tui-for-agents.md) | 终端 | 用 Zellij 或 tmux 配合 lazygit 和 delta 管理会话、查看差异。 |
| [`js-ui-and-design`](recommendations/js-ui-and-design.md) | 界面 | 比较 Lucide、Radix、Chakra UI、D3、visx、Monaco 和 shadcn。 |
| [`js-animation-and-3d`](recommendations/js-animation-and-3d.md) | 动画 | 选择 Motion、GSAP（动画库）、`anime.js`、Lottie、`Three.js`、React Three Fiber 或 MediaPipe。 |
| [`js-build-test-style`](recommendations/js-build-test-style.md) | 前端 | 按需选择 Vite、`Next.js`、Electron、Vitest、Playwright、Storybook 或 Tailwind CSS。 |
| [`js-state-data`](recommendations/js-state-data.md) | 网页应用 | 比较 Pinia、Zustand、SWR（数据请求库）、VueUse、Vue I18n 和 Vue Router。 |
| [`web-auditing`](recommendations/web-auditing.md) | 网站质量 | 用 Chrome DevTools、Lighthouse、pa11y 和 axe-core 检查页面与无障碍性。 |
| [`image-video-pdf`](recommendations/image-video-pdf.md) | 媒体 | 用 sharp、SVGO（矢量图优化工具）、FFmpeg 或 Puppeteer 转换与渲染。 |
| [`docs-tools`](recommendations/docs-tools.md) | 文档 | 比较 MkDocs、Material、ghp-import 和 latexmk。 |
| [`ml-research`](recommendations/ml-research.md) | 实验 | 查阅 Hugging Face Hub、datasets、gpustat、MLflow、Weights & Biases 和 ClearML。 |
| [`orchestra-ml-skills`](recommendations/orchestra-ml-skills.md) | 机器学习 | 在科研技能目录中按任务查找工作流。 |
| [`ai-coding-tools`](recommendations/ai-coding-tools.md) | 开发 | 用 OpenSpec 描述需求，用本地执行证据审查科研结论。 |
| [`cluster-hpc`](recommendations/cluster-hpc.md) | 计算集群 | 依站点策略调整 SLURM（集群作业调度系统） 调度和传输示例。 |
| [`github-actions-frugality`](recommendations/github-actions-frugality.md) | 持续集成 | 检查作业触发条件并[离线估算用量](scripts/actions-budget.mjs)。 |
| [`reference-projects`](recommendations/reference-projects.md) | 示例 | 查阅独立演示和模板结构。 |
| [`apt-packages`](recommendations/reference/apt-packages.md) | 只供查阅 | 查询系统软件包，不自动安装。 |
| [`vscode-extensions`](recommendations/reference/vscode-extensions.md) | 只供查阅 | 对照编辑器扩展，保持配置不变。 |

## 工具链
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| 来源 | 适用场景 | 起点 |
|---|---|---|
| [`python-uv-ruff`](tooling/python-uv-ruff/README.md) | Python | 参考 pyproject 模板配置 uv、Ruff、mypy 和 pytest，按需选择扩展依赖。 |
| [`node-nvm`](tooling/node-nvm/README.md) | 网页与桌面 | 切换版本前对照项目的 `Node.js` 要求和 nvm 环境。 |
| [`permissions-allowlist`](tooling/permissions-allowlist/README.md) | 本机权限 | 把设置片段合并到项目之前，逐项核对所允许的命令模式。 |

## 项目模板
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| 模板 | 用途 | 文件与检查 |
|---|---|---|
| [`research-package-py`](templates/research-package-py/TEMPLATE_README.md) | Python 科研包 | 检查 Claude 指令、pyproject、Ruff 钩子和验证技能。补上程序源码与实际 pytest 用例。 |
| [`personal-cite-static`](templates/personal-cite-static/TEMPLATE_README.md) | 学术主页 | 核对 HTML、双语翻译文件、jq 钩子、预览和视觉检查。验证页面样式与翻译键是否一致。 |
| [`actions-frugal-ci`](templates/actions-frugal-ci/TEMPLATE_README.md) | 已有仓库 | 对照 Git 钩子和 Lefthook 示例，用本地检查减少不必要的 Actions 运行。 |

先在临时目录试填变量。使用 Codex 时，先要求给出 Claude 专用文件的转换建议，再核对差异、运行项目检查。[实操示例](USAGE.zh.md) · [模板索引](templates/README.md)

## 安装技能
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| 技能 | 从哪里开始 | 应用前核对 |
|---|---|---|
| [init-agent-config](setup/init-agent-config/SKILL.md) | Claude Code · `/init-agent-config` | 项目类型、已有 `CLAUDE.md`、所选技能、钩子和文件差异 |
| [init-codex-config](skills/init-codex-config/SKILL.md) | Codex · `/skills` | 指令范围、项目新增链接和拟写入的钩子文件 |
| [agent-config-adapter](skills/agent-config-adapter/SKILL.md) | 源与目标宿主 | 逐项对照能力、不支持的命令、权限和模型路径 |

已有项目可以先说“按 Python 科研包列出拟改文件，保留我现有的钩子，先不写入”。合格的预演会指出冲突，说明每项改动如何验证和撤回。

## 多 Agent 架构
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

从上往下看，同一份资料通过不同入口交给各宿主。清单提供发现入口，实际调用还取决于本机配置与任务。

```mermaid
flowchart TD
    SHARED["共享资料库<br/>32 条规则 · 24 项技能 · 8 项钩子方案<br/>22 份清单 · 3 组工具链 · 3 个模板"]
    SHARED --> CC[".claude-plugin/plugin.json<br/>技能与命令"]
    SHARED --> CX[".codex-plugin/plugin.json<br/>25 个插件入口或 24 个本地链接"]
    SHARED --> OC["opencode.json<br/>指令与单独部署的技能链接"]
    CC --> CLAUDE["Claude Code<br/>按需注册钩子"]
    CX --> CODEX["Codex<br/>4 个角色 · 3 个钩子脚本"]
    OC --> OPENCODE["OpenCode<br/>按版本选择事件"]
    style SHARED fill:#164377,color:#fff
    style CC fill:#105D4A,color:#fff
    style CX fill:#8B4809,color:#fff
    style OC fill:#563D85,color:#fff
```

[Codex 角色](codex/agents/)分别承担探索、审查、实现和机械性操作。委派前核实[模型与权限继承](docs/MODEL_ROUTING.zh.md)。OpenCode 需要对照[项目空闲事件](.opencode/plugin/review-gate.js)与 [V2 服务端处理器](adapters/opencode-v2/review-gate.mjs)，选择匹配版本的一条路径，避免重复通知。

### 如何核验改动
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

```mermaid
flowchart LR
    PREVIEW["预演目标"] --> CHECK{"存在冲突？"}
    CHECK -->|有| KEEP["保留本地改动<br/>对照来源"]
    CHECK -->|无| APPLY["按授权范围应用"]
    KEEP --> PREVIEW
    APPLY --> PROBE["新会话核对来源<br/>运行测试"]
    PROBE -->|通过| DONE["记录证据"]
    PROBE -->|失败| UNDO["只撤回这次改动"]
```

**纯文本模型如何核对界面。** [verify-visual](skills/verify-visual/SKILL.md) 区分截图与检查。可选的[截图脚本](scripts/codex_visual_verify.sh)尝试使用 Playwright 或无头 Chrome，默认视口为 1280×720 和 375×812。脚本可能用到 `npx`，先核对本机工具与网络权限。旧版 Chrome 备用路径会停用浏览器沙箱，且检测与调用的程序名可能不同。优先在隔离环境中渲染可信测试页，逐张检查带时间戳的截图并妥善保管。例如使用纯文本 DeepSeek 配置时，可测量元素是否重叠，或在相同视口和状态下逐像素对比。未检查的视觉细节要单独说明。

## 提交规范
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

提交前需有授权，单独检查已暂存的差异。格式为 `type(scope): description`，范围可省略。[消息钩子](scripts/codex_commit_msg.sh)接受 `feat fix docs style refactor perf test chore ci build revert`，并识别合并和回退消息。写明动机、验证与限制，添加[来源尾注](rules/ai-provenance/RULE.md)。

下例适用于可信副本、Git 默认钩子目录和 Python 3。安装前先读两个脚本。示例只创建缺少的钩子，已设置 `core.hooksPath` 或已有钩子时，先人工核对现有行为。

```sh
if ! git config --get core.hooksPath; then
  hooks=$(git rev-parse --git-path hooks) &&
  test -d "$hooks" &&
  cp -n scripts/codex_commit_msg.sh "$hooks/commit-msg" &&
  cp -n scripts/check_readme.py "$hooks/pre-commit"
fi
```

[README 保护钩子](scripts/check_readme.py)在相关提交前检查暂存内容，与上次提交对照。它只保护已安装钩子的副本，本地钩子可以绕过。还要运行 `npm run check:docs` 并逐项复核删除内容。

## 给维护者
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

这四项仓库维护技能都需明确调用。两列链接分别打开 Claude Code 与 Codex 的指令。

| Claude Code | Codex | 用途 |
|---|---|---|
| [`/new-rule`](.claude/skills/new-rule/SKILL.md) | [`new-rule`](.agents/skills/new-rule/SKILL.md) | 准备元数据、理由、示例和指令片段，核对范围与清单。 |
| [`/new-skill`](.claude/skills/new-skill/SKILL.md) | [`new-skill`](.agents/skills/new-skill/SKILL.md) | 检查重叠，补源技能与必要的包装入口，再验证发现结果。 |
| [`/new-hook`](.claude/skills/new-hook/SKILL.md) | [`new-hook`](.agents/skills/new-hook/SKILL.md) | 检查重复，测试输入与包装逻辑，在隔离环境验证事件。 |
| [`/publish`](.claude/skills/publish/SKILL.md) | [`publish`](.agents/skills/publish/SKILL.md) | 准备版本与验证证据，按授权范围打标签、推送或发布。 |

调整模块时同步更新源清单、生成文件、双语功能清单与首页表格。压缩指南前，逐项对照差异中的示例、图示和历史条目。开头可以简短，正文仍应完整。

```sh
npm run check:manifests
npm run test:projection
npm run check:docs
npm run test:docs
```

请使用临时副本与隔离配置。更多检查见[贡献指南](docs/CONTRIBUTING.zh.md)、[行为评测](docs/SEMANTIC_EVAL.zh.md)与[发布检查](PUBLISHING.zh.md)。

## 构建历程
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

以下原始阶段记录保留当时的数量和行为。当前数量及调用条件以上文为准。

| 阶段 | 日期 | 内容 |
|---|---|---|
| P1–P2 | 2026-04-29 | 基础骨架 + 9 条规则 |
| P3 | 2026-04-29 | 2 个钩子（ruff、jq） |
| P4 | 2026-04-29 | 5 个技能（verify、preview、long-running、verify-visual、privacy-redact） |
| P5 | 2026-04-29 | 12 份推荐清单 |
| P6 | 2026-04-29 | 3 类工具偏好 |
| P7 | 2026-04-29 | 2 个项目模板 |
| P8 | 2026-04-29 | 安装技能 |
| P9 | 2026-04-29 | LICENSE + 元技能 + 发布 |
| P10 | 2026-05 | 插件打包，新增规则（writing-style、end-of-turn-marker 等） |
| P11 | 2026-07-08 | Codex 适配：.codex-plugin、12 个包装技能、[hooks.json](hooks.json)、安装/验证/更新脚本 |
| P12 | 2026-07-08 | 多 Agent 重命名（agent-harness）、review-gate Stop 钩子、非视觉模型视觉验证、code-verifier 自动加载、约定式提交强制执行 |
| P13 | 2026-07-14 | Codex 运行时对账：可复现的 20 技能安装、用户 hooks、自定义 Agents、模型分层、Admin 安装与 MCP 认证语义 |

### P13 之后的变更
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| 日期 | 提交 | 修改与影响 |
|---|---|---|
| 2026-07-17 | [29b9aca](https://github.com/jajupmochi/agent-harness/commit/29b9aca76d81a3f10efda43a2098f58d13a31bab) | 补充根因追查和备用路径说明。 |
| 2026-07-18 | [044b162](https://github.com/jajupmochi/agent-harness/commit/044b16275f28969ec3b9d4a7272b34b2eb38d40d) | 加入原生能力优先与任务证据记录。 |
| 2026-07-19 | [18a6c43](https://github.com/jajupmochi/agent-harness/commit/18a6c43298b52348f5b7376a5cd8cfa69a1ec2f2) | 提供独立的钩子部署工具。 |
| 2026-07-21 | [157d540](https://github.com/jajupmochi/agent-harness/commit/157d5404de2993cb44abead4e0d49eebdbfe4b64) | 记录部署前的备份要求。 |
| 2026-07-24 | [8d2fd58](https://github.com/jajupmochi/agent-harness/commit/8d2fd58befcbe7efa561d395694c5a9adb922566) | 补充 Claude Desktop 缺少命令行会话时的排查。 |
| 2026-07-24 | [618a60a](https://github.com/jajupmochi/agent-harness/commit/618a60a3b4e0bc892cd9f7fcf7d70fcbb978fca0) | 修正含空格文件路径的呈现方式。 |
| 2026-09-22 | [0e91ebf](https://github.com/jajupmochi/agent-harness/commit/0e91ebf38f4f47eb8b1f0223ae44129df8b19f7d) | 记录浏览器会话归属及 OpenCode 浏览器选择。 |
| 2026-09-22 | [728b910](https://github.com/jajupmochi/agent-harness/commit/728b91069708dbdfc3ba4398a5c1de46ad2682c5) | 汇总商业文档的证据与财务要求。 |
| 2026-11-22 | [ad4cc8f](https://github.com/jajupmochi/agent-harness/commit/ad4cc8f10d6549e4b06b153d7f25cb6ecaf4c053) | 增加 AI 生成代码与文档的来源标注。 |
| 2026-12-27 | [79fb217](https://github.com/jajupmochi/agent-harness/commit/79fb217919ab115140b83fef244882bd1cf765c2) | 0.2.0 引入自适应与严格模式、24 个 Codex 链接、本地审查默认行为及写作评测。中英文首页保留架构图和历程。 |
| 2026-12-28 | [ea2d6d3](https://github.com/jajupmochi/agent-harness/commit/ea2d6d3aa0dbc5594fe83ee03289f4864ff95b28) | 0.2.1 保护已有技能和钩子，分开单次执行与周期调度，新增本地审计。精简首页时删去了详细表格、架构图和构建历程。 |
| 2026-12-28 | 文档修复 | 恢复双语正文，按当前能力更新图示，增加暂存内容防删检查。插件版本保持不变。 |
| 2026-12-28 | [能力分级与实测](docs/CAPABILITY_GUIDE.zh.md) | 新增按模型快照、宿主版本、实际推理档位和任务域区分的离线选择器。区分权限、工具故障和真实失误。按需使用专业流程，保留旧文档和范例。 |
| 2026-12-28 | [跨会话反馈](docs/CAPABILITY_GUIDE.zh.md#跨会话反馈) | 增加中英文 118 条选型对照、120 条迁移对照、技能误触发和点名调用测试。独立验收后按条件复用成绩，提示反复拖累结果时撤去提示。 |
| 2026-12-28 | [排除选项位置偏差](docs/CAPABILITY_GUIDE.zh.md#排除选项位置偏差) | 旧版单次选择只用于诊断。轮换三个选项，含义一致才计一票。 |

[完整提交历史](https://github.com/jajupmochi/agent-harness/commits/main/) · [0.2.0 差异](https://github.com/jajupmochi/agent-harness/compare/ad4cc8f...79fb217) · [0.2.1 差异](https://github.com/jajupmochi/agent-harness/compare/79fb217...ea2d6d3)

## 贡献
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

请先[建立议题](https://github.com/jajupmochi/agent-harness/issues)，欢迎提交合并请求。[贡献指南](docs/CONTRIBUTING.zh.md)说明源清单登记、示例、双语同步和测试。

## 许可
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

采用 MIT（麻省理工学院）许可。LICENSE（许可文件）中列有[条款和声明](LICENSE)。

## 深入了解
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

[功能清单](INVENTORY.zh.md)列出已登记的规则、技能、钩子和模板。技能找不到、审查意外触发或偏好未更新时，请查[用户指南](docs/USER_GUIDE.zh.md)。适配工具请看[跨宿主指南](docs/MULTI_AGENT_GUIDE.zh.md)。

源码中的软件包和 Claude 插件版本为 `0.2.1`，Codex 为 `0.2.1+codex.20261228`。已安装版本可能不同。参见[许可证](LICENSE)。

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
此前的结果保留在 [0.2.0 版本记录](docs/ADAPTIVE_RELEASE.zh.md)和[初次审计](docs/strategy/AUDIT_REPORT_2026-12-27.zh.md)。
