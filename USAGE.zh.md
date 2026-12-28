> **语言：** [English](USAGE.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# 配置一个宿主

在可信本地仓库的根目录操作，先预演。只做一次任务时，可以直接阅读[技能说明](skills/README.md)，无需安装。

[Codex](#codex-本地激活) · [Claude Code](#claude-code) · [OpenCode](#opencode) · [项目配置](#项目配置) · [核查](#检查现有安装) · [回退](#回退)

## 写入前
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. 核对仓库副本、当前分支和本地改动。JavaScript 工具需要 `Node.js` 18 或更高版本。离线适配测试还会用到 Git、Bash、Python 3 和 PyYAML。实测版本与局限见[宿主审计](docs/HOST_AUDIT.zh.md)。
2. 选定宿主与范围。项目指令、用户技能链接、插件和可执行钩子分别起作用。备份将要改动的文件，私下记录现有链接指向和启用状态。
3. 只运行对应的预演。若目标已指向别处、指令被覆盖或钩子已登记，先查清差异。不要为消除警告而强制安装。

## Codex 本地激活
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

全新安装优先选择一个技能来源。两个单渠道选项都保留已有渠道、用户指令、钩子和角色配置。

| 范围 | 预演 | 获准写入后的作用 |
|---|---|---|
| 用户链接 | `node scripts/install-codex-local.js --links-only --dry-run` | 将 24 项技能链接到这份仓库。源文件后续改动可能直接影响链接中的技能。 |
| 本地插件 | `node scripts/install-codex-local.js --plugin-only --dry-run` | 将仓库链接为插件来源并在本地市场登记。启用状态需另查。 |
| 完整设置 | `node scripts/install-codex-local.js --dry-run` | 尝试配置两个渠道、用户指令、钩子和 4 个角色。逐一核对跳过项。 |

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
**去掉 `--dry-run` 就会写入所选改动。** `npm run install:codex` 和 `npm run activate:codex` 都直接运行完整安装器，不会先预演。安装器保留 `config.toml`。请保留已有模型选择，另行查看[配置示例](codex/config.toml.example)。

用户链接默认位于 `~/.agents/skills/`。插件来源链接是 `~/plugins/agent-harness`，市场文件是 `~/.agents/plugins/marketplace.json`。`AGENT_HARNESS_HOME` 可改用另一套根目录。`CODEX_HOME` 指定 Codex 的指令、钩子和角色目录，通常为 `~/.codex/`。只设置 `CODEX_HOME` 无法隔离用户链接。测试时需使用临时主目录、两个独立变量和隔离缓存。

登记后运行 `codex plugin list --available --json`，核对来源、插件标识、版本、`installed` 与 `enabled`。如果所选条目仍需安装，且已获授权，请把列表中的准确标识代入 `codex plugin add <pluginId>`。插件缓存可能仍是旧副本。若现有钩子文件含自定义处理器或无法解析，请手工合并。即使使用 `--force` 也可能跳过它，同时替换其他设置或链接。新开任务检查 `/skills` 和 `/hooks`，只信任已审查的命令。

插件列出 25 项技能，和用户链接有 23 项同名。两边都包含原 20 项链接遗漏的 `doc-writing`、`task-orchestrator`、`end-of-turn-marker` 与 `linux-freeze-triage`。只有链接集包含面向 Claude 项目的 `init-agent-config`。只有插件增加了 `agent-harness-general` 与 `claude-desktop-sessions`。在 Codex 中，`autopilot`、`verify-visual` 和 `end-of-turn-marker` 需显式调用。

## Claude Code
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

运行 `node bin/deploy-skills.mjs --agent claude` 预演。如需全部拟建链接，再加 `--apply`。若选择插件，按 [Claude 安装指南](docs/PLUGIN_INSTALL.zh.md)操作。调用前先确认能找到目标技能。[项目初始化技能](setup/init-agent-config/SKILL.md)位于常规插件技能目录之外。

用 `node bin/deploy-hooks.mjs --hook review-gate` 预演单个钩子。对已有登记，`--apply` 只补缺失脚本。预演新登记时，点名一个钩子并加 `--enable-new`。检查命令和匹配条件后再加 `--apply`。如使用自定义 `CLAUDE_CONFIG_DIR`，而 `review-gate` 或 `task-ledger` 的命令仍指向默认目录，安装器将拒绝启用。不要假定已有会话已自动重载。

## OpenCode
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

运行 `node bin/deploy-skills.mjs --agent opencode`，检查 `XDG_CONFIG_HOME` 或默认 `~/.config` 下的目标，获准后加 `--apply` 写入链接。[`opencode.json`](opencode.json) 明列项目指令路径。在其他项目中只选用在那里能解析的路径。`node bin/rule-activation.mjs --agent opencode --check` 只检查生成配置，实际加载情况要在目标宿主确认。

[项目空闲事件处理器](.opencode/plugin/review-gate.js)和 [V2 服务端处理器](adapters/opencode-v2/review-gate.mjs)使用不同事件。选宿主支持的一种，避免重复触发。受信任的全局程序必须独立于被检查的项目。

## 项目配置
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. 新建 Python 包可预览[科研项目模板](templates/research-package-py/TEMPLATE_README.md)。多语言网站可查看[静态站模板](templates/personal-cite-static/TEMPLATE_README.md)。先在临时目录试用，只填已知信息，并选择能验证项目行为的测试。
2. 已有项目先查看指令、本地配置、钩子与未跟踪文件。请 [Claude 初始化技能](setup/init-agent-config/SKILL.md)或 [Codex 初始化技能](skills/init-codex-config/SKILL.md)列出拟改文件和差异，保留手工设置和其他宿主配置。
3. 共享偏好可先[预演托管指令块](docs/CONSUMPTION.zh.md)。`adaptive` 直接执行已授权的修改，`strict` 增加阶段和编辑确认。写入后核对项目覆盖项和子目录指令。重复设置不应产生意外改动。

## 检查现有安装
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

`npm run --silent audit:local` 需要 Python 3.11 或更高版本与 PyYAML。它读取用户技能目录，汇总 Codex 和 Claude Code 的启用配置，报告元数据和链接问题。它无法判断某次会话实际加载或调用了哪个来源。新开会话做一次无副作用的测试，例如只要求润色一句话，核对选用的技能路径、输出与意外改动。

| 现象 | 检查方法 |
|---|---|
| 技能缺失或过时 | 比对用户链接实际指向、插件缓存、当前版本和调用策略。安装时跳过的目标需另查。 |
| 旧偏好再次出现 | 核对[所选配置](docs/CONSUMPTION.zh.md)、覆盖文件与项目指令。对比新会话和恢复的旧会话。 |
| 编辑后没有审查提示 | 核对[所需事件](docs/USER_GUIDE.zh.md#review-gate)、脚本位置、权限及信任状态。只登记 Stop 的旧配置会漏掉编辑。 |
| 审查员仍能写入 | 查看父会话权限及外部工具。参照[只读审查步骤](docs/MODEL_ROUTING.zh.md#审阅权限)。 |

用 `npm run check:manifests` 和 `npm run check:docs` 核对源码一致性。在隔离副本中运行 `npm run verify:codex` 检查本地适配程序。参见[宿主审计](docs/HOST_AUDIT.zh.md)，区分文件检查、合成事件、运行观察和未验证行为。

## 回退
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. 对照安装记录检查当前配置，只停用本次启用的插件或钩子，保留原有登记。
2. 只移除本次创建且仍指向预期来源的链接。只恢复受影响的指令块或配置项。安装后若有人修改过，先合并保留这些改动。
3. 新开会话，确认原路径、权限和行为恢复。日后更新仓库时，先审查即将引入的差异，再更改链接源。发布前查看[发布检查](PUBLISHING.zh.md)。
