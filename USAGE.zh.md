> **语言：** [English](USAGE.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# 配置一个宿主

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
[能力分级与实测](docs/CAPABILITY_GUIDE.zh.md)说明如何在直接执行、一句工具提示和具体检查步骤之间选择。保留用户偏好和必要审查。弱项按实际结果加强，工具故障单独诊断。

在可信本地仓库的根目录操作，先预演。只做一次任务时，可以直接阅读[技能说明](skills/README.md)，无需安装。

[Codex](#codex-本地激活) · [Claude Code](#claude-code) · [OpenCode](#opencode) · [项目配置](#项目配置) · [核查](#检查现有安装) · [回退](#回退)

## Master TOC
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

前半部分可直接查各宿主的预演与回退方法。下列分步示例沿用原章节编号。

- [0. 安装 agent-harness（每台机器一次）](#0-安装-agent-harness每台机器一次)
- [1. 启动新的 Python 研究项目](#1-启动新的-python-研究项目)
- [2. 启动新的静态个人主页](#2-启动新的静态个人主页)
- [3. 把 agent-harness 加到现有项目](#3-把-agent-harness-加到现有项目)
- [4. 为单个项目定制规则](#4-为单个项目定制规则)
- [5. 给库新增 rule / skill / hook](#5-给库新增-rule--skill--hook)
- [6. 更新到最新版](#6-更新到最新版)
- [7. 发布新版本（维护者）](#7-发布新版本维护者)
- [疑难排解](#疑难排解)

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

## 0. 安装 agent-harness（每台机器一次）
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### 取得源码

已有可信副本时直接使用，跳过克隆。首次使用请选一个全新的目录。第一行访问 GitHub 并写入本地副本。以下示例使用 Bash 等终端环境，除非另有说明，均从 Harness 根目录运行。

```sh
git clone https://github.com/jajupmochi/agent-harness.git
cd agent-harness
```

执行项目脚本前核对来源和版本。复用旧副本时，先检查本地修改。若打算用软链接提供技能，应选定长期保留的位置。

```sh
git status --short --branch
git log -1 --oneline
node --version
python3 --version
```

在 Codex 中找不到技能时，可沿图中的对应渠道排查。用链接就核对链接指向，用插件就比较登记来源与已安装副本。随后确认宿主能发现技能，再做一次显式调用。新环境有一个可用渠道即可。

```mermaid
flowchart TD
    Source["Harness checkout"] --> Links["User skill links"]
    Source --> Entry["Local marketplace entry"]
    Entry --> Plugin["Installed and enabled plugin"]
    Links --> List["Codex skill list"]
    Plugin --> List
    List --> Test["Explicit invocation in a fresh task"]
```

### Claude Code 的六种使用方式

按所需能力选择。只想安装项目初始化技能时选第一种。使用 Codex 或 OpenCode 时，请看前面的对应宿主章节。

| 目标 | 第一步 | 预期结果 |
|---|---|---|
| A · 初始化项目 | 预演 `node bin/install.js --dry-run` | 从 Claude 配置目录内的仓库链接一项初始化技能 |
| B · 浏览插件 | 在 `/plugin` 中查看市场来源 | 安装前核对条目并选择范围 |
| C · 从已知市场安装 | 检查本地清单和市场名称 | 插件有独立版本及缓存 |
| D · 直接使用当前仓库 | 预演 `node bin/deploy-skills.mjs --agent claude` | 登记在册的整套技能，包含项目初始化 |
| E · 共享一条规则 | 在项目指令中引入已审阅的本地文件 | 只引入所选规则，无需安装插件 |
| F · 先请智能体检查 | 按下方示例说明任务 | 得到限定范围的方案、路径和冲突清单 |

**A.** [引导安装器](bin/install.js)在 Claude 配置目录中使用 `agent-harness` 和 `skills/init-agent-config`，建立链接前会检查现有仓库和来源。在二者都不存在的干净环境中，预演会显示 `Would clone agent-harness and link /init-agent-config`。获准安装后才去掉 `--dry-run`。重复执行会沿用已有源码版本。

```sh
node bin/install.js --dry-run
```

快捷命令 `npx github:jajupmochi/agent-harness --dry-run` 在引导安装器预演前就可能下载并执行代码、写入 npm 缓存。需要控制版本时，请从已审阅的仓库运行。

**B–C.** 若命令行工具支持，先校验仓库，再检查[市场定义](.claude-plugin/marketplace.json)。同一来源已经登记时跳过登记步骤。第二、三行会改动配置。新开会话核对作用范围、已安装版本和实际技能。[插件安装说明](docs/PLUGIN_INSTALL.zh.md)含回退方法。

```sh
claude plugin validate --json .
claude plugin marketplace add .
claude plugin install agent-harness@agent-harness
```

**D.** 原生链接工具用 `link` 表示待建链接，用 `ok` 表示已有匹配。即使预演正常退出，也要排查 `kept`（目标不同）与 `nosrc`（来源缺失或不可用）。任一冲突都会阻止此次部署写入链接。OpenCode 也采用这套检查。

**E.** 例如，确认实际路径与所选来源一致后，可在项目 `CLAUDE.md` 中引入 `@~/.claude/agent-harness/rules/pre-edit-confirmation/snippet.md`。在宿主中确认[引入效果](docs/CONSUMPTION.zh.md)。不要依赖远程原始文件地址自动刷新。

**F.** 可直接使用下列检查要求。

> 用当前仓库预演 Claude Code 的项目初始化。列出现有技能来源、拟用路径、冲突和回退办法。保留文件、配置和插件登记原样。

### 读懂 Codex 预演

仅预演所选范围。完整设置还包括 [codex/agents](codex/agents/) 中的四个角色和[用户指令](codex/AGENTS.md)。对照[钩子模板](hooks.json)中五个处理器共用的三个脚本，检查生成的绝对命令路径。出现 `skip` 可能意味着只完成了部分设置。

```sh
node scripts/install-codex-local.js --dry-run
```

| 示例 | 用户链接 | 插件 |
|---|---|---|
| `doc-writing` | `skills/doc-writing` | `skills/doc-writing` |
| `linux-freeze-triage` | `skills/general/linux-freeze-triage` | `skills/general/linux-freeze-triage` |
| `autopilot` | `skills/general/autopilot` | `skills/autopilot` |
| `init-agent-config` | `setup/init-agent-config` | — |
| `claude-desktop-sessions` | — | `skills/claude-desktop-sessions` |

同名技能表现不同时，查看[映射方式](adapters/lib/codex-skills.cjs)。安装器对新市场条目设置 `INSTALLED_BY_DEFAULT`。即使界面显示管理员安装，也要在新任务中检查实际发现的技能。已有 Codex CLI 时，可在隔离副本中选做以下合成场景检查。技能探针通过本地模拟回复测试候选列表和显式注入，无法衡量模型的实际选择。

```sh
npm run verify:codex
npm run probe:skills
```

## 1. 启动新的 Python 研究项目
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### 选定项目内容

[科研模板](templates/research-package-py/TEMPLATE_README.md)适用于 Python 3.12 及以上版本，包含 Ruff（格式和静态检查）、mypy（类型检查）与 pytest（测试）的配置。`torch`、`data` 和 `logging` 可选依赖组独立于 `dev`，按实验需求选用。

> 预演新建 Python 包 `river-demo`，模块名为 `river_demo`。提供中英文文档及一项固定输入的本地测试。列出缺少的实现文件。作者身份、许可证和依赖安装另行决定。

若初始化技能可用，Claude Code 选 `init-agent-config`，Codex 选 `init-codex-config`。技能会推断已有信息。你也可以直接指定项目类型、文档语言、回复语言、工具链、来源和偏好。以下示例使用 Git 仓库副本，命令显示新建私有暂存目录的位置。打包版本可能缺少 Git 忽略文件，这时需另行核对忽略规则。

```sh
(
  set -eu
  draft=$(mktemp -d)
  printf '%s\n' "$draft"
  src=templates/research-package-py
  cp "$src/pyproject.template.toml" "$draft/pyproject.toml"
  cp "$src/README.template.md" "$draft/README.md"
  if [ -f "$src/.gitignore" ]; then cp "$src/.gitignore" "$draft/.gitignore"; fi
  mkdir "$draft/river_demo" "$draft/tests"
)
```

### 补全并检查软件包

在上一步输出的目录中填写 `<PROJECT_NAME>`、`<PACKAGE_NAME>` 和 `<DESCRIPTION>`，填写或移除关键词和作者占位项。核对 MIT（模板采用的示例软件许可证）及相应分类声明是否与项目许可一致。补全 README 中的仓库地址、用法、架构和许可证。运行产物与检查点应排除在版本管理之外。

模板声明的命令指向 `river_demo.cli:main`。需要自己补上实现与测试。补齐后，一个可运行的最小项目可以采用以下结构。

```text
river-demo/
├── .gitignore
├── README.md
├── README.zh.md
├── pyproject.toml
├── river_demo/
│   ├── __init__.py
│   └── cli.py
└── tests/
    └── test_cli.py
```

试用时，先创建空的 `river_demo/__init__.py`，在新建的 `river_demo/cli.py` 中写入以下函数。

```python
def main() -> None:
    print('ready')


if __name__ == '__main__':
    main()
```

在 `tests/test_cli.py` 中用 pytest 内置的 `capsys` 捕获并检查真实输出。

```python
from river_demo.cli import main


def test_ready(capsys):
    main()
    assert capsys.readouterr().out == 'ready\n'
```

安装依赖前先检查命令入口和必要文件。检查通过后会打印开发依赖组。

```sh
python3 - <<'PY'
from pathlib import Path
import tomllib

project = tomllib.loads(Path("pyproject.toml").read_text(encoding="utf-8"))["project"]
if project["scripts"]["river-demo"] != "river_demo.cli:main":
    raise SystemExit("Wrong entry point")
for name in ("README.md", "river_demo/__init__.py", "river_demo/cli.py", "tests/test_cli.py"):
    if not Path(name).is_file():
        raise SystemExit("Missing " + name)
print(project["optional-dependencies"]["dev"])
PY
```

获准安装依赖后，在暂存项目中使用 [uv](tooling/python-uv-ruff/README.md)。检查生成的环境与锁文件，遇到错误先处理。确认 pytest 实际收集并执行了预期测试，再运行已安装的命令。

```sh
uv sync --python 3.12 --extra dev
uv run --no-sync ruff check river_demo tests
uv run --no-sync ruff format --check river_demo tests
uv run --no-sync mypy river_demo
uv run --no-sync pytest -v
uv run --no-sync river-demo
```

查看[验证技能](templates/research-package-py/.claude/skills/verify/SKILL.md)，按实际包路径调整。只为所选宿主添加项目指令。可选的 [Claude 钩子](templates/research-package-py/.claude/settings.template.json)会在编辑后尝试改写 Python 文件。只做检查时请保持关闭。

## 2. 启动新的静态个人主页
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### 在本地预览双语页面

[静态站模板](templates/personal-cite-static/TEMPLATE_README.md)使用 HTML、CSS 和 JavaScript，无需构建。初始化时可指定公开页面、中英文、小屏和大屏、仅本地预览。凭据和项目设置应留在服务目录以外。

> 准备个人作品集的中英文本地预览，保留两个语言按钮，逐项核对翻译并列出缺失资源。保持托管与发布设置不变。

以下试用只复制公开源文件。记下输出的目录，后续检查会用到它。

```sh
(
  set -eu
  draft=$(mktemp -d)
  printf '%s\n' "$draft"
  src=templates/personal-cite-static
  mkdir "$draft/locales"
  cp "$src/index.template.html" "$draft/index.html"
  cp "$src/locales/en.template.json" "$draft/locales/en.json"
  cp "$src/locales/zh.template.json" "$draft/locales/zh.json"
)
```

在相关文件里替换 `<SITE_NAME>`、`<DESCRIPTION>`、`<AUTHOR_NAME>` 和 `<DEPLOY_URL>`。尚未发布且网址未定时，可暂时省去规范网址链接。补上引用的样式表，或暂时移除样式引用。用两种语言填写简介和联系方式。若需要在页面中列出论文和项目，还要补充相应数据。

```text
site-preview/
├── index.html
├── css/
│   └── main.css
└── locales/
    ├── en.json
    └── zh.json
```

### 验证译文

在上一步输出的目录执行下列检查。它会逐层比较文本键，并确认页面引用的键在两种语言中均存在。缺少 `about.heading` 时应检查失败。键名一致还无法证明译文质量。

```sh
python3 - <<'PY'
from pathlib import Path
import json
import re

def keys(obj, prefix=""):
    for name, value in obj.items():
        path = prefix + name
        if isinstance(value, dict):
            yield from keys(value, path + ".")
        elif isinstance(value, str) and value.strip():
            yield path
        else:
            raise SystemExit("Missing text at " + path)

def read_keys(lang):
    text = Path(f"locales/{lang}.json").read_text(encoding="utf-8")
    return set(keys(json.loads(text)))

en, zh = read_keys("en"), read_keys("zh")
html = Path("index.html").read_text(encoding="utf-8")
used = set(re.findall(r'data-i18n="([^"]+)"', html))
missing = (en ^ zh) | (used - (en & zh))
if missing or not used:
    raise SystemExit(f"Check locale references: {sorted(missing)}")
print(len(used), "translated fields referenced")
PY
```

仅在回环地址上提供该目录的预览。打开[本地页面](http://127.0.0.1:8000/index.html)，检查完成后用 Ctrl+C 停止服务。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

| 检查 | 预期现象 |
|---|---|
| 切换 EN → 中文 → EN | 两种语言的请求都成功。About 标题切换成“关于”再切回。允许本地存储时刷新后保留语言。 |
| 检查页面元数据和页脚 | 示例加载器写入 `textContent`。需要单独处理描述的 `content` 属性，并把内嵌的页脚标语移出父元素，避免更新父元素时丢失标语。 |
| 比较窄屏和宽屏 | 文字正常换行，控件可见，网络面板中无缺失的样式表或语言文件。 |

模板提供[预览](templates/personal-cite-static/.claude/skills/preview/SKILL.md)、[语言检查](templates/personal-cite-static/.claude/skills/i18n-sync/SKILL.md)和[视觉验证](templates/personal-cite-static/.claude/skills/verify-visual/SKILL.md)。选用的辅助技能安装在公开目录之外。[JSON 检查](templates/personal-cite-static/.claude/settings.template.json)单独审阅。本地预览不会发布网站。

## 3. 把 agent-harness 加到现有项目
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### 记录修改前的状态

在目标项目中查看已暂存、未暂存和未跟踪改动。单独记录本地私有设置。Git 可能不会列出被忽略的文件。将原始内容与链接指向备份到仓库之外的受保护位置。

```sh
git status --short --branch --untracked-files=all
git diff --stat
git diff --cached --stat
```

> 预演为当前宿主增添一项项目验证技能。保留现有构建方式、项目指令、图示、修改历史、钩子和未提交工作。逐文件展示差异、跳过的冲突，并给出能区分实际运行和预演的测试。

### 逐项审查拟用的改动

| 现有情况 | 核查要点 |
|---|---|
| 还没有项目指令 | 有此需求时，Codex 在最近的 `AGENTS.md` 中记录项目事实和检查命令，Claude Code 使用 `CLAUDE.md`。 |
| 已有指令 | 保留手写条目和后续改动。按章节合并所需内容，有冲突的章节先保留原样。 |
| 选择项目技能 | 依宿主使用 `.agents/skills/<name>` 或 `.claude/skills/<name>`。从项目中核对实际目标、脚本和引用文件。 |
| 可选钩子 | 核查 `.codex/hooks.json` 或 `.claude/settings.json` 中每个事件、命令、匹配条件、超时和已有登记。保留无关处理器及权限。 |

就上面的示例而言，改动源码、依赖清单、README、忽略规则或权限清单都超出范围。获准应用后再跑一遍初始检查命令，直接核对新增文件，在已知样例上运行项目验证，再次预演设置。若配置未变，应无需继续写入。

团队若还需控制持续集成成本，可将[三份工作流模板与本地检查](templates/actions-frugal-ci/TEMPLATE_README.md)同现有流程对照。在含此脚本的仓库中运行 `node scripts/actions-budget.mjs .` 估算当前配置。保留已有提交和推送钩子。

## 4. 为单个项目定制规则
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### 简短回复与完整手册可以同时保留

团队可以同时需要简短的聊天回复和详细的上手手册。先分清每条要求约束哪种输出。项目例外可写在项目指令中，放在托管块以外。例如，可按团队工作语言写入下列要求。

> 聊天回复先简短说明结论。更新已有指南时，保留操作步骤、示例、图示、表格、链接和按时间排列的历史记录。过时步骤就地更新。拟删内容单独列出，获得明确许可后再删。

1. **项目范围。** 核对项目本地引入的指令和子目录覆盖项。若某条规则对本项目不适用，只调整项目中的对应引用，保留共享来源。
2. **共享范围。** 托管配置会影响多个项目。下列命令只选对应的一行预演。Claude 配置目录中的忽略清单也是共享的。现有环境已选 `strict` 时，预演也要沿用该配置。
3. **库范围。** 需要修改库时，同时审阅[规则](rules/output-brevity/RULE.md)和[指令片段](rules/output-brevity/snippet.md)。分别测试简短回复和长文更新。

```sh
node bin/rule-activation.mjs --agent codex --apply --dry-run
node bin/rule-activation.mjs --agent claude --apply --dry-run
node bin/rule-activation.mjs --agent opencode --check
```

新开任务，用含有图示和版本表的示例文档验证。要求更新版本号后，查看整份差异。不同宿主的结果有出入时，核对实际生效的项目指令链。

## 5. 给库新增 rule / skill / hook
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

例如，新增 JavaScript 格式检查时，可根据实际需求选择最小的改动。团队约定适合写成规则，可重复操作适合做成技能，自动执行的动作需要测试事件及匹配条件。下列维护助手限在本仓库显式使用。

| 任务 | 示例要求 | 检查 |
|---|---|---|
| [规则](.claude/skills/new-rule/SKILL.md) | `/new-rule prettier-check-before-commit` | 写清触发条件、例外和指令片段，确认无关项目不受影响。 |
| [技能](.claude/skills/new-skill/SKILL.md) | `/new-skill format-staged` | 从每个计划支持的渠道检查入口与引用。 |
| [钩子](.claude/skills/new-hook/SKILL.md) | `/new-hook prettier-format-on-edit` | 测试匹配编辑、近似但不匹配的输入、工具失败和重复事件。 |

Codex 也有对应的[维护助手](.agents/skills/)。同时检查[源清单](adapters/manifest.source.json)、双语清单和模块索引。`skills/general/` 下的共享源可能还需要顶层入口或包装层，应从宿主确认可发现性。具体测试见[贡献指南](docs/CONTRIBUTING.zh.md)。

仅在有意修改来源后，于隔离开发副本中运行构建。此操作会重新生成文件。考虑提交前查看完整改动。

```sh
npm run build
npm run check:manifests
npm run check:docs
npm run test:projection
git diff --stat
git status --short
```

## 6. 更新到最新版
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### 审阅和固定仓库版本

先确定宿主实际使用的仓库，记录版本，备份本地工作以及未跟踪文件。在本地核对远端，避免泄露私有地址。下列抓取操作将连接已核实的远端并更新 Git 引用，示例假设目标分支为 `origin/main`。

```sh
git status --short --branch
git rev-parse HEAD
git fetch --no-tags origin main
git log --oneline HEAD..origin/main
git diff --stat HEAD origin/main
git diff HEAD origin/main -- README.md README.zh.md USAGE.md USAGE.zh.md
```

在改动影响现有链接前，审查脚本、钩子、指令、模板和技能引用。若要固定版本且不切换当前工作副本，请先将终端变量 `reviewed_commit` 设为已审查的完整提交标识。使用新的目标目录和隔离配置。

```sh
git worktree add --detach ../agent-harness-trial "${reviewed_commit:?Set reviewed_commit first}"
```

目标分支干净且更新已获授权时，`git merge --ff-only "$reviewed_commit"` 可将分支快进到审查过的后继提交。如分支分叉或存在本地改动，先停下核查。保留正在进行的工作和旧版来源以便回退。

### 分渠道核查

| 渠道 | 更新后 | 发生回归时 |
|---|---|---|
| 用户链接 | 新开会话检查解析后的目标和依赖资源。 | 比较旧路径与版本，只恢复相关链接。 |
| 插件 | 核对宿主中的来源、版本和缓存。用宿主的更新功能处理选定条目。 | 只停用受影响的新条目，或通过宿主恢复曾验证过的版本。 |
| 已复制的指令或脚本 | 对照保存的副本预演改动，并重做小型本地示例。 | 合并后续编辑后，再恢复受影响的指令块或文件。 |

保留现有设置的步骤详见[回退](#回退)。

## 7. 发布新版本（维护者）
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

使用 [Claude](.claude/skills/publish/SKILL.md) 或 [Codex](.agents/skills/publish/SKILL.md) 发布助手准备依据。确认目标渠道、上一次可用的提交、拟用版本和确切候选提交。按用户影响归类，逐项写明动因、迁移方式、验证和回退。软件包、市场和适配器各自遵循其版本规则。

在隔离候选副本中对照标签和提交历史，执行含隐私审查的[完整发布检查](PUBLISHING.zh.md)。检查打包预览中有无缺少的依赖、私有文件或异常可执行脚本。以下示例仅做本地操作。

```sh
git tag --list 'v*'
git log -5 --oneline
npm run check:manifests
npm run check:docs
npm pack --dry-run --ignore-scripts --json
```

区分提交、打标签、推送、上传软件包和提交市场申请。只执行获准的操作。报告已发布前，核对目标端的提交或产物。

## 疑难排解
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### 定位失败环节

1. **找不到 `/init-agent-config`。** 检查 `setup/init-agent-config/SKILL.md` 与实际 Claude 配置中的链接，运行引导安装预演。仅登记市场不会提供这项独立的初始化技能。
2. **规则似乎没有生效。** 查看托管块和子目录指令。在 Harness 仓库中运行下列对应检查，查看列出的名称和目标位置，再比较新会话和恢复的旧会话。
3. **钩子未触发。** 查看事件、匹配条件、命令路径和信任状态。核对宿主启动环境能否找到需要的工具。在临时项目分别做一次匹配和不匹配的无害编辑，确认执行了哪个处理器。

```sh
node bin/rule-activation.mjs --agent claude --check --verbose
node bin/rule-activation.mjs --agent codex --check --verbose
```

若项目配置文件存在，可在目标项目中执行下一条命令，只列出 Claude 的事件名。信任处理器之前在本地查看实际命令。

```sh
jq -r '(.hooks // {}) | keys[]' .claude/settings.json
```

### 区分命令行工具和 Harness 更新

若 **Codex CLI 安装程序**报告 `Could not find Codex package or platform npm release assets`，查看[更新脚本](scripts/codex-update-safe.js)。获准更新 CLI 后，`npm run update:codex` 会下载并运行安装程序。遇到这一特定资源错误时，脚本可以指定版本重试。随后检查可执行程序路径和版本。Harness 仓库另有自己的版本。

可在[已有问题](https://github.com/jajupmochi/agent-harness/issues?q=is%3Aissue)中查找相同现象。准备新报告时，列出宿主版本、源码提交、所用渠道、预期结果和合成复现步骤。不要公开凭据、个人路径或会话内容。
