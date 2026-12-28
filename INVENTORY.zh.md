> **语言：** [English](INVENTORY.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# 功能清单

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
[能力分级与实测](docs/CAPABILITY_GUIDE.zh.md)说明如何在直接执行、一句工具提示和具体检查步骤之间选择。保留用户偏好和必要审查。弱项按实际结果加强，工具故障单独诊断。

[设置与回退](USAGE.zh.md) · [宿主审计](docs/HOST_AUDIT.zh.md) · [模型权限](docs/MODEL_ROUTING.zh.md) · [评测](docs/SEMANTIC_EVAL.zh.md) · [可移植性](docs/SKILL_PORTABILITY.zh.md)

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
历史证据见 [0.2.0 版本记录](docs/ADAPTIVE_RELEASE.zh.md)和[初次审计](docs/strategy/AUDIT_REPORT_2026-12-27.zh.md)。

## 目录

- [当前状态](#当前状态)
- [规则](#规则)
- [技能](#技能)
- [钩子](#钩子)
- [推荐清单](#推荐清单)
- [工具链](#工具链)
- [模板](#模板)
- [项目设置](#项目设置)
- [仓库工具](#仓库工具)
- [Codex 适配](#codex-适配)

## 当前状态

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
**源码版本**　软件包和 Claude 插件为 `0.2.1`，Codex 插件为 `0.2.1+codex.20261228`。发布流程见[发布检查](PUBLISHING.zh.md)。已安装版本可能不同。

[源清单](adapters/manifest.source.json)登记了 32 条规则、24 项技能、8 个钩子、22 项推荐、3 组工具链及 3 个模板。`npm run check:manifests` 核对生成文件。

`npm run --silent audit:local` 需要 Python 3.11 或更高版本与 PyYAML。它读取用户技能目录，汇总 Codex 和 Claude Code 的启用配置，报告元数据和链接问题。它无法判断某次会话实际加载或调用了哪个来源。

## 规则
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

共享[配置](docs/CONSUMPTION.zh.md)选用 10 段指令，其他规则按需选择。适用范围只说明何时有帮助，不授予发布、同步数据或更改设置的权限。

| 规则 | Scope | 一句话 |
|---|---|---|
| [`native-capability-first`](rules/native-capability-first/RULE.md) | universal | 优先采用能验证结果的原生能力，保留用户选择、隐私和安全检查。 |
| [`chinese-output`](rules/chinese-output/RULE.md) | personal | 说明默认使用中文，交付内容遵守指定语言。 |
| [`pre-edit-confirmation`](rules/pre-edit-confirmation/RULE.md) | universal | 已授权、可逆的小修直接做。范围不明、不可逆操作和显式严格模式需要确认。 |
| [`no-ssh-username-probing`](rules/no-ssh-username-probing/RULE.md) | universal | 连接前核对准确账号、端口和凭据。失败后诊断原因，禁止轮试用户名。 |
| [`root-cause-before-fix`](rules/root-cause-before-fix/RULE.md) | personal | 复现失败并追查根因。需要解释回归发生的时间时，再核对版本历史。 |
| [`ai-provenance`](rules/ai-provenance/RULE.md) | universal | 所有 AI 生成的代码块和文档块都标注所用工具、模型、版本和推理强度（行内注释加提交尾注），便于审计 |
| [`fallback-discipline`](rules/fallback-discipline/RULE.md) | personal | fallback / `pass` / 吞异常按场景判定：生产环境允许但必须记录触发点+主路径为何失败；测试/开发默认有罪——当场修或大声抛出，绝不静默藏 bug。分界问题："这个 fallback 触发了，有人会发现吗？" |
| [`phased-planning`](rules/phased-planning/RULE.md) | universal | 复杂任务按依赖和风险规划，在指定检查点暂停。 |
| [`plugin-preflight`](rules/plugin-preflight/RULE.md) | universal | 按需核对可用性、兼容性和权限。 |
| [`ui-iteration-loop`](rules/ui-iteration-loop/RULE.md) | ui-project | 对照实际渲染和参考图，按可见差距调整。 |
| [`output-brevity`](rules/output-brevity/RULE.md) | personal | 先给结论，遵守精确的输出要求。 |
| [`human-readable-output`](rules/human-readable-output/RULE.md) | personal | 按要求直接给出简短可用的答案。 |
| [`writing-style`](rules/writing-style/RULE.md) | personal | 保留原意、限定条件和专业术语，只改指定范围。 |
| [`tool-proactivity`](rules/tool-proactivity/RULE.md) | personal | 按任务需要选用已授权的工具。 |
| [`browser-session-hygiene`](rules/browser-session-hygiene/RULE.md) | personal | agent 打开的浏览器标签页在任务结束时自行关闭；登录态浏览只读；按任务选择 chrome-devtools 或 Playwright。配套文档：`recommendations/opencode-browsers.md` |
| [`business-doc-standards`](rules/business-doc-standards/RULE.md) | personal | 面向非商业背景创始人的商业/融资文档规范：教材口吻、按受众选币种、只用权威外部来源、引用可点击且网页本地备份（文件名带抓取日期）、缩写全称表、数字可复算、交付阅读指南 |
| [`no-reread-files`](rules/no-reread-files/RULE.md) | personal | 复用可靠上下文，证据变化时重新核对相关细节。 |
| [`bilingual-docs`](rules/bilingual-docs/RULE.md) | optional | `NAME.md` + `NAME.zh.md` 双语文档约定。项目可通过 `setup/init-agent-config` 自主选择。 |
| [`end-of-turn-marker`](rules/end-of-turn-marker/RULE.md) | personal | 流程需要时才加标记，精确格式优先。 |
| [`always-on-verification`](rules/always-on-verification/RULE.md) | research-pkg | 结论要有对应验证，对研究判断主动检查其他解释。 |
| [`autorun-mode`](rules/autorun-mode/RULE.md) | personal | 连续完成授权范围内的工作和验证，不自动发布或改全局设置。 |
| [`multi-round-redesign`](rules/multi-round-redesign/RULE.md) | ui-project | 依据用户要求和实际差距决定轮数。 |
| [`latex-edit-policy`](rules/latex-edit-policy/RULE.md) | research-pkg | 编辑 `.tex`/`.sty`/`.cls`/`.bib` 时：hard fix 直接改；soft（内容）改动注释保留原文不删，打 `% [orig YYYY-MM-DD]` 内联备份（LaTeX 内容编辑场景覆盖 output-brevity） |
| [`clickable-links`](rules/clickable-links/RULE.md) | personal | 每一处 commit / 文件 / 行 / PR / 文档 / 来源引用都是完整可点击链接——绝不用裸 hash、半截路径或残缺 URL |
| [`design-artifacts`](rules/design-artifacts/RULE.md) | personal | 设计了 API / UI？列出端点 + 可点击的本地测试链接（Swagger/Storybook）+ 给出实时预览链接 + 附截图——文档和小结里都要 |
| [`test-first`](rules/test-first/RULE.md) | personal | 围绕实际改动设计测试，用回归验证修复，按风险扩大检查范围。 |
| [`design-modes`](rules/design-modes/RULE.md) | personal | 按目标和风险选择验证强度。 |
| [`regression-test-on-bugfix`](rules/regression-test-on-bugfix/RULE.md) | universal | 每个 bug 修复必须附回归测试：旧代码上失败、修复后通过（红→绿）；没有它的行为修复不算完成 |
| [`incremental-delivery`](rules/incremental-delivery/RULE.md) | universal | 独立部分完成后分别核验并汇报，发布需获得授权。 |
| [`parity-restoration`](rules/parity-restoration/RULE.md) | universal | 逐项比较组件并分类差异，保持参考环境不变，只更改获准目标。 |
| [`commit-discipline`](rules/commit-discipline/RULE.md) | universal | 获准提交时使用含义明确的约定式消息。启用校验前先检查已有钩子。 |
| [`deploy-process`](rules/deploy-process/RULE.md) | optional | 已授权的部署流程和备份。 |

详见 [`rules/README.md`](rules/README.md)（用法说明 + scope 标签定义）。

## 技能
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

下表列出 23 项技能，加上[项目设置](#项目设置)中的 `init-agent-config` 共 24 项。以宿主实际列出的名称和路径为准。即使没有登记对应的斜杠命令，仍可按项目改编模板。`.agents/skills/` 下的四项维护技能仅用于本仓库。

| 技能 | 分组 | 适用情形 | 用途 |
|---|---|---|---|
| [`verify-template`](skills/general/verify-template/SKILL.md) | general | 项目模板 | 按项目现有测试命令定制本地验证流程。 |
| [`preview-template`](skills/general/preview-template/SKILL.md) | general | 项目模板 | 选用项目已有的预览命令，核对权限并关闭自己启动的服务。 |
| [`long-running-tasks`](skills/general/long-running-tasks/SKILL.md) | general | 长任务 | 按宿主能力选用超时、后台任务或监控。 |
| [`verify-visual`](skills/general/verify-visual/SKILL.md) | general | Codex 显式调用 | 根据参考图检查实际渲染。 |
| [`privacy-redact`](skills/general/privacy-redact/SKILL.md) | general | 隐私检查 | 分享前识别并脱敏敏感路径、账号信息和凭据。 |
| [`code-verifier`](skills/general/code-verifier/SKILL.md) | general | 执行结果 | 核验命令、实际输出、退出码与测试是否覆盖结论。 |
| [`research-critic`](skills/general/research-critic/SKILL.md) | general | 科研判断 | 核对方法、对照与结论依据。普通校对无需科研审查。 |
| [`system-cleanup`](skills/general/system-cleanup/SKILL.md) | general | 磁盘空间不足 | 诊断磁盘占用，将只读检查与获准清理分开。 |
| [`linux-freeze-triage`](skills/general/linux-freeze-triage/SKILL.md) | general | Linux 卡顿 | 根据证据排查显示、资源不足和驱动问题。 |
| [`figma-design-fetch`](skills/figma-design-fetch/SKILL.md) | general | 设计交接 | 使用已核准的 Figma 连接查看指定节点，对照实现。 |
| [`figma-authoring-constraints`](skills/figma-authoring-constraints/SKILL.md) | general | Figma 设计 | 核对变量、布局、组件和设计令牌。 |
| [`autoresearch-toolfinder`](skills/general/autoresearch-toolfinder/SKILL.md) | general | 工具选型 | 查询已有的本地科研工具索引。远程刷新需另行授权。 |
| [`autopilot`](skills/general/autopilot/SKILL.md) | general | Codex 显式调用 | 检查或配置明确要求的日程。一次性任务无需定时器。 |
| [`doc-writing`](skills/doc-writing/SKILL.md) | general | 按需 | 项目文档、项目书与论文。简短润色保留原意，按需读取[学术编辑参考](skills/doc-writing/references/academic-editing.md)。 |
| [`task-orchestrator`](skills/task-orchestrator/SKILL.md) | general | 按需 | 仅为复杂依赖、高风险和跨会话工作安排计划与验证。 |
| [`task-relationship-analysis`](skills/task-relationship-analysis/SKILL.md) | general | 任务相互影响时 | 梳理共享依赖、冲突与执行顺序。三项以上的独立修改也可直接做，只有明确要求或依赖交错时才列矩阵。 |
| [`memory-flywheel`](skills/memory-flywheel/SKILL.md) | general | 按需 | 回顾决定，或按授权保存简短交接摘要。 |
| [`prompt-library`](skills/prompt-library/SKILL.md) | general | 按需 | 复用脱敏提示词，仅在明确要求时导入私人历史。 |
| [`agent-update-watcher`](skills/agent-update-watcher/SKILL.md) | general | 版本比对 | 比对提供的快照与已记录版本。获取更新是独立步骤。 |
| [`tui-installer`](skills/tui-installer/SKILL.md) | general | 终端工具 | 在制定安装方案前先核查终端工具。 |
| [`agent-config-adapter`](skills/agent-config-adapter/SKILL.md) | general | 宿主迁移 | 在不同宿主间适配指令与权限，保留明确的模型设置。 |
| [`init-codex-config`](skills/init-codex-config/SKILL.md) | general | Codex 项目配置 | 提出项目指令、技能和可选钩子的配置方案，保留现有 Claude 设置。 |
| [`end-of-turn-marker`](skills/end-of-turn-marker/SKILL.md) | general | Codex 显式调用 | 按要求加状态标记，精确格式优先。 |

详见 [`skills/README.md`](skills/README.md)。

## 钩子
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

清单登记了 8 个钩子，另有一个 Claude Stop 覆盖项。用 `node bin/deploy-hooks.mjs --hook review-gate` 预演一个钩子，并核对[宿主限制](USAGE.zh.md#claude-code)。下表列出 Claude 方案，Codex 行为见 [Codex 适配](#codex-适配)。

| 钩子 | Event | Matcher | Context | 一句话 |
|---|---|---|---|---|
| [`ruff-format-on-edit`](hooks/ruff-format-on-edit/README.md) | `PostToolUse` | `Write\|Edit` | research-pkg / 任何 Python 项目 | Claude 编辑 `*.py` 后用 ruff 自动格式化 |
| [`jq-validate-json`](hooks/jq-validate-json/README.md) | `PostToolUse` | `Write\|Edit` | static-site / JSON 配置项目 | Claude 写入指定路径下无效 JSON 时拦截下次工具调用 |
| [`typecheck-on-edit`](hooks/typecheck-on-edit/README.md) | `PostToolUse` | `Write\|Edit` | 前端 / TypeScript | `.ts(x)` 编辑后跑 prettier + `tsc --noEmit`；**类型错误 exit 2 阻断本轮**（Figma→代码质量脊梁） |
| [`block-env-read`](hooks/block-env-read/README.md) | `PreToolUse` | `Read` | 任何含密钥的仓库 | 阻止读 `.env*`，密钥不进 transcript（exit 2） |
| [`ssh-guard`](hooks/ssh-guard/README.md) | `PreToolUse` | `Bash` | 任何需要 SSH 访问主机的项目 | 拦截 SSH 用户名试探（一次连击里出现第 2 个不同的 `user@host`）——正是会触发 fail2ban 把你 IP 封掉的模式；强制执行 `no-ssh-username-probing`（exit 2） |
| [`review-gate`](hooks/review-gate/README.md) | Claude `UserPromptSubmit`、`PreToolUse`、`PostToolUse`、`Stop` | `Write`、`Edit`、`Bash` | 代码变更 | 重置跟踪、检查发布权限、本轮提醒审查，停止时默认仅做本地检查。阻断式审查需另选。 |
| [`task-ledger`](hooks/task-ledger/README.md) | Stop + UserPromptSubmit | — | 活动轮次 | 按会话检查证据，仅捕获显式记账的摘要。旧轮次可能仍按项目共享。 |
| [`memory-supervisor`](hooks/memory-supervisor/README.md) | Stop | — | 显式开启 | 启用后默认只汇总活动计数。 |
| [`needs-user-stop`](hooks/needs-user-stop/README.md) | Stop | — | Claude | 排除在通用部署之外，存在强制审查时保持关闭。 |

参见[钩子安装](hooks/README.md)和[跨宿主指南](docs/MULTI_AGENT_GUIDE.zh.md)。Codex 需注册 [`hooks.json`](hooks.json) 的三个事件。旧版只注册 Stop 时，无法判断哪些编辑属于当前轮次。

Codex 的 [Ruff](scripts/codex_ruff_format_on_edit.sh) 与 [JSON](scripts/codex_jq_validate_json.sh) 检查默认只在本地运行，不下载工具，也不改写文件。缺少 Ruff 时仅检查 Python 语法。获准改写后，在安装的 Ruff 命令中显式加 `--format` 启用格式化，或加 `--fix` 启用安全修复。

## 推荐清单

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
[源清单](adapters/manifest.source.json)登记了 20 份推荐清单和两张参考表。使用前核对当前可用性、价格与权限。场景标签只说明适用范围。

| 文件 | Context | 覆盖 |
|---|---|---|
| [cc-plugins.md](recommendations/cc-plugins.md) | 可选 | 按用途整理的 Claude Code 插件。 |
| [cc-marketplaces-and-skill-bundles.md](recommendations/cc-marketplaces-and-skill-bundles.md) | 可选 | 市场和技能包参考资料。启用前先核对来源。 |
| [cli-tools.md](recommendations/cli-tools.md) | 按需 | 系统 CLI（jq、gh、ripgrep、fd 等）+ Python 用户级 CLI（uv、ruff、mkdocs、hf 等） |
| [js-ui-and-design.md](recommendations/js-ui-and-design.md) | ui-project | Lucide、Radix 全套、**Chakra UI**、lenis、d3、visx、recharts、monaco、tanstack/table、shadcn；图标浏览器（**yesicon.app**、**svgl.app**） |
| [js-animation-and-3d.md](recommendations/js-animation-and-3d.md) | ui-project + 3d-or-animation | motion、gsap、**`anime.js`**、lottie-react、tailwindcss-animate、**math-curve-loaders**；three、R3F（react-three-fiber）、drei、mediapipe；**动效图标库**（itshover、useanimations）；**HTML→视频**（HyperFrames、Remotion）；**React Native motion** |
| [js-build-test-style.md](recommendations/js-build-test-style.md) | ui-project | vite、next、electron、vitest、playwright、storybook、tailwindcss、prettier |
| [js-state-data.md](recommendations/js-state-data.md) | ui-project | pinia、zustand、swr、vueuse、vue-i18n、vue-router、next-themes |
| [web-auditing.md](recommendations/web-auditing.md) | static-site / web-perf | chrome-devtools MCP（默认）、lighthouse CLI、lhci、pa11y、axe-core |
| [image-video-pdf.md](recommendations/image-video-pdf.md) | image-or-video-work | sharp、svgo、imagemin、ffmpeg（apt）、puppeteer |
| [docs-tools.md](recommendations/docs-tools.md) | docs-site | mkdocs + material、ghp-import、latexmk（apt） |
| [ml-research.md](recommendations/ml-research.md) | ml-research | huggingface_hub[cli]、datasets、gpustat、kaleido、selenium；**实验跟踪平台**（MLflow、Weights & Biases、ClearML） |
| [orchestra-ml-skills.md](recommendations/orchestra-ml-skills.md) | ml-research | 机器学习工作流程与科研工具目录。 |
| [ai-coding-tools.md](recommendations/ai-coding-tools.md) | optional | Spec-driven 脚手架（**OpenSpec**）+ 论文 review（**paperreview.ai**） |
| [cluster-hpc.md](recommendations/cluster-hpc.md) | optional | 集群调度示例。使用前核实站点政策。 |
| [reference-projects.md](recommendations/reference-projects.md) | optional | 用于研究项目结构和实现取舍的示例。 |
| [github-actions-frugality.md](recommendations/github-actions-frugality.md) | 含工作流的仓库 | 工作流成本控制、[起步文件](templates/actions-frugal-ci/TEMPLATE_README.md)和[离线估算](scripts/actions-budget.mjs)。 |
| [tui-for-agents.md](recommendations/tui-for-agents.md) | agent-workflow / terminal-first | 同时驱动多个编码 agent 的终端栈（claude-squad + Zellij/tmux + lazygit + delta），覆盖多 session、子 agent、diff 审阅和人在环，并如实写出 agent 之间互动的缺口 |
| [codex-marketplaces.md](recommendations/codex-marketplaces.md) | codex | Codex 的第三方 marketplace、skill bundle 与精选集合 |
| [codex-plugins.md](recommendations/codex-plugins.md) | codex | 按需选择适合当前任务且权限允许的插件、MCP 服务器和外部工具。 |
| [opencode-browsers.md](recommendations/opencode-browsers.md) | opencode | OpenCode CLI session 的浏览器通路：内置浏览器（仅桌面应用）、chrome-devtools MCP `--autoConnect` 直连用户 Chrome、Playwright MCP；2026-09-22 在 OpenCode v2.0.12 实测 |
| [reference/apt-packages.md](recommendations/reference/apt-packages.md) | 查阅 | apt 包知识表——绝不自动安装 |
| [reference/vscode-extensions.md](recommendations/reference/vscode-extensions.md) | 查阅 | VS Code 扩展知识表——绝不自动安装；CC-friendly 默认值已标注 |

[推荐索引](recommendations/README.md)供查阅，不会自动安装软件。

## 工具链

共三组工具链，可按需查阅。

| 目录 | Context | 给出什么 |
|---|---|---|
| [python-uv-ruff/](tooling/python-uv-ruff/README.md) | research-pkg | `uv` + `ruff` 安装步骤 + 标准 `pyproject.template.toml`（extras、ruff 配置、mypy、pytest） |
| [node-nvm/](tooling/node-nvm/README.md) | ui-project、electron-or-desktop | nvm 安装 + Node 22 LTS（长期支持版）+ 最小化全局包哲学 + scaffold 指引 |
| [permissions-allowlist/](tooling/permissions-allowlist/README.md) | 按需 | `settings.local.snippet.json`：从真实项目里提炼的常见安全 Bash 白名单 |

详见 [`tooling/README.md`](tooling/README.md)。

## 模板

两个起步模板及一套可选工作流。

| 模板 | 项目类型 | 包含 |
|---|---|---|
| [research-package-py/](templates/research-package-py/TEMPLATE_README.md) | Python 研究包（uv + ruff + pytest） | `CLAUDE.template.md`、`pyproject.template.toml`（含研究 extras：torch/data/logging）、`.gitignore`、`.claude/settings.template.json`（ruff 格式化钩子）、`.claude/skills/verify/` |
| [personal-cite-static/](templates/personal-cite-static/TEMPLATE_README.md) | 静态个人学术主页（HTML/CSS/JS、i18n、双语） | `CLAUDE.template.md`（双语 + 视觉验证 + 迭代 round 文件约定）、`index.template.html`（i18n）、`locales/{en,zh}.template.json`、`.gitignore`、`.claude/settings.template.json`（jq JSON 校验钩子）、`.claude/skills/{preview,verify-visual,i18n-sync}/` |
| [actions-frugal-ci/](templates/actions-frugal-ci/TEMPLATE_README.md) | 任何用 GitHub Actions 的仓库（附加件，不是起手模板） | 工作流成本控制、[起步文件](templates/actions-frugal-ci/TEMPLATE_README.md)和[离线估算](scripts/actions-budget.mjs)。 |

在临时项目预览[模板](templates/README.md)，只填入核实过的项目值。

## 项目设置
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->


| 技能 | 用途 |
|---|---|
| [`init-agent-config`](setup/init-agent-config/SKILL.md) | 根据项目现状和要求提出 Claude 项目文件方案，保留已有设置，只询问会影响结果的选择。实际发现情况需另查。 |

详见 [`setup/README.md`](setup/README.md)。

## 仓库工具

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
从可信仓库运行这些工具。逐项核对写入选项的影响。
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

| 脚本 | 作用 |
|---|---|
| `npm run --silent audit:local` | 只读检查本地技能来源、元数据与重名。 |
| `npm run check:docs` | 检查本地文档链接、锚点与指定入口。 |
| [`bin/install.js`](bin/install.js) | 用 `--dry-run` 预演 Claude 初始化技能。真实运行可克隆仓库并创建用户链接。 |
| [`bin/deploy-hooks.mjs`](bin/deploy-hooks.mjs) | 预演 Claude 钩子改动。新增登记需点名并显式选择。 |
| [`build.mjs`](build.mjs) | 从 [`adapters/manifest.source.json`](adapters/manifest.source.json) 生成各 agent 的 manifest。`--check` 在生成结果与源漂移时以非零码退出 |
| [`bin/deploy-skills.mjs`](bin/deploy-skills.mjs) | 默认预演 Claude Code 与 OpenCode 的技能链接，`--apply` 才写入。 |
| [`bin/rule-activation.mjs`](bin/rule-activation.mjs) | 检查选定的指令。用 `--apply --dry-run` 预演 Claude Code 或 Codex 托管块。OpenCode 使用明确列出的路径。 |
| [`bin/harness-feedback.mjs`](bin/harness-feedback.mjs) | 按需记下简短的脱敏建议。跳过某项功能不会自动写入记录。 |
| [`bin/capability-receipt.mjs`](bin/capability-receipt.mjs) | 只查获准访问的本地证据。匹配特征无法单独证明质量。会话记录需保密。 |
| [`scripts/actions-budget.mjs`](scripts/actions-budget.mjs) | 对仓库的 GitHub Actions workflow 做离线预算检查——PR 更新、合并、定时各会触发什么，计费分钟数下限，以及缺少 paths 过滤、用了非 Linux runner 之类的发现 |
| [`hooks/review-gate/scripts/statsbar.sh`](hooks/review-gate/scripts/statsbar.sh) | 把计数拆解渲染成对齐柱状图的共享渲染器，让 review-gate 和 task-ledger 在终端和 Markdown 里给出同一种形状 |

## Codex 适配
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

参见 [Codex 设置与回退](USAGE.zh.md#codex-本地激活)。宿主可能继续使用旧插件缓存。

| 条目 | 用途 |
|---|---|
| [`.codex-plugin/plugin.json`](.codex-plugin/plugin.json) | 生成的 25 个独立技能目录。 |
| [`hooks.json`](hooks.json) | 为 Codex 的 `PreToolUse`、`PostToolUse` 和 `Stop` 生成绝对命令路径。[适配脚本](scripts/codex_review_gate.sh)调用 [`codex_turn.py`](hooks/review-gate/scripts/codex_turn.py)。 |
| [`codex/`](codex) | 用户指导、4 个自定义 Agent 和只供审阅的模型/MCP 配置示例 |
| [`skills/init-codex-config`](skills/init-codex-config/SKILL.md) | 通过 `AGENTS.md`、`.codex/hooks.json` 和 `.agents/skills` 配置 Codex 项目 |
| [`skills/agent-config-adapter`](skills/agent-config-adapter/SKILL.md) | 把一套 agent 配置适配到另一个 agent / 模型路由的通用流程 |
| [`scripts/install-codex-local.js`](scripts/install-codex-local.js) | `--dry-run` 预演。完整运行写入 24 个链接、市场登记、指令、钩子与 4 个角色。插件另行启用，25 项中有 23 项与链接同名。 |
| [`scripts/verify-codex-adapter.js`](scripts/verify-codex-adapter.js) | 与隔离安装器、模型路由、ruff 和 review-gate 测试组合的结构验证 |
| [`scripts/codex-update-safe.js`](scripts/codex-update-safe.js) | 独立客户端更新器。变更客户端或缓存前先核对影响并取得授权。 |
| [`docs/CODEX_ADAPTATION_PLAN.md`](docs/CODEX_ADAPTATION_PLAN.md) | 历史方案和安装记录。当前证据见[宿主审计](docs/HOST_AUDIT.zh.md)。 |
