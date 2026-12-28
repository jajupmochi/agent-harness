> **Language:** English | [中文](INVENTORY.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# Inventory

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
[Guidance and calibration](docs/CAPABILITY_GUIDE.md) explains when to rely on native execution, a single tool cue or a worked check. Preserve user preferences and required review. Escalate help on measured gaps and diagnose infrastructure failures separately.

[Setup and rollback](USAGE.md) · [Host audit](docs/HOST_AUDIT.md) · [Model permissions](docs/MODEL_ROUTING.md) · [Evaluation](docs/SEMANTIC_EVAL.md) · [Portability](docs/SKILL_PORTABILITY.md)

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Earlier evidence is in the [0.2.0 notes](docs/ADAPTIVE_RELEASE.md) and [initial audit](docs/strategy/AUDIT_REPORT_2026-12-27.md).

## Master TOC

- [Status](#status)
- [Rules](#rules)
- [Skills](#skills)
- [Hooks](#hooks)
- [Recommendations](#recommendations)
- [Tooling](#tooling)
- [Templates](#templates)
- [Setup](#setup)
- [Repo tooling](#repo-tooling)
- [Codex adapter](#codex-adapter)

## Status

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
**Source versions** — package and Claude plugin `0.2.1`, Codex plugin `0.2.1+codex.20261228`. See [release checks](PUBLISHING.md) for publication. Installed versions may differ.

The [source manifest](adapters/manifest.source.json) records 32 rules, 24 skills, eight hooks, 22 recommendations, three tooling groups and three templates. Use `npm run check:manifests` to compare the generated files.

With Python 3.11 or later and PyYAML, `npm run --silent audit:local` reads user skill directories and summarizes enabled settings for Codex and Claude Code. It reports local metadata and link issues. It cannot show which source a session loaded or invoked.

## Rules
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The shared [profile](docs/CONSUMPTION.md) selects ten snippets. Other rules are optional. The scope column describes where each rule can help. It grants no permission to publish, synchronize data or change settings.

| Rule | Scope | One-line |
|---|---|---|
| [`native-capability-first`](rules/native-capability-first/RULE.md) | universal | Prefer the simplest effective native capability. Preserve privacy, user choices and safety checks. |
| [`chinese-output`](rules/chinese-output/RULE.md) | personal | Use Chinese for explanations by preference and preserve the requested deliverable language. |
| [`pre-edit-confirmation`](rules/pre-edit-confirmation/RULE.md) | universal | Do authorized reversible work directly. Confirm unclear scope, irreversible steps and explicit strict checkpoints. |
| [`no-ssh-username-probing`](rules/no-ssh-username-probing/RULE.md) | universal | Verify the exact account, port and credential before contacting a host. Diagnose failures without trying other usernames. |
| [`root-cause-before-fix`](rules/root-cause-before-fix/RULE.md) | personal | Trace the observed failure to its cause. Consult version history when it helps explain a regression. |
| [`ai-provenance`](rules/ai-provenance/RULE.md) | universal | Label every AI generated code or document block with tool, model, version and effort (inline comment plus commit trailers) for audit |
| [`fallback-discipline`](rules/fallback-discipline/RULE.md) | personal | Fallback/pass judged by scenario: deploy allows but must log detail; test/dev must fix-on-spot or raise, never silently hide a bug |
| [`phased-planning`](rules/phased-planning/RULE.md) | universal | Plan dependencies and risks when needed. Pause at requested checkpoints. |
| [`plugin-preflight`](rules/plugin-preflight/RULE.md) | universal | Check availability, compatibility and permissions when needed. |
| [`ui-iteration-loop`](rules/ui-iteration-loop/RULE.md) | ui-project | Compare rendered work with the reference, then iterate on observed gaps. |
| [`output-brevity`](rules/output-brevity/RULE.md) | personal | Lead with the answer. Honor exact output constraints. |
| [`human-readable-output`](rules/human-readable-output/RULE.md) | personal | Give concise, actionable answers in the requested form. |
| [`writing-style`](rules/writing-style/RULE.md) | personal | Preserve meaning, qualifications and technical terms. Edit only the requested scope. |
| [`tool-proactivity`](rules/tool-proactivity/RULE.md) | personal | Use a tool when it adds value within the authorized scope. |
| [`browser-session-hygiene`](rules/browser-session-hygiene/RULE.md) | personal | Close agent-opened browser tabs at task end; signed-in browsing stays read-only; chrome-devtools autoConnect vs Playwright per job. Companion doc: `recommendations/opencode-browsers.md` |
| [`business-doc-standards`](rules/business-doc-standards/RULE.md) | personal | Business/funding docs for a non-business founder: textbook voice, currency by audience, external-sources-only with clickable + locally archived citations, abbreviation tables, reproducible numbers, reading guide |
| [`no-reread-files`](rules/no-reread-files/RULE.md) | personal | Reuse reliable context. Refresh affected details when evidence changes. |
| [`bilingual-docs`](rules/bilingual-docs/RULE.md) | optional | `NAME.md` + `NAME.zh.md` convention (consumer-side opt-in via `setup/init-agent-config`) |
| [`end-of-turn-marker`](rules/end-of-turn-marker/RULE.md) | personal | Optional workflow marker. Omit it for exact output. |
| [`always-on-verification`](rules/always-on-verification/RULE.md) | research-pkg | Verify claims with relevant checks. Look for alternative explanations of research conclusions. |
| [`autorun-mode`](rules/autorun-mode/RULE.md) | personal | Continue authorized work through verification, without automatic publishing or configuration changes. |
| [`multi-round-redesign`](rules/multi-round-redesign/RULE.md) | ui-project | Choose iterations using measured gaps and the user’s requested scope. |
| [`latex-edit-policy`](rules/latex-edit-policy/RULE.md) | research-pkg | When editing `.tex`/`.sty`/`.cls`/`.bib`: hard fixes direct; soft (content) edits comment-don't-delete with `% [orig YYYY-MM-DD]` inline backup (overrides output-brevity for LaTeX content) |
| [`clickable-links`](rules/clickable-links/RULE.md) | personal | Every commit / file / line / PR / doc / source reference is a full clickable link — never a bare hash, partial path, or half URL |
| [`design-artifacts`](rules/design-artifacts/RULE.md) | personal | Designed an API / UI? List endpoints with clickable local test links (Swagger/Storybook) + give the live preview link + embed a screenshot — in the doc and in the summary |
| [`test-first`](rules/test-first/RULE.md) | personal | Exercise changed behavior before or alongside implementation. Expand coverage according to risk. |
| [`design-modes`](rules/design-modes/RULE.md) | personal | Match verification to risk and the user’s goal. |
| [`regression-test-on-bugfix`](rules/regression-test-on-bugfix/RULE.md) | universal | Every bug fix MUST ship a regression test that fails on the old code and passes after the fix (red→green); a behavioral fix without one is not done |
| [`incremental-delivery`](rules/incremental-delivery/RULE.md) | universal | Verify and report independent work as it becomes ready. Publish only with authorization. |
| [`parity-restoration`](rules/parity-restoration/RULE.md) | universal | Compare each component, classify differences and keep the reference intact. Change only approved targets. |
| [`commit-discipline`](rules/commit-discipline/RULE.md) | universal | Use meaningful conventional commits when requested. Inspect any existing hook before enabling validation. |
| [`deploy-process`](rules/deploy-process/RULE.md) | optional | Authorized deployment procedures and backups. |

See [`rules/README.md`](rules/README.md) for usage details and scope-tag definitions.

## Skills
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The table covers 23 skills. [Setup](#setup) adds the 24th, `init-agent-config`. Use the actual name and path listed by your host. A template is available for adaptation even if no slash command is registered. The four maintenance skills in `.agents/skills/` apply only to this repository.

| Skill | Group | When to consider | Purpose |
|---|---|---|---|
| [`verify-template`](skills/general/verify-template/SKILL.md) | general | project template | Adapt the project’s own test commands for local verification. |
| [`preview-template`](skills/general/preview-template/SKILL.md) | general | project template | Choose an existing project preview command. Check permissions and clean up any server you start. |
| [`long-running-tasks`](skills/general/long-running-tasks/SKILL.md) | general | long operations | Choose a bounded timeout, background job or monitor according to the host. |
| [`verify-visual`](skills/general/verify-visual/SKILL.md) | general | explicit in Codex | Check a rendered view against the supplied reference. |
| [`privacy-redact`](skills/general/privacy-redact/SKILL.md) | general | privacy review | Identify and redact sensitive paths, account details and credentials before sharing. |
| [`code-verifier`](skills/general/code-verifier/SKILL.md) | general | execution claims | Check the command, real output, exit status and whether the test exercises the claim. |
| [`research-critic`](skills/general/research-critic/SKILL.md) | general | research judgments | Check methods, comparisons and support for conclusions. Skip routine proofreading. |
| [`system-cleanup`](skills/general/system-cleanup/SKILL.md) | general | disk pressure | Diagnose disk usage and separate inspection from authorized cleanup. |
| [`linux-freeze-triage`](skills/general/linux-freeze-triage/SKILL.md) | general | Linux freeze | Check evidence for display issues, resource exhaustion and driver problems. |
| [`figma-design-fetch`](skills/figma-design-fetch/SKILL.md) | general | design handoff | Use a reviewed Figma connection to inspect the specified node and compare the implementation. |
| [`figma-authoring-constraints`](skills/figma-authoring-constraints/SKILL.md) | general | Figma authoring | Check variables, layout, components and tokens for handoff. |
| [`autoresearch-toolfinder`](skills/general/autoresearch-toolfinder/SKILL.md) | general | tool selection | Query an existing local research tool index. Refreshing remote data needs separate scope. |
| [`autopilot`](skills/general/autopilot/SKILL.md) | general | explicit in Codex | Inspect or configure an explicitly requested schedule. A single task creates no timer. |
| [`doc-writing`](skills/doc-writing/SKILL.md) | general | on demand | Project documents, proposals and papers. Preserve meaning in short edits. Load the [academic guide](skills/doc-writing/references/academic-editing.md) as needed. |
| [`task-orchestrator`](skills/task-orchestrator/SKILL.md) | general | on demand | Plan dependent, high risk or multi-session work using available host tools. |
| [`task-relationship-analysis`](skills/task-relationship-analysis/SKILL.md) | general | linked tasks | Resolve shared dependencies, conflicts and ordering. Three or more independent edits need no matrix. Use a matrix on request or for many overlapping dependencies. |
| [`memory-flywheel`](skills/memory-flywheel/SKILL.md) | general | on demand | Recall decisions or record a short approved handoff. |
| [`prompt-library`](skills/prompt-library/SKILL.md) | general | on demand | Reuse sanitized prompts. Import private history only on explicit request. |
| [`agent-update-watcher`](skills/agent-update-watcher/SKILL.md) | general | version comparison | Compare supplied snapshots against recorded versions. Fetching updates requires a separate step. |
| [`tui-installer`](skills/tui-installer/SKILL.md) | general | terminal tools | Inspect installed terminal tools before planning any installation. |
| [`agent-config-adapter`](skills/agent-config-adapter/SKILL.md) | general | host migration | Map instructions and permissions across hosts while preserving explicit model settings. |
| [`init-codex-config`](skills/init-codex-config/SKILL.md) | general | Codex setup | Propose project instructions, skills and optional hooks. Preserve existing Claude settings. |
| [`end-of-turn-marker`](skills/end-of-turn-marker/SKILL.md) | general | explicit in Codex | Add a requested status marker. Exact format wins. |

See [`skills/README.md`](skills/README.md) for usage details.

## Hooks
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Eight recipes are registered. The Claude Stop override is separate. Preview one hook with `node bin/deploy-hooks.mjs --hook review-gate` and check the [host restrictions](USAGE.md#claude-code). The table describes Claude recipes. See the [Codex adapter](#codex-adapter) for Codex behavior.

| Hook | Event | Matcher | Context | One-line |
|---|---|---|---|---|
| [`ruff-format-on-edit`](hooks/ruff-format-on-edit/README.md) | `PostToolUse` | `Write\|Edit` | research-pkg / any Python | Auto-format Python files with ruff after Claude edits |
| [`jq-validate-json`](hooks/jq-validate-json/README.md) | `PostToolUse` | `Write\|Edit` | static-site / JSON-config | Block next tool call if Claude wrote invalid JSON to configured paths |
| [`typecheck-on-edit`](hooks/typecheck-on-edit/README.md) | `PostToolUse` | `Write\|Edit` | frontend / TypeScript | After a `.ts(x)` edit: prettier + `tsc --noEmit`; **type errors exit 2 and block the turn** (Figma→code quality spine) |
| [`block-env-read`](hooks/block-env-read/README.md) | `PreToolUse` | `Read` | any repo with secrets | Deny reading `.env*` so secrets never enter the transcript (exit 2) |
| [`ssh-guard`](hooks/ssh-guard/README.md) | `PreToolUse` | `Bash` | any project with SSH access | Block SSH username-probing (2nd distinct `user@host` in a burst) — the fail2ban-tripping pattern that IP-bans you; enforces `no-ssh-username-probing` (exit 2) |
| [`review-gate`](hooks/review-gate/README.md) | Claude `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `Stop` | `Write`, `Edit`, `Bash` | code changes | Reset tracking, guard publishing, prompt for review in the editing turn and run local checks at Stop. Blocking review is optional. |
| [`task-ledger`](hooks/task-ledger/README.md) | Stop + UserPromptSubmit | — | active round | Check evidence in the owning session. Capture only explicit ledger summaries. Legacy rounds can be project scoped. |
| [`memory-supervisor`](hooks/memory-supervisor/README.md) | Stop | — | opt in | Activity counts only by default when enabled. |
| [`needs-user-stop`](hooks/needs-user-stop/README.md) | Stop | — | Claude | Optional override outside bulk deployment. Keep off with mandatory gates. |

See [hook setup](hooks/README.md) and the [host guide](docs/MULTI_AGENT_GUIDE.md). Codex needs all three events in [`hooks.json`](hooks.json). An older Stop-only registration misses edit attribution.

Codex [Ruff](scripts/codex_ruff_format_on_edit.sh) and [JSON](scripts/codex_jq_validate_json.sh) checks run locally without downloads or file changes by default. If Ruff is missing, only Python syntax is checked. For authorized edits, set `--format` for formatting or `--fix` for safe fixes on the installed Ruff command.

## Recommendations

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
The [source manifest](adapters/manifest.source.json) registers 20 reading lists and two reference tables. Verify current availability, pricing and permissions before use. Context labels describe relevance only.

| File | Context | Coverage |
|---|---|---|
| [cc-plugins.md](recommendations/cc-plugins.md) | optional | Claude Code plugin options by use case. |
| [cc-marketplaces-and-skill-bundles.md](recommendations/cc-marketplaces-and-skill-bundles.md) | optional | Marketplace and skill bundle references. Check the source before enabling anything. |
| [cli-tools.md](recommendations/cli-tools.md) | as needed | System CLIs (jq, gh, ripgrep, fd, …) + Python user CLIs (uv, ruff, mkdocs, hf, …) |
| [js-ui-and-design.md](recommendations/js-ui-and-design.md) | ui-project | Lucide, Radix full set, **Chakra UI**, lenis, d3, visx, recharts, monaco, tanstack/table, shadcn ecosystem; icon explorers (**yesicon.app**, **svgl.app**) |
| [js-animation-and-3d.md](recommendations/js-animation-and-3d.md) | ui-project + 3d-or-animation | motion, gsap, **`anime.js`**, lottie-react, tailwindcss-animate, **math-curve-loaders**; three, R3F (react-three-fiber), drei, mediapipe; **animated icon catalogues** (itshover, useanimations); **HTML→video** (HyperFrames, Remotion); **React Native motion** |
| [js-build-test-style.md](recommendations/js-build-test-style.md) | ui-project | vite, next, electron, vitest, playwright, storybook, tailwindcss, prettier |
| [js-state-data.md](recommendations/js-state-data.md) | ui-project | pinia, zustand, swr, vueuse, vue-i18n, vue-router, next-themes |
| [web-auditing.md](recommendations/web-auditing.md) | static-site / web-perf | chrome-devtools MCP (default), lighthouse CLI, lhci, pa11y, axe-core |
| [image-video-pdf.md](recommendations/image-video-pdf.md) | image-or-video-work | sharp, svgo, imagemin, ffmpeg (apt), puppeteer |
| [docs-tools.md](recommendations/docs-tools.md) | docs-site | mkdocs + material, ghp-import, latexmk (apt) |
| [ml-research.md](recommendations/ml-research.md) | ml-research | huggingface_hub[cli], datasets, gpustat, kaleido, selenium; **experiment tracking platforms** (MLflow, Weights & Biases, ClearML) |
| [orchestra-ml-skills.md](recommendations/orchestra-ml-skills.md) | ml-research | Machine learning workflows and research tool catalogs. |
| [ai-coding-tools.md](recommendations/ai-coding-tools.md) | optional | Spec-driven scaffolding (**OpenSpec**) + paper review (**paperreview.ai**) |
| [cluster-hpc.md](recommendations/cluster-hpc.md) | optional | Cluster scheduler examples. Verify site policy before use. |
| [reference-projects.md](recommendations/reference-projects.md) | optional | Examples for studying project structure and implementation choices. |
| [github-actions-frugality.md](recommendations/github-actions-frugality.md) | projects with workflows | Workflow cost controls, [starter files](templates/actions-frugal-ci/TEMPLATE_README.md) and an [offline estimate](scripts/actions-budget.mjs). |
| [tui-for-agents.md](recommendations/tui-for-agents.md) | agent-workflow / terminal-first | Terminal stack for driving several coding agents at once (claude-squad + Zellij/tmux + lazygit + delta) with multi-session, sub-agent, diff-review and human-in-the-loop coverage, plus the honest gaps on agent-to-agent interaction |
| [codex-marketplaces.md](recommendations/codex-marketplaces.md) | codex | Third-party marketplaces, skill bundles, and curated collections for Codex |
| [codex-plugins.md](recommendations/codex-plugins.md) | codex | Choose relevant plugins, MCP servers and external tools within the authorized scope. |
| [opencode-browsers.md](recommendations/opencode-browsers.md) | opencode | Browser access for OpenCode CLI sessions: built-in (desktop-only) browser, chrome-devtools MCP `--autoConnect` to the user Chrome, Playwright MCP; verified 2026-09-22 on OpenCode v2.0.12 |
| [reference/apt-packages.md](recommendations/reference/apt-packages.md) | reference | apt-installed packages — knowledge table only, never auto-install |
| [reference/vscode-extensions.md](recommendations/reference/vscode-extensions.md) | reference | VS Code extensions — knowledge table only, CC-friendly defaults flagged |

Use the [recommendation index](recommendations/README.md) as a reference. Nothing here installs software automatically.

## Tooling

Three tooling groups are available for review.

| Folder | Context | What it gives |
|---|---|---|
| [python-uv-ruff/](tooling/python-uv-ruff/README.md) | research-pkg | `uv` + `ruff` install steps + canonical `pyproject.template.toml` (extras, ruff config, mypy, pytest) |
| [node-nvm/](tooling/node-nvm/README.md) | ui-project, electron-or-desktop | nvm install + Node 22 LTS (long term support) + minimal-globals philosophy + scaffold pointers |
| [permissions-allowlist/](tooling/permissions-allowlist/README.md) | as needed | Drop-in `settings.local.snippet.json` of common safe Bash patterns from real projects |

See [`tooling/README.md`](tooling/README.md) for usage.

## Templates

Two project starters and one optional workflow set.

| Template | Project type | Includes |
|---|---|---|
| [research-package-py/](templates/research-package-py/TEMPLATE_README.md) | Python research pkg (uv + ruff + pytest) | `CLAUDE.template.md`, `pyproject.template.toml` (with research extras: torch/data/logging), `.gitignore`, `.claude/settings.template.json` (ruff format hook), `.claude/skills/verify/` |
| [personal-cite-static/](templates/personal-cite-static/TEMPLATE_README.md) | Static personal academic site (HTML/CSS/JS, i18n, bilingual) | `CLAUDE.template.md` (bilingual + visual-verification + iterative-round-file rules), `index.template.html` (i18n-aware), `locales/{en,zh}.template.json`, `.gitignore`, `.claude/settings.template.json` (jq JSON validity hook), `.claude/skills/{preview,verify-visual,i18n-sync}/` |
| [actions-frugal-ci/](templates/actions-frugal-ci/TEMPLATE_README.md) | Any repo with GitHub Actions (add-on, not a starter) | Workflow cost controls, [starter files](templates/actions-frugal-ci/TEMPLATE_README.md) and an [offline estimate](scripts/actions-budget.mjs). |

Preview the [templates](templates/README.md) in a scratch project. Replace only verified project values.

## Setup
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->


| Skill | Purpose |
|---|---|
| [`init-agent-config`](setup/init-agent-config/SKILL.md) | Propose Claude project files from the inspected project and requested scope. Preserve existing settings and ask about material choices. Confirm discovery separately. |

See [`setup/README.md`](setup/README.md) for usage.

## Repo tooling

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
Use these commands from a trusted checkout. Review the effect of each write option separately.
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

| Script | What it does |
|---|---|
| `npm run --silent audit:local` | Inspect local skill sources, metadata and collisions without changing configuration. |
| `npm run check:docs` | Check local documentation links, anchors and selected entry points. |
| [`bin/install.js`](bin/install.js) | Preview the Claude setup skill with `--dry-run`. A real run can clone a repository and create a user link. |
| [`bin/deploy-hooks.mjs`](bin/deploy-hooks.mjs) | Preview Claude hook changes. New registrations require a named hook and explicit opt-in. |
| [`build.mjs`](build.mjs) | Generates the per-agent manifests from [`adapters/manifest.source.json`](adapters/manifest.source.json). `--check` exits non-zero when a generated manifest has drifted from the source |
| [`bin/deploy-skills.mjs`](bin/deploy-skills.mjs) | Preview Claude Code and OpenCode links. `--apply` writes them. |
| [`bin/rule-activation.mjs`](bin/rule-activation.mjs) | Check selected instructions. Preview Claude Code or Codex managed blocks with `--apply --dry-run`. OpenCode uses explicit paths. |
| [`bin/harness-feedback.mjs`](bin/harness-feedback.mjs) | Record a short, sanitized proposal on request. Skipping a feature creates no automatic entry. |
| [`bin/capability-receipt.mjs`](bin/capability-receipt.mjs) | Inspect authorized local evidence only. A detection signature alone cannot prove quality. Keep transcripts private. |
| [`scripts/actions-budget.mjs`](scripts/actions-budget.mjs) | Offline budget check for a repo's GitHub Actions workflows — what fires on a pull request, a merge, and a schedule, the billable minutes floor, and findings such as a missing paths filter or a non-Linux runner |
| [`hooks/review-gate/scripts/statsbar.sh`](hooks/review-gate/scripts/statsbar.sh) | Shared renderer that turns a counted breakdown into an aligned bar chart, so review-gate and task-ledger report the same shape in a terminal and in Markdown |

## Codex adapter
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

See [Codex setup and rollback](USAGE.md#codex-local-activation). The host may reuse an older cached plugin.

| Item | Purpose |
|---|---|
| [`.codex-plugin/plugin.json`](.codex-plugin/plugin.json) | Generated list of 25 individual directories. |
| [`hooks.json`](hooks.json) | Render absolute commands for Codex `PreToolUse`, `PostToolUse` and `Stop`. [The adapter](scripts/codex_review_gate.sh) calls [`codex_turn.py`](hooks/review-gate/scripts/codex_turn.py). |
| [`codex/`](codex) | Canonical user guidance, four custom Agent profiles, and review-only model/MCP config example |
| [`skills/init-codex-config`](skills/init-codex-config/SKILL.md) | Apply agent-harness to Codex projects through `AGENTS.md`, `.codex/hooks.json`, and `.agents/skills` |
| [`skills/agent-config-adapter`](skills/agent-config-adapter/SKILL.md) | General workflow for adapting an agent configuration to another agent/model route |
| [`scripts/install-codex-local.js`](scripts/install-codex-local.js) | `--dry-run` previews. A full run writes 24 links, marketplace registration, instructions, hooks and four profiles. Activating the plugin is separate. Its 25 entries share 23 names with the links. |
| [`scripts/verify-codex-adapter.js`](scripts/verify-codex-adapter.js) | Structural checks paired with isolated installer, model-route, ruff, and review-gate tests |
| [`scripts/codex-update-safe.js`](scripts/codex-update-safe.js) | A separate client updater. Inspect its effect and obtain authorization before changing a client or cache. |
| [`docs/CODEX_ADAPTATION_PLAN.md`](docs/CODEX_ADAPTATION_PLAN.md) | Historical plan and installation notes. For current evidence see the [host audit](docs/HOST_AUDIT.md). |
