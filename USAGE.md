> **Language:** English | [中文](USAGE.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# Set up one host

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
[Guidance and calibration](docs/CAPABILITY_GUIDE.md) explains when to rely on native execution, a single tool cue or a worked check. Preserve user preferences and required review. Escalate help on measured gaps and diagnose infrastructure failures separately.

Use this guide from the root of a trusted local checkout. Start with a preview. For a single task, you can read [a skill](skills/README.md) directly without installing anything.

[Codex](#codex-local-activation) · [Claude Code](#claude-code) · [OpenCode](#opencode) · [Projects](#project-setup) · [Check](#check-an-installation) · [Undo](#rollback)

## Master TOC
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use the host sections for previews and rollback. The walkthroughs below retain the original section numbers.

- [0. Install agent-harness (once per machine)](#0-install-agent-harness-once-per-machine)
- [1. Bootstrap a new Python research project](#1-bootstrap-a-new-python-research-project)
- [2. Bootstrap a new static personal site](#2-bootstrap-a-new-static-personal-site)
- [3. Add agent-harness to an existing project](#3-add-agent-harness-to-an-existing-project)
- [4. Customize a rule for one project](#4-customize-a-rule-for-one-project)
- [5. Add a new rule / skill / hook to the lib](#5-add-a-new-rule--skill--hook-to-the-lib)
- [6. Update agent-harness to the latest version](#6-update-agent-harness-to-the-latest-version)
- [7. Publish a new version (maintainer)](#7-publish-a-new-version-maintainer)
- [Troubleshooting](#troubleshooting)

## Before you write
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. Check the checkout, current branch and local changes. Use `Node.js` 18 or later for the JavaScript tools. The offline adapter tests also use Git, Bash, Python 3 and PyYAML. Check the [host audit](docs/HOST_AUDIT.md) for the versions and limits of actual tests.
2. Select the host and scope. A project instruction, a user skill link, a plugin and an executable hook have different effects. Back up the files that would change and record existing link targets and enabled states privately.
3. Run only the relevant preview. If a target points elsewhere, an instruction is overridden, or a hook is already registered, inspect that difference before proceeding. Never force an install to clear a warning.

## Codex local activation
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Choose one skill source for a fresh setup. The two single-channel options leave existing channels, user instructions, hooks and role profiles alone.

| Scope | Preview | Effect after approval |
|---|---|---|
| User links | `node scripts/install-codex-local.js --links-only --dry-run` | Link 24 skills to this checkout. Future source edits can affect linked skills. |
| Local plugin | `node scripts/install-codex-local.js --plugin-only --dry-run` | Link this checkout as a plugin source and register it in the local marketplace. Check activation separately. |
| Full setup | `node scripts/install-codex-local.js --dry-run` | Request both channels, user instructions, hooks and four role profiles. Inspect each skip. |

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
**Removing `--dry-run` writes the selected changes.** `npm run install:codex` and `npm run activate:codex` invoke the full installer without a preview. The installer leaves `config.toml` alone. Keep explicit model settings. Review the [configuration example](codex/config.toml.example) separately.

By default, user links live under `~/.agents/skills/`. The plugin source link is `~/plugins/agent-harness` and the marketplace file is `~/.agents/plugins/marketplace.json`. `AGENT_HARNESS_HOME` redirects that base. `CODEX_HOME` selects the Codex instruction, hook and agent directory, normally `~/.codex/`. Setting only `CODEX_HOME` does not isolate user links. For tests, use a disposable home, both variables and separate caches.

After registration, inspect `codex plugin list --available --json`. Check the source, plugin ID, version, `installed` and `enabled`. If the selected entry still needs installing and that change is authorized, run `codex plugin add <pluginId>` with the exact listed ID. A plugin cache may contain an older copy. If an existing hook file has custom handlers or cannot be parsed, merge it manually. Even `--force` can skip it and can replace other settings or links. Open a fresh task and inspect `/skills` and `/hooks`. Trust only commands you have reviewed.

The plugin lists 25 skills and shares 23 names with user links. Both include `doc-writing`, `task-orchestrator`, `end-of-turn-marker` and `linux-freeze-triage`, which were missing from the 20-link installer. Only the link set includes `init-agent-config` for Claude projects. Only the plugin adds `agent-harness-general` and `claude-desktop-sessions`. In Codex, `autopilot`, `verify-visual` and `end-of-turn-marker` require explicit invocation.

## Claude Code
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Preview `node bin/deploy-skills.mjs --agent claude`. If all proposed links are wanted, add `--apply`. To use a plugin instead, follow the [Claude installation guide](docs/PLUGIN_INSTALL.md). Confirm that you can find the desired skill before invoking it. The [setup skill](setup/init-agent-config/SKILL.md) lives outside the ordinary plugin skill tree.

Preview a specific hook with `node bin/deploy-hooks.mjs --hook review-gate`. For existing registrations `--apply` fills missing scripts. To preview a new registration, name one hook and add `--enable-new`. Add `--apply` only after inspecting the commands and matchers. With a custom `CLAUDE_CONFIG_DIR`, avoid enabling `review-gate` or `task-ledger` because the installer rejects their hardcoded default paths. Do not assume a running session has reloaded anything.

## OpenCode
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Run `node bin/deploy-skills.mjs --agent opencode` and inspect the destinations under `XDG_CONFIG_HOME` or the default `~/.config`. Add `--apply` for authorized links. [`opencode.json`](opencode.json) lists project instruction paths. In a different project select only paths that resolve there. `node bin/rule-activation.mjs --agent opencode --check` checks the projection. Verify actual loading in the target host.

The [project idle handler](.opencode/plugin/review-gate.js) and [V2 server handler](adapters/opencode-v2/review-gate.mjs) use different events. Select the supported integration and avoid duplicate delivery. Keep trusted global code independent of the project being checked.

## Project setup
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. For a new Python package, preview [the research starter](templates/research-package-py/TEMPLATE_README.md). For a multilingual website, inspect [the static site starter](templates/personal-cite-static/TEMPLATE_README.md). Work in a scratch directory first. Fill only known values and choose the tests that exercise the project.
2. In an existing project, inspect its instructions, local configuration, hooks and untracked files. Ask [the Claude setup skill](setup/init-agent-config/SKILL.md) or [the Codex setup skill](skills/init-codex-config/SKILL.md) to propose a file list and diff. Keep manual settings and other hosts intact.
3. For shared preferences, [preview a managed block](docs/CONSUMPTION.md). Choose `adaptive` for direct authorized edits or `strict` for phase and edit approvals. Recheck project overrides and nested instructions after applying. Repeating setup should leave no unexpected changes.

## Check an installation
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

With Python 3.11 or later and PyYAML, `npm run --silent audit:local` reads user skill directories and summarizes enabled settings for Codex and Claude Code. It reports local metadata and link issues. It cannot show which source a session loaded or invoked. Verify one harmless example in a fresh session, such as requesting a single sentence edit and checking the chosen skill path, output and unexpected side effects.

| Symptom | Check |
|---|---|
| A skill is missing or outdated | Compare the resolved user link, plugin cache, current revision and invocation policy. A skipped target needs review. |
| An old preference returns | Compare the [selected profile](docs/CONSUMPTION.md), overrides and project files. Try a new thread alongside the resumed one. |
| An edit gets no review | Verify all [required events](docs/USER_GUIDE.md#review-gate), script locations, permissions and trust. A legacy Stop-only entry misses the edit. |
| A reviewer can write | Check the parent session’s permissions and external tools. Use the [read-only procedure](docs/MODEL_ROUTING.md#review-permissions). |

Use `npm run check:manifests` and `npm run check:docs` for source consistency. In a disposable checkout, `npm run verify:codex` exercises local adapters. The [host audit](docs/HOST_AUDIT.md) distinguishes file checks, synthetic events, runtime observations and untested behavior.

## Rollback
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. Compare the current configuration with your recorded changes. Disable only the plugin or hook you just enabled. Preserve registrations that already existed.
2. Remove a newly created link only if it still points to the expected source. Restore only the affected instruction block or settings entry. If someone has edited it since installation, merge those changes first.
3. Start a fresh session. Confirm the original paths, permissions and expected behavior. If a checkout update is needed later, review the incoming diff before changing a linked source. See [release checks](PUBLISHING.md) for publication.

## 0. Install agent-harness (once per machine)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### Get the source

If you already have a trusted checkout, work there and skip the clone. Otherwise choose a new directory. The first command contacts GitHub and writes a local copy. The remaining examples use a shell such as Bash. Run each group from the harness root unless the example names a different project.

```sh
git clone https://github.com/jajupmochi/agent-harness.git
cd agent-harness
```

Before running the project's scripts, check the source and revision. Review any changes in a reused checkout. Keep the location stable if you plan to link skills to it.

```sh
git status --short --branch
git log -1 --oneline
node --version
python3 --version
```

When a skill is missing in Codex, follow its delivery route below. Compare the link's target or inspect the registered plugin and installed copy. Then check discovery and test one explicit invocation. A working channel is sufficient for a new setup.

```mermaid
flowchart TD
    Source["Harness checkout"] --> Links["User skill links"]
    Source --> Entry["Local marketplace entry"]
    Entry --> Plugin["Installed and enabled plugin"]
    Links --> List["Codex skill list"]
    Plugin --> List
    List --> Test["Explicit invocation in a fresh task"]
```

### Six ways to start with Claude Code

Choose by what you need. Only the first option targets the setup skill alone. For Codex and OpenCode, use the separate host sections above.

| Goal | First action | What to expect |
|---|---|---|
| A · Initialize projects | Preview `node bin/install.js --dry-run` | One setup skill linked from the Claude profile's own checkout |
| B · Browse plugins | Inspect the marketplace source in `/plugin` | Review the entry and choose scope before installation |
| C · Install from a known marketplace | Check the local manifest and marketplace name | A plugin package with its own version and cache |
| D · Use this checkout directly | Preview `node bin/deploy-skills.mjs --agent claude` | The full registered skill set, including project setup |
| E · Share one rule | Add a reviewed local import to a project's instructions | One instruction without installing a plugin |
| F · Ask the agent to inspect first | Adapt the request below | A scoped proposal with paths and conflicts |

**A.** The [bootstrapper](bin/install.js) targets `agent-harness` and `skills/init-agent-config` inside the Claude profile. It checks the existing repository and origin before linking. If both are absent, a preview in a clean profile reports `Would clone agent-harness and link /init-agent-config`. Omit `--dry-run` only for an approved installation. Rerunning it leaves existing source revisions alone.

```sh
node bin/install.js --dry-run
```

The `npx github:jajupmochi/agent-harness --dry-run` shortcut can download and execute code and populate the npm cache before the bootstrapper previews its work. Run from an inspected checkout when you need control over the revision.

**B–C.** With a compatible CLI, validate the checkout first. Inspect the [marketplace](.claude-plugin/marketplace.json). Skip registration if this exact source is already present. The second and third commands change configuration. Check granted scope, installed version and actual skills in a new session. [Plugin setup](docs/PLUGIN_INSTALL.md) covers rollback.

```sh
claude plugin validate --json .
claude plugin marketplace add .
claude plugin install agent-harness@agent-harness
```

**D.** The native deployer labels a new link `link` and an existing match `ok`. Investigate `kept` (a different target) and `nosrc` (a missing or unusable source) even if the preview exits successfully. Either one prevents this deployment from writing any links. The same applies to OpenCode.

**E.** For example, import `@~/.claude/agent-harness/rules/pre-edit-confirmation/snippet.md` into the project's `CLAUDE.md` only if it resolves to the chosen source. Confirm the [import](docs/CONSUMPTION.md) in the host. Avoid relying on a remote raw URL to refresh automatically.

**F.** A request for inspection can be as specific as this.

> Use this checkout to preview project setup for Claude Code. Show the existing skill source, proposed paths, conflicts and a way to undo the change. Leave the files, settings and plugin registrations unchanged.

### Inspect a Codex preview

Run the preview for the chosen scope only. Full setup also covers the four role files in [codex/agents](codex/agents/) and the user [guidance](codex/AGENTS.md). Compare the three distinct scripts behind five handlers in the [hook template](hooks.json) with the rendered absolute commands. A `skip` can leave a partial setup.

```sh
node scripts/install-codex-local.js --dry-run
```

| Example | User link | Plugin |
|---|---|---|
| `doc-writing` | `skills/doc-writing` | `skills/doc-writing` |
| `linux-freeze-triage` | `skills/general/linux-freeze-triage` | `skills/general/linux-freeze-triage` |
| `autopilot` | `skills/general/autopilot` | `skills/autopilot` |
| `init-agent-config` | `setup/init-agent-config` | — |
| `claude-desktop-sessions` | — | `skills/claude-desktop-sessions` |

Inspect [the mapping](adapters/lib/codex-skills.cjs) when identically named skills behave differently. The installer sets `INSTALLED_BY_DEFAULT` on a new marketplace entry. Check discovery in a new task even if the interface shows an administrative installation. If the Codex CLI is available, the following optional checks use synthetic scenarios in an isolated checkout. The discovery probe uses a local reply to test candidate listing and explicit injection. It cannot measure model choice.

```sh
npm run verify:codex
npm run probe:skills
```

## 1. Bootstrap a new Python research project
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### Choose the project pieces

The [research starter](templates/research-package-py/TEMPLATE_README.md) targets Python 3.12 or later. It includes configuration for Ruff (formatting and lint), mypy (type checks) and pytest (tests). The optional groups `torch`, `data` and `logging` are independent of `dev`. Enable only dependencies your experiment uses.

> Preview a new Python package named `river-demo`, imported as `river_demo`. Use English and Chinese documentation and a local test with fixed inputs. List the missing implementation files. Leave author identity, license and dependency installation for a separate decision.

Use `init-agent-config` in Claude Code or `init-codex-config` in Codex if available. The skills infer known details. You can specify project type, documentation language, reply language, tooling, source and selected preferences without waiting for a questionnaire. The following example uses a Git checkout and prints the location of a new private staging directory. A package archive may omit the Git ignore file. In that case, review the ignore patterns separately.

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

### Fill and inspect the package

In the printed directory, set `<PROJECT_NAME>`, `<PACKAGE_NAME>` and `<DESCRIPTION>`. Fill or remove the sample keywords and author fields. Check that MIT (the example software license) and the matching classifier both reflect the chosen license. Replace the example repository address, usage, architecture and license in the README. Keep run outputs and checkpoints outside version control.

The template declares a command pointing to `river_demo.cli:main`. Supply the implementation and tests. A minimal working project could have this layout once those files are added.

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

For the trial, create an empty `river_demo/__init__.py` and put this function in the new `river_demo/cli.py`.

```python
def main() -> None:
    print('ready')


if __name__ == '__main__':
    main()
```

In `tests/test_cli.py` use pytest's built-in `capsys` fixture to inspect the actual output.

```python
from river_demo.cli import main


def test_ready(capsys):
    main()
    assert capsys.readouterr().out == 'ready\n'
```

Confirm the entry point and required files before installing dependencies. This check prints the development dependency group.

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

When dependency installation is authorized, use [uv](tooling/python-uv-ruff/README.md) in the staged project. Inspect the new environment and lockfile. Stop on an error. Confirm that pytest collected and ran the intended test, then exercise the installed command.

```sh
uv sync --python 3.12 --extra dev
uv run --no-sync ruff check river_demo tests
uv run --no-sync ruff format --check river_demo tests
uv run --no-sync mypy river_demo
uv run --no-sync pytest -v
uv run --no-sync river-demo
```

Review the [verification skill](templates/research-package-py/.claude/skills/verify/SKILL.md) and adapt package paths. Add a project instruction only for the chosen host. The optional [Claude hook](templates/research-package-py/.claude/settings.template.json) can rewrite Python files after edits. Keep it inactive for a check-only workflow.

## 2. Bootstrap a new static personal site
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### Build a local bilingual preview

The [static starter](templates/personal-cite-static/TEMPLATE_README.md) uses HTML, CSS and JavaScript without a build step. A useful setup request specifies a public page, both languages, a small screen and a large screen, and a local-only preview. Keep credentials and project settings outside the served directory.

> Prepare a local English and Chinese portfolio preview. Preserve both language buttons, check every translated field and report missing assets. Leave hosting and publication untouched.

This trial copies only the public source files. Keep the printed directory for the checks below.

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

Replace `<SITE_NAME>`, `<DESCRIPTION>`, `<AUTHOR_NAME>` and `<DEPLOY_URL>` in the relevant files. For an unpublished draft, omit the canonical link until its destination is known. Supply the referenced stylesheet or omit its link. Complete the biography and contact fields in both languages. Add publication and project data if the page should list them.

```text
site-preview/
├── index.html
├── css/
│   └── main.css
└── locales/
    ├── en.json
    └── zh.json
```

### Verify the translations

Run this check from the printed directory. It compares nested text keys and checks that the HTML uses keys found in both languages. A missing `about.heading` should fail the check. Equal key sets alone cannot establish translation quality.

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

Serve that directory on loopback. Open [the local page](http://127.0.0.1:8000/index.html) and stop the server with Ctrl+C after the check.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

| Test | Expected observation |
|---|---|
| Switch EN → 中文 → EN | Both locale requests succeed. The About heading changes to 关于 and back. A reload keeps the selection when local storage is available. |
| Check page metadata and footer | The sample loader sets `textContent`. Handle the description's `content` attribute explicitly and separate the nested footer tagline so replacing its parent preserves it. |
| Inspect narrow and wide views | Text wraps, controls stay visible, and the network panel shows no missing stylesheet or locale. |

The template offers [preview](templates/personal-cite-static/.claude/skills/preview/SKILL.md), [locale checks](templates/personal-cite-static/.claude/skills/i18n-sync/SKILL.md) and [visual verification](templates/personal-cite-static/.claude/skills/verify-visual/SKILL.md). Install only the selected helpers outside the public directory. Review [JSON validation](templates/personal-cite-static/.claude/settings.template.json) separately. A local preview does not publish the site.

## 3. Add agent-harness to an existing project
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### Record the starting point

In the target project, check staged, unstaged and untracked changes. Record private local settings separately. Git can omit ignored files. Keep original content and link targets in a protected backup outside the repository.

```sh
git status --short --branch --untracked-files=all
git diff --stat
git diff --cached --stat
```

> Preview adding one project verification skill for this host. Preserve the existing build, project instructions, diagrams, change history, hooks and uncommitted work. Show a per-file diff, skipped conflicts and a test that distinguishes a real run from a dry run.

### Review the proposed changes

| Existing state | What to review |
|---|---|
| No instructions yet | Add project facts and checks to the nearest `AGENTS.md` for Codex or `CLAUDE.md` for Claude Code if requested. |
| Existing instructions | Keep manual entries and later edits. Merge requested changes by section or leave a conflicting section untouched. |
| Selected project skill | Use `.agents/skills/<name>` or `.claude/skills/<name>` for the corresponding host. Verify the target, scripts and referenced files from the project. |
| Optional hook | Inspect each event, command, matcher, timeout and existing registration in `.codex/hooks.json` or `.claude/settings.json`. Preserve unrelated handlers and permissions. |

For the example above, a diff that changes source code, dependency manifests, the README, ignore patterns or permission lists is outside scope. Repeat the baseline commands after applying an authorized change. Check new files directly, run the project's verification on a known example, then repeat setup in preview mode. An unchanged setup should need no additional writes.

If a team also wants to limit continuous integration costs, compare the [three workflow templates and local checks](templates/actions-frugal-ci/TEMPLATE_README.md) with its existing checks. Measure the current configuration with `node scripts/actions-budget.mjs .` in a checkout containing this script. Keep any existing commit and push hooks.

## 4. Customize a rule for one project
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### Keep replies short and manuals complete

A team can want concise chat replies and a detailed onboarding manual. Decide which instruction governs each output. Use a project note outside the managed block for a project exception. For example, in the project's own instructions write this requirement in the team's working language.

> Lead chat replies with a short answer. When updating an existing guide, keep its procedures, examples, diagrams, tables, links and chronological history. Update obsolete steps in place. List any proposed removal separately and wait for explicit approval before deleting content.

1. **Project scope.** Review the project's local import or instruction and nested overrides. If it is the wrong rule for this project, change only that reference. Keep shared sources intact.
2. **Shared scope.** A managed profile affects multiple projects. Preview only the relevant line below. The ignore list in the Claude profile is also shared. Preserve a selected `strict` profile when previewing an existing strict setup.
3. **Library scope.** For changes that belong in the library, review the [rule](rules/output-brevity/RULE.md) and its [snippet](rules/output-brevity/snippet.md) together. Test a short response and a long document edit.

```sh
node bin/rule-activation.mjs --agent codex --apply --dry-run
node bin/rule-activation.mjs --agent claude --apply --dry-run
node bin/rule-activation.mjs --agent opencode --check
```

Verify with a fresh task using an example document that contains a diagram and a release table. Request a version update and compare the entire diff. Inspect the actual project instruction chain if results differ across hosts.

## 5. Add a new rule / skill / hook to the lib
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

For a JavaScript formatting check, choose the smallest useful addition. A team convention can be a rule. A repeatable procedure can be a skill. An automatic action needs a tested event and matcher. The repository helpers below are for explicit use in this checkout.

| Task | Example request | Checks |
|---|---|---|
| [Rule](.claude/skills/new-rule/SKILL.md) | `/new-rule prettier-check-before-commit` | Write the trigger, exceptions and snippet. Keep unrelated projects unaffected. |
| [Skill](.claude/skills/new-skill/SKILL.md) | `/new-skill format-staged` | Verify the entry point and references through each intended delivery channel. |
| [Hook](.claude/skills/new-hook/SKILL.md) | `/new-hook prettier-format-on-edit` | Test a matching edit, a near miss, a failed tool and a repeated event. |

Codex has corresponding [maintenance helpers](.agents/skills/). Inspect the [source manifest](adapters/manifest.source.json), both inventories and the module index. A shared source under `skills/general/` may also need a top-level entry or wrapper. Confirm by checking discovery from the host. Follow [contribution guidance](docs/CONTRIBUTING.md) for the specific tests.

Run the build only after intentional source changes in a disposable development checkout. It regenerates files. Review the complete diff before considering a commit.

```sh
npm run build
npm run check:manifests
npm run check:docs
npm run test:projection
git diff --stat
git status --short
```

## 6. Update agent-harness to the latest version
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### Review and pin a checkout

First identify which checkout the host actually uses. Record the revision and back up any local work, including untracked files. Confirm the remote locally without sharing private addresses. The fetch below contacts the verified remote and updates Git references. It assumes `origin/main` is the intended branch.

```sh
git status --short --branch
git rev-parse HEAD
git fetch --no-tags origin main
git log --oneline HEAD..origin/main
git diff --stat HEAD origin/main
git diff HEAD origin/main -- README.md README.zh.md USAGE.md USAGE.zh.md
```

Review changed scripts, hooks, instructions, templates and skill references before they reach active links. To test a pinned revision without switching the live checkout, set the shell variable `reviewed_commit` to the reviewed full commit ID. Use a new destination and isolated settings.

```sh
git worktree add --detach ../agent-harness-trial "${reviewed_commit:?Set reviewed_commit first}"
```

On a clean, authorized target branch, `git merge --ff-only "$reviewed_commit"` can advance to the reviewed descendant. Stop on divergence or local edits. Never replace ongoing work to make an update fit. Keep the old source available for rollback.

### Check each delivery channel

| Channel | After the update | If a regression appears |
|---|---|---|
| User link | Check the resolved target and referenced resources in a fresh session. | Compare the previous path and revision before restoring just the affected link. |
| Plugin | Inspect the host's installed source, version and cache. Use the host's update controls for the chosen entry. | Disable only the affected new entry or restore a previously verified version through the host. |
| Copied instructions or scripts | Preview changes against the saved copy and replay a small local example. | Restore the affected block or file only after reconciling later edits. |

For more on preserving existing settings, see [rollback](#rollback).

## 7. Publish a new version (maintainer)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use the [Claude](.claude/skills/publish/SKILL.md) or [Codex](.agents/skills/publish/SKILL.md) release helper to prepare evidence. Identify the intended release channel, previous working revision, proposed version and exact candidate. Group changes by user impact. Include the reason, migration steps, verification and rollback for each change. Keep independent package, marketplace and adapter versions aligned with their own schemes.

In an isolated candidate, compare tags with the actual commit history. Run the [full release checklist](PUBLISHING.md), including privacy review. Inspect the package preview for missing dependencies, private files or unexpected executable scripts. These examples stay local.

```sh
git tag --list 'v*'
git log -5 --oneline
npm run check:manifests
npm run check:docs
npm pack --dry-run --ignore-scripts --json
```

Keep commit, tag, push, package upload and marketplace submission distinct. Perform only the authorized actions. Verify the destination's resulting commit or artifact before reporting publication.

## Troubleshooting
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### Find the failing step

1. **Missing `/init-agent-config`.** Check `setup/init-agent-config/SKILL.md` and the link in the effective Claude profile. Run the bootstrap preview. A registered marketplace alone does not supply this separate setup skill.
2. **A rule seems inactive.** Inspect managed blocks and nested instructions. Run the matching check below in the harness checkout. Check the listed names and destination. Try a new thread and compare with the resumed one.
3. **A hook never fires.** Inspect the event, matcher, command path and trust state. Check that the host can find the required tools in its startup environment. Use a harmless matching edit and a nonmatching edit in a disposable project. Check which handler ran.

```sh
node bin/rule-activation.mjs --agent claude --check --verbose
node bin/rule-activation.mjs --agent codex --check --verbose
```

To list only the event names from a project's Claude configuration, run this in the target project if the file exists. Inspect actual handler commands locally before trusting them.

```sh
jq -r '(.hooks // {}) | keys[]' .claude/settings.json
```

### Distinguish CLI updates from harness updates

If the **Codex CLI installer** reports `Could not find Codex package or platform npm release assets`, inspect [the update wrapper](scripts/codex-update-safe.js). With approval for the CLI update, `npm run update:codex` downloads and runs the installer. It can retry this specific asset error with an explicit release. Check the executable path and version afterwards. The harness checkout has a separate revision.

Search [existing issues](https://github.com/jajupmochi/agent-harness/issues?q=is%3Aissue) for a matching symptom. For a new report, prepare the host version, source revision, selected channel, expected result and a synthetic reproduction. Keep credentials, personal paths and session contents private.
