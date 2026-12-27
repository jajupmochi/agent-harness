# 内容总目（Inventory）

> 库中已收录条目的主索引。每次新增 / 删除 / 重命名都需更新。

> **语言：** [English](INVENTORY.md) | 中文

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
> [自适应版本说明](docs/ADAPTIVE_RELEASE.zh.md) · [当前默认行为、启用和证据](docs/strategy/AUDIT_REPORT_2026-12-27.zh.md) · [模型路由](docs/MODEL_ROUTING.zh.md) · [评测](docs/SEMANTIC_EVAL.zh.md) · [跨宿主适配](docs/SKILL_PORTABILITY.zh.md)

## Master TOC

- [当前状态](#当前状态)
- [Rules](#rules)
- [Skills](#skills)
- [Hooks](#hooks)
- [Recommendations](#recommendations)
- [Tooling](#tooling)
- [Templates](#templates)
- [Setup](#setup)
- [仓库工具](#仓库工具)
- [Codex 适配](#codex-适配)

## 当前状态

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
**源码版本**　Claude Code 与软件包为 `0.2.0`，Codex 为 `0.2.0+codex.20261227`。已安装版本需另行核对。

**历史记录**　 P1 到 P11 全部完成（v0.1.0 发布于 2026-04-29）。外部发布渠道状态记在 [PUBLISHING.md](PUBLISHING.md)。git history 已通过 `git filter-repo` 清理早期的 setup-skill literal 与用户特定绝对路径（见 git log 的 rewrite 记录）。

[源清单](adapters/manifest.source.json)列出已注册项目。运行 `node build.mjs --check` 核对各宿主生成文件与源清单是否一致。

1. P1：基础骨架 ✓
2. P1.5：Discovery（gitignore）✓
3. P2：规则 ✓
4. P3：钩子 ✓
5. P4：技能 ✓
6. P5：推荐清单 ✓
7. P6：工具偏好 ✓
8. P7：项目模板 ✓
9. P8：安装技能 ✓
10. P9：`LICENSE` + 元技能 + GitHub publish ✓（https://github.com/jajupmochi/agent-harness）
11. P10：Plugin packaging（`.claude-plugin/plugin.json`）✓
12. P11：Codex adapter（`.codex-plugin`、wrapper skills、`hooks.json`、安装/验证/更新脚本）✓

详见 [docs/PHILOSOPHY.zh.md](docs/PHILOSOPHY.zh.md) 与 README 的"构建历程"。

## Rules

已登记 32 条规则，默认只用 10 条共享片段，其余按项目或任务选用。

| 规则 | Scope | 一句话 |
|---|---|---|
| [`native-capability-first`](rules/native-capability-first/RULE.md) | universal | 优先采用能验证结果的原生能力，保留用户选择、隐私和安全检查。 |
| [`chinese-output`](rules/chinese-output/RULE.md) | personal | 最终面向用户的输出用中文；中间过程保持英文 |
| [`pre-edit-confirmation`](rules/pre-edit-confirmation/RULE.md) | universal | 已授权、可逆的小修直接做。范围不明、不可逆操作和显式严格模式需要确认。 |
| [`no-ssh-username-probing`](rules/no-ssh-username-probing/RULE.md) | universal | SSH 前先确认准确用户名；只试一次，失败就问——绝不轮询候选用户名（会触发 fail2ban → 自己把 IP 封掉）。由 `ssh-guard` 钩子强制 |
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
| [`bilingual-docs`](rules/bilingual-docs/RULE.md) | optional | `NAME.md` + `NAME.zh.md` 双语文档约定（消费方 opt-in via `setup/init-agent-config`） |
| [`end-of-turn-marker`](rules/end-of-turn-marker/RULE.md) | personal | 流程需要时才加标记，精确格式优先。 |
| [`always-on-verification`](rules/always-on-verification/RULE.md) | research-pkg | 结论要有对应验证，对研究判断主动检查其他解释。 |
| [`autorun-mode`](rules/autorun-mode/RULE.md) | personal | 连续完成授权范围内的工作和验证，不自动发布或改全局设置。 |
| [`multi-round-redesign`](rules/multi-round-redesign/RULE.md) | ui-project | 依据用户要求和实际差距决定轮数。 |
| [`latex-edit-policy`](rules/latex-edit-policy/RULE.md) | research-pkg | 编辑 `.tex`/`.sty`/`.cls`/`.bib` 时：hard fix 直接改；soft（内容）改动注释保留原文不删，打 `% [orig YYYY-MM-DD]` 内联备份（LaTeX 内容编辑场景覆盖 output-brevity） |
| [`clickable-links`](rules/clickable-links/RULE.md) | personal | 每一处 commit / 文件 / 行 / PR / 文档 / 来源引用都是完整可点击链接——绝不用裸 hash、半截路径或残缺 URL |
| [`design-artifacts`](rules/design-artifacts/RULE.md) | personal | 设计了 API / UI？列出端点 + 可点击的本地测试链接（Swagger/Storybook）+ 给出实时预览链接 + 附截图——文档和小结里都要 |
| [`test-first`](rules/test-first/RULE.md) | personal | 任何代码改动前/同时写测试，覆盖每一个改动层级；跑完整套件看前后 delta，而非只跑目标测试 |
| [`design-modes`](rules/design-modes/RULE.md) | personal | 按目标和风险选择验证强度。 |
| [`regression-test-on-bugfix`](rules/regression-test-on-bugfix/RULE.md) | universal | 每个 bug 修复必须附回归测试：旧代码上失败、修复后通过（红→绿）；没有它的行为修复不算完成 |
| [`incremental-delivery`](rules/incremental-delivery/RULE.md) | universal | 完成的独立部分随做随交付（验证 → 推 staging → 远端+视觉验证 → 逐件汇报）；别干等整批。只有真正依赖/无法验证/需授权的才 hold |
| [`parity-restoration`](rules/parity-restoration/RULE.md) | universal | 对齐环境↔环境（staging↔prod、1:1 还原）？先枚举组件/页面清单（PLAN）确保不漏，逐项确定性对比，再按方向归类：reference→target 数据自动同步，target→reference 的新增列出交负责人。绝不改动 reference |
| [`commit-discipline`](rules/commit-discipline/RULE.md) | universal | 每个 commit 遵循 conventional-commit 格式（`type(scope): description`）；不允许空消息或单词消息。非原生模型下由 `scripts/codex_commit_msg.sh` 装的 commit-msg 钩子强制 |
| [`deploy-process`](rules/deploy-process/RULE.md) | optional | 已授权的部署流程和备份。 |
| [`root-cause-before-fix`](rules/root-cause-before-fix/RULE.md) | personal | 修任何 bug 前：先复现+定位（`file:line`）、读失败行的历史（`git log -L`/blame）、和 baseline 分支对比以区分回归 vs 既有脆弱性并回答"为什么现在"，追踪坏值到源头，再在正确层级修复并记录。绝不 patch-first |
| [`ai-provenance`](rules/ai-provenance/RULE.md) | universal | 所有 AI 生成的代码块和文档块都标注所用工具、模型、版本和推理强度（行内注释加提交尾注），便于审计 |
| [`fallback-discipline`](rules/fallback-discipline/RULE.md) | personal | fallback / `pass` / 吞异常按场景判定：生产环境允许但必须记录触发点+主路径为何失败；测试/开发默认有罪——当场修或大声抛出，绝不静默藏 bug。分界问题："这个 fallback 触发了，有人会发现吗？" |

详见 [`rules/README.md`](rules/README.md)（用法说明 + scope 标签定义）。

## Skills
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

✅ 已注册 24 个技能 + 索引 README——下表 23 个，再加上单列一节的 [`init-agent-config`](setup/init-agent-config/SKILL.md)（见 [Setup](#setup)）。初始 5 个在 P4 填充（2026-04-29）；2 个新增于 2026-05-21（从用户级 always-on 验证 gates 蒸馏）；其余从真实 session 里蒸馏。

[Claude Code 和 OpenCode 链接工具](bin/deploy-skills.mjs)默认预演。[Codex 安装器](scripts/install-codex-local.js)需要加 `--dry-run` 才预演。表中“自动”表示宿主可按需选择。`.agents/skills/` 中的维护技能仅供本仓库使用。

| 技能 | 桶 | 触发 | 用途 |
|---|---|---|---|
| [`verify-template`](skills/general/verify-template/SKILL.md) | general | `/verify` | 本地跑 CI 门禁；按项目定制内容 |
| [`preview-template`](skills/general/preview-template/SKILL.md) | general | `/preview` | 启动本地 dev server；按项目类型定制 |
| [`long-running-tasks`](skills/general/long-running-tasks/SKILL.md) | general | 自动 / `/long-running-tasks` | 决策树：后台 subagent vs Monitor vs 显式超时 |
| [`verify-visual`](skills/general/verify-visual/SKILL.md) | general | Codex 显式调用 | 根据参考图检查实际渲染。 |
| [`privacy-redact`](skills/general/privacy-redact/SKILL.md) | general | `/privacy-redact <file>` | 扫描并 redact 用户名、绝对路径、密钥、代号 |
| [`code-verifier`](skills/general/code-verifier/SKILL.md) | general | 自动 / `/code-verifier` | "tests pass" / "code works" / "结果是 X" 前的三层门禁——检测 FAKE-RUN（伪造运行）模式（硬编码结果、`assert True`、纯 mock 测试等） |
| [`research-critic`](skills/general/research-critic/SKILL.md) | general | 科研判断 | 核对方法、对照与结论依据。普通校对无需科研审查。 |
| [`system-cleanup`](skills/general/system-cleanup/SKILL.md) | general | 自动 / `/system-cleanup` | 诊断爆满的 Linux 磁盘（df/du/dpkg/snap/docker）→ 按优先级、带风险标签的清理；安全的用户级删除 + sudo 项交给用户跑；覆盖 VS Code WebStorage 膨胀、旧内核、NTFS（Windows 文件系统）数据盘写入失败。附 `cleanup.sh`。 |
| [`linux-freeze-triage`](skills/general/linux-freeze-triage/SKILL.md) | general | 自动 / `/linux-freeze-triage` | 用证据定位 Linux 死机/黑屏的真正原因（排除休眠、自动升级导致的 NVIDIA 内核/用户态版本错配、OOM、PCIe 链路、DPMS 挂起）；附近零成本看门狗 + 只读诊断套件。附 `diagnose.sh` + `freeze-watch.sh`。 |
| [`figma-design-fetch`](skills/figma-design-fetch/SKILL.md) | general | figma.com URL 时自动 / `/figma-fetch <node-url>` | 完整 Figma→代码流水线（官方 MCP）：OAuth 连接、抓取前设计预检 lint、5 步（抽取真实值→映射设计系统 token→实现→视觉自检闸门→汇报）到 gitignore 的 `.design-imports/`；附 `scripts/visual-diff.mjs`（pixelmatch 客观闸门）+ 6 个实测坑。 |
| [`figma-authoring-constraints`](skills/figma-authoring-constraints/SKILL.md) | general | 设计师询问 / 变量为空 / 出像素快照时自动 | Figma 端 20 条设计规约（变量/token、auto layout、组件/变体、命名、Dev Mode/Code Connect、别用栅格占位），让设计在 Figma 端就干净可出码——figma-design-fetch 流水线的设计侧。 |
| [`autoresearch-toolfinder`](skills/general/autoresearch-toolfinder/SKILL.md) | general | 自动 / `/autoresearch-toolfinder` | 从两份 awesome-autoresearch 清单（alvinreal + yibie，550+ 条）的本地缓存索引里找到合适的 autoresearch / research-agent 工具。`query.py` 只返回命中的少数几条，不把整个目录读进上下文；每周刷新，用内容哈希跟踪上游变化。 |
| [`autopilot`](skills/general/autopilot/SKILL.md) | general | Codex 显式调用 | 协调已授权的后台任务。 |
| [`doc-writing`](skills/doc-writing/SKILL.md) | general | 按需 | 项目文档、项目书与论文。简短润色保留原意，按需读取[学术编辑参考](skills/doc-writing/references/academic-editing.md)。 |
| [`task-orchestrator`](skills/task-orchestrator/SKILL.md) | general | 按需 | 仅为复杂依赖、高风险和跨会话工作安排计划与验证。 |
| [`task-relationship-analysis`](skills/task-relationship-analysis/SKILL.md) | general | 任务相互影响时 | 梳理共享依赖、冲突与执行顺序。三项以上的独立修改也可直接做，只有明确要求或依赖交错时才列矩阵。 |
| [`memory-flywheel`](skills/memory-flywheel/SKILL.md) | general | 按需 | 回顾决定，或按授权保存简短交接摘要。 |
| [`prompt-library`](skills/prompt-library/SKILL.md) | general | 按需 | 复用脱敏提示词，仅在明确要求时导入私人历史。 |
| [`agent-update-watcher`](skills/agent-update-watcher/SKILL.md) | general | 自动 / `/agent-update-watcher` | 跟进 agent 生态（新增或更新的 CLI、插件、技能）而不必频繁轮询。只在超过最小间隔后检查声明的来源列表，且只报告相对已记录版本真正变化的部分。 |
| [`tui-installer`](skills/tui-installer/SKILL.md) | general | `/tui-installer` | 在 Ubuntu 上安装（或只是规划）驱动多个编码 agent 的终端栈（zellij + claude-squad + lazygit + delta）。默认 dry-run，`--apply` 时逐个工具询问。 |
| [`agent-config-adapter`](skills/agent-config-adapter/SKILL.md) | general | 自动 / `/agent-config-adapter` | 把一套 agent 配置或插件适配到另一个 agent 或模型路由——Claude Code、Codex、Gemini、Cursor、本地模型，或 DeepSeek 这类非原生后端。 |
| [`init-codex-config`](skills/init-codex-config/SKILL.md) | general | `/init-codex-config` | 通过 `AGENTS.md`、`.codex/hooks.json` 和 `.agents/skills` 把项目接到 Codex 上使用 agent-harness，不改动原有的 Claude 配置。 |
| [`end-of-turn-marker`](skills/end-of-turn-marker/SKILL.md) | general | Codex 显式调用 | 按要求加状态标记，精确格式优先。 |

后续桶（将在 P7 模板里填充）：

- `research-pkg/` —— Python 研究包专用（`new-adapter`、`new-experiment` 等）
- `static-site/` —— 静态主页专用（`new-round`、`deploy-round`、`i18n-sync`）

详见 [`skills/README.md`](skills/README.md)。

## Hooks
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

通用部署清单含 8 个钩子。另有一个 Claude 专用的可选停止钩子。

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

## Recommendations

✅ 22 个推荐文件 + 索引 README——20 个 active 清单 + 2 个 reference table。初始 12 个在 P5 填充（2026-04-29）；3 个新增于 2026-05-21（ai-coding-tools、cluster-hpc、reference-projects）；5 个后续新增（tui-for-agents、github-actions-frugality、codex-marketplaces、codex-plugins、opencode-browsers）。多个现存文件持续补充条目（Chakra UI、`anime.js`、useanimations、itshover、HyperFrames、math-curve-loaders、React Native motion、yesicon.app、svgl.app、MLflow + W&B + ClearML）。

| 文件 | Context | 覆盖 |
|---|---|---|
| [cc-plugins.md](recommendations/cc-plugins.md) | always | 37 个 Claude Code 插件（workflow / 集成 / specialized） |
| [cc-marketplaces-and-skill-bundles.md](recommendations/cc-marketplaces-and-skill-bundles.md) | always | 4 个第三方 marketplace + 9 个 `npx skills add` 装的 skill bundle |
| [cli-tools.md](recommendations/cli-tools.md) | always（按需） | 系统 CLI（jq、gh、ripgrep、fd 等）+ Python 用户级 CLI（uv、ruff、mkdocs、hf 等） |
| [js-ui-and-design.md](recommendations/js-ui-and-design.md) | ui-project | Lucide、Radix 全套、**Chakra UI**、lenis、d3、visx、recharts、monaco、tanstack/table、shadcn；图标浏览器（**yesicon.app**、**svgl.app**） |
| [js-animation-and-3d.md](recommendations/js-animation-and-3d.md) | ui-project + 3d-or-animation | motion、gsap、**`anime.js`**、lottie-react、tailwindcss-animate、**math-curve-loaders**；three、R3F（react-three-fiber）、drei、mediapipe；**动效图标库**（itshover、useanimations）；**HTML→视频**（HyperFrames、Remotion）；**React Native motion** |
| [js-build-test-style.md](recommendations/js-build-test-style.md) | ui-project | vite、next、electron、vitest、playwright、storybook、tailwindcss、prettier |
| [js-state-data.md](recommendations/js-state-data.md) | ui-project | pinia、zustand、swr、vueuse、vue-i18n、vue-router、next-themes |
| [web-auditing.md](recommendations/web-auditing.md) | static-site / web-perf | chrome-devtools MCP（默认）、lighthouse CLI、lhci、pa11y、axe-core |
| [image-video-pdf.md](recommendations/image-video-pdf.md) | image-or-video-work | sharp、svgo、imagemin、ffmpeg（apt）、puppeteer |
| [docs-tools.md](recommendations/docs-tools.md) | docs-site | mkdocs + material、ghp-import、latexmk（apt） |
| [ml-research.md](recommendations/ml-research.md) | ml-research | huggingface_hub[cli]、datasets、gpustat、kaleido、selenium；**实验跟踪平台**（MLflow、Weights & Biases、ClearML） |
| [orchestra-ml-skills.md](recommendations/orchestra-ml-skills.md) | ml-research | 21 类 ML 技能栈，含 `0-autoresearch-skill` 元编排器 |
| [ai-coding-tools.md](recommendations/ai-coding-tools.md) | optional | Spec-driven 脚手架（**OpenSpec**）+ 论文 review（**paperreview.ai**） |
| [cluster-hpc.md](recommendations/cluster-hpc.md) | optional | SLURM（集群作业调度器）模式、free-tier 规则、HPC（高性能计算）集群的 rsync 约定 |
| [reference-projects.md](recommendations/reference-projects.md) | optional | 值得学习的 standalone demo / template 项目（例如 `mykonos-island-voxels` —— 零依赖 Canvas 2D 等距岛屿生成器，painterly 资产、分层缓存渲染、触屏 UI） |
| [github-actions-frugality.md](recommendations/github-actions-frugality.md) | always（任何带 workflow 的仓库） | 压低远端 Actions 分钟数——核实过的 2026 计费事实与费率、按效果排序的手段、四层"本地到远端"方案与 profile、自建 runner 的盈亏平衡点与安全性、`act` 的局限、push 前的门禁。附 [`templates/actions-frugal-ci/`](templates/actions-frugal-ci/TEMPLATE_README.md) + [`scripts/actions-budget.mjs`](scripts/actions-budget.mjs) |
| [tui-for-agents.md](recommendations/tui-for-agents.md) | agent-workflow / terminal-first | 同时驱动多个编码 agent 的终端栈（claude-squad + Zellij/tmux + lazygit + delta），覆盖多 session、子 agent、diff 审阅和人在环，并如实写出 agent 之间互动的缺口 |
| [codex-marketplaces.md](recommendations/codex-marketplaces.md) | codex | Codex 的第三方 marketplace、skill bundle 与精选集合 |
| [codex-plugins.md](recommendations/codex-plugins.md) | codex | 按需选择适合当前任务且权限允许的插件、MCP 服务器和外部工具。 |
| [opencode-browsers.md](recommendations/opencode-browsers.md) | opencode | OpenCode CLI session 的浏览器通路：内置浏览器（仅桌面应用）、chrome-devtools MCP `--autoConnect` 直连用户 Chrome、Playwright MCP；2026-09-22 在 OpenCode v2.0.12 实测 |
| [reference/apt-packages.md](recommendations/reference/apt-packages.md) | always（查询） | apt 包知识表——绝不自动安装 |
| [reference/vscode-extensions.md](recommendations/reference/vscode-extensions.md) | always（查询） | VS Code 扩展知识表——绝不自动安装；CC-friendly 默认值已标注 |

详见 [`recommendations/README.md`](recommendations/README.md)（context 标签 + `setup/init-agent-config` 如何按项目类型决定安装哪些）。

## Tooling

✅ 已在 P6 填充（2026-04-29）。3 个工具类目 + 索引 README。

| 目录 | Context | 给出什么 |
|---|---|---|
| [python-uv-ruff/](tooling/python-uv-ruff/README.md) | research-pkg | `uv` + `ruff` 安装步骤 + 标准 `pyproject.template.toml`（extras、ruff 配置、mypy、pytest） |
| [node-nvm/](tooling/node-nvm/README.md) | ui-project、electron-or-desktop | nvm 安装 + Node 22 LTS（长期支持版）+ 最小化全局包哲学 + scaffold 指引 |
| [permissions-allowlist/](tooling/permissions-allowlist/README.md) | always（按需） | `settings.local.snippet.json`：从真实项目里提炼的常见安全 Bash 白名单 |

详见 [`tooling/README.md`](tooling/README.md)。

## Templates

✅ 3 个模板 + 索引 README。前两个在 P7 填充（2026-04-29）；`actions-frugal-ci` 是后来加的，定位是给已有仓库的附加件，而不是项目起手模板。

| 模板 | 项目类型 | 包含 |
|---|---|---|
| [research-package-py/](templates/research-package-py/TEMPLATE_README.md) | Python 研究包（uv + ruff + pytest） | `CLAUDE.template.md`、`pyproject.template.toml`（含研究 extras：torch/data/logging）、`.gitignore`、`.claude/settings.template.json`（ruff 格式化钩子）、`.claude/skills/verify/` |
| [personal-cite-static/](templates/personal-cite-static/TEMPLATE_README.md) | 静态个人学术主页（HTML/CSS/JS、i18n、双语） | `CLAUDE.template.md`（双语 + 视觉验证 + 迭代 round 文件约定）、`index.template.html`（i18n）、`locales/{en,zh}.template.json`、`.gitignore`、`.claude/settings.template.json`（jq JSON 校验钩子）、`.claude/skills/{preview,verify-visual,i18n-sync}/` |
| [actions-frugal-ci/](templates/actions-frugal-ci/TEMPLATE_README.md) | 任何用 GitHub Actions 的仓库（附加件，不是起手模板） | 压低 Actions 分钟数的四层 CI：`git-hooks/{pre-commit,pre-push}.template.sh`（占位符没替换完就拒绝运行）、`lefthook.template.yml`、`.github/workflows/{ci,heavy,_checks.reusable}.template.yml`。原理与数据见 [github-actions-frugality.md](recommendations/github-actions-frugality.md) |

详见 [`templates/README.md`](templates/README.md)。`setup/init-agent-config` 技能（P8）自动完成占位符替换与组合。

## Setup

✅ 已在 P8 填充（2026-04-29）。1 个安装技能 + 索引 README。

| 技能 | 用途 |
|---|---|
| [`init-agent-config`](setup/init-agent-config/SKILL.md) | 交互式 `/init-agent-config` 斜杠命令。问 6 个问题（项目类型、双语策略、终端输出语言、context 标签、消费方式、个人偏好规则），然后从库中组合相应子集的 rules / hooks / skills / templates / tooling 到项目里。它是 manifest 技能列表里的第 24 项。 |

详见 [`setup/README.md`](setup/README.md)。

## 仓库工具

维护 harness 自身、而非下游项目的脚本。它们不属于 manifest 的六个类目，因此没有别处索引它们。
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

| 脚本 | 作用 |
|---|---|
| [`build.mjs`](build.mjs) | 从 [`adapters/manifest.source.json`](adapters/manifest.source.json) 生成各 agent 的 manifest。`--check` 在生成结果与源漂移时以非零码退出 |
| [`bin/deploy-skills.mjs`](bin/deploy-skills.mjs) | 默认预演 Claude Code 与 OpenCode 的技能链接，`--apply` 才写入。 |
| [`bin/rule-activation.mjs`](bin/rule-activation.mjs) | 检查选定的指令。用 `--apply --dry-run` 预演 Claude Code 或 Codex 托管块。OpenCode 使用明确列出的路径。 |
| [`bin/harness-feedback.mjs`](bin/harness-feedback.mjs) | 按需记下简短的脱敏建议。跳过某项功能不会自动写入记录。 |
| [`bin/capability-receipt.mjs`](bin/capability-receipt.mjs) | 读取 session transcript，逐个能力报告是否有证据表明它真的触发过。识别特征放在 `adapters/capabilities.json`，新增覆盖只需改配置 |
| [`scripts/actions-budget.mjs`](scripts/actions-budget.mjs) | 对仓库的 GitHub Actions workflow 做离线预算检查——PR 更新、合并、定时各会触发什么，计费分钟数下限，以及缺少 paths 过滤、用了非 Linux runner 之类的发现 |
| [`hooks/review-gate/scripts/statsbar.sh`](hooks/review-gate/scripts/statsbar.sh) | 把计数拆解渲染成对齐柱状图的共享渲染器，让 review-gate 和 task-ledger 在终端和 Markdown 里给出同一种形状 |

## Codex 适配
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

已从 `codex-adapter` 分支融合（2026-07-08）。Claude Code 入口保持不变，Codex 使用独立 manifest 和 wrapper 层。

| 条目 | 用途 |
|---|---|
| [`.codex-plugin/plugin.json`](.codex-plugin/plugin.json) | 生成的 25 个独立技能目录。 |
| [`hooks.json`](hooks.json) | 为 Codex 的 `PreToolUse`、`PostToolUse` 和 `Stop` 生成绝对命令路径。[适配脚本](scripts/codex_review_gate.sh)调用 [`codex_turn.py`](hooks/review-gate/scripts/codex_turn.py)。 |
| [`codex/`](codex) | 用户指导、4 个自定义 Agent 和只供审阅的模型/MCP 配置示例 |
| [`skills/init-codex-config`](skills/init-codex-config/SKILL.md) | 通过 `AGENTS.md`、`.codex/hooks.json` 和 `.agents/skills` 配置 Codex 项目 |
| [`skills/agent-config-adapter`](skills/agent-config-adapter/SKILL.md) | 把一套 agent 配置适配到另一个 agent / 模型路由的通用流程 |
| [`scripts/install-codex-local.js`](scripts/install-codex-local.js) | `--dry-run` 预演。完整运行写入 24 个链接、市场登记、指令、钩子与 4 个角色。插件另行启用，25 项中有 23 项与链接同名。 |
| [`scripts/verify-codex-adapter.js`](scripts/verify-codex-adapter.js) | 与隔离安装器、模型路由、ruff 和 review-gate 测试组合的结构验证 |
| [`scripts/codex-update-safe.js`](scripts/codex-update-safe.js) | 面向 release 资产灰度窗口的 Codex CLI 安全更新器 |
| [`docs/CODEX_ADAPTATION_PLAN.md`](docs/CODEX_ADAPTATION_PLAN.md) | 完整的功能清单、调研笔记、架构选项与执行计划 |
