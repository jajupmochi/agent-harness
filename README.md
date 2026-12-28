> **Language:** English | [中文](README.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# agent-harness

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![GitHub](https://img.shields.io/badge/GitHub-jajupmochi%2Fagent--harness-181717?logo=github)](https://github.com/jajupmochi/agent-harness) [![Privacy Scan](https://github.com/jajupmochi/agent-harness/actions/workflows/privacy-scan.yml/badge.svg)](https://github.com/jajupmochi/agent-harness/actions/workflows/privacy-scan.yml) [![Install Matrix](https://github.com/jajupmochi/agent-harness/actions/workflows/install-verify.yml/badge.svg)](https://github.com/jajupmochi/agent-harness/actions/workflows/install-verify.yml)

Use a skill for a specific task, keep project instructions close to the code, or add local checks after edits. Pick one host and preview the changes first.

| I want to… | Start here |
|---|---|
| Try a skill without changing settings | [Read a skill](skills/README.md) and follow its instructions on a synthetic example. |
| Set up one host | [Codex](USAGE.md#codex-local-activation) · [Claude Code](USAGE.md#claude-code) · [OpenCode](USAGE.md#opencode) |
| Check an existing installation | [Audit the local setup](USAGE.md#check-an-installation) or use the [read-only prompt](docs/ONBOARD_PROMPT.md). |
| See what was actually verified | [Host audit](docs/HOST_AUDIT.md) · [Evaluation method](docs/SEMANTIC_EVAL.md) |
| Calibrate help to the task | [Guidance and calibration](docs/CAPABILITY_GUIDE.md) |
| Test over-triggering and explicit requests | [Semantic checks](docs/SEMANTIC_EVAL.md) and `npm run test:feedback` |
| Change this repository | [Contribution guide](docs/CONTRIBUTING.md) · [Release checks](PUBLISHING.md) |

**Jump to** [Architecture](#multi-agent-architecture) · [Skills](#reusable-skills) · [History](#build-history) · [All sections](#master-toc)

## Master TOC
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

- [What this is](#what-this-is)
- [Quick start](#quick-start)
- [Claude Code plugin](#claude-code-plugin)
- [What to expect](#what-to-expect)
- [Repository structure](#repository-structure)
- [Workflow rules](#workflow-rules)
- [Reusable skills](#reusable-skills)
- [Hooks](#hooks)
- [Recommendations](#recommendations)
- [Tooling](#tooling)
- [Project templates](#project-templates)
- [Setup skills](#setup-skills)
- [Multi-agent architecture](#multi-agent-architecture)
- [Commit discipline](#commit-discipline)
- [For maintainers](#for-maintainers)
- [Build history](#build-history)
- [Contributing](#contributing)
- [License](#license)
- [More detail](#more-detail)

## What this is
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Agent Harness collects workflows from research packages, websites and other projects developed since early 2026. A researcher can check whether a comparison supports a claim. A site maintainer can preview a page in two languages, check translation files and compare screenshots. Both can use the same library with different project settings.

1. **One source.** The [source manifest](adapters/manifest.source.json) registers modules and feeds the host adapters. Update the source and regenerate the manifests together.
2. **Per project.** Pick only the pieces that match the project, such as `research-pkg`, `ui-project` or `static-site`. Inspect existing files before proposing a scaffold.
3. **Readable without an agent.** Each table below links to a source you can inspect, including examples, scope and exceptions.
4. **Model choice stays with the host.** Use the selected provider and permissions. With a text-only model, collect measured layout evidence and leave uninspected visuals for review.

| Host | Entry point | What it supplies | Setup |
|---|---|---|---|
| Claude Code | [plugin.json](.claude-plugin/plugin.json) | Skill tree, commands and 8 separately deployable recipes | `init-agent-config` |
| Codex | [plugin.json](.codex-plugin/plugin.json) | 24 user links or 25 plugin entries, 4 roles and a [hook template](hooks.json) | `init-codex-config` |
| OpenCode | [opencode.json](opencode.json) | Shared instructions, on-demand skills and version-specific event handlers | `deploy-skills.mjs` |
| Other hosts | [Portability](docs/SKILL_PORTABILITY.md) | Map capabilities and test discovery and invocation separately | `agent-config-adapter` |

[Project philosophy](docs/PHILOSOPHY.md) · [Profiles](docs/CONSUMPTION.md) · [Evidence and limits](docs/HOST_AUDIT.md)

## Quick start
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Start with Git and `Node.js` 18 or later. To try a fresh copy, choose an empty destination. Skip the clone when you already have a checkout.

```sh
git clone https://github.com/jajupmochi/agent-harness.git
cd agent-harness
```

From a trusted checkout with `Node.js`, run the line for your host. Each command previews only that host.

```sh
node scripts/install-codex-local.js --links-only --dry-run
node bin/deploy-skills.mjs --agent claude
node bin/deploy-skills.mjs --agent opencode
```

Inspect the proposed targets and conflicts before writing. **Codex writes if you omit `--dry-run`.** The other two commands write only with `--apply`. Skills, managed instructions and hooks can be configured separately. See the [setup and rollback guide](USAGE.md).

## Claude Code plugin
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

If you chose the plugin channel and have not registered the marketplace, use this [one-step installation](https://code.claude.com/docs/en/plugins/install) in a compatible Claude Code session. It changes settings. Skip it when local links already deliver the same skills.

```text
/plugin install agent-harness --marketplace jajupmochi/agent-harness
```

### More installation paths
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

**Claude Code.** For project setup alone, preview `node bin/install.js --dry-run`. The standalone command `npx github:jajupmochi/agent-harness` can download code and link `init-agent-config` under the Claude profile. Review the source and target first. To use a local marketplace or compare all three approaches, see the [installation guide](docs/PLUGIN_INSTALL.md). Open the project in Claude Code and ask `/init-agent-config` for a proposed file list before applying it.

**Codex.** Run the adapter tests in a disposable checkout with Git, Bash, Python 3 and PyYAML. These commands test, preview the plugin channel, preview the full setup and inspect available plugins, in order.

```sh
npm run verify:codex
node scripts/install-codex-local.js --plugin-only --dry-run
npm run activate:codex -- --dry-run
codex plugin list --available --json
```

A full `npm run activate:codex` **writes** both skill channels, managed instructions, hook configuration and role profiles where permitted. Check skipped targets, existing handlers and duplicates. Verify the chosen source and enabled state, then check `/skills` and `/hooks` in a fresh task. Trust only reviewed commands.

**OpenCode.** Confirm the skill directory and the running version. Inspect `node bin/deploy-skills.mjs --agent opencode` first. Add `--apply` only for the links you intend to create. Keep event handling separate. Use the [host guide](docs/MULTI_AGENT_GUIDE.md) to check compatibility.

## What to expect
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The 24 Codex user links and 25 plugin entries share 23 names. On a fresh installation, [choose one channel](USAGE.md#codex-local-activation). Check the actual skill path when both appear.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Default review does not start a new conversation turn. A local warning can identify a problem, but a clean check cannot certify that someone reviewed the code. [Check event coverage](docs/USER_GUIDE.md#review-gate).

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
The default profile allows authorized, reversible work. Select [strict checkpoints](docs/CONSUMPTION.md) when you need phase and edit approvals. [Model and reviewer settings](docs/MODEL_ROUTING.md) follow host permissions. A role name cannot make a writable session read-only.

With Python 3.11 or later and PyYAML, `npm run --silent audit:local` performs a read-only check of user skill directories and summarizes enabled settings for Codex and Claude Code. It reports local metadata and link issues. It cannot show which source a session loaded or invoked.

## Repository structure
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Start with the manifest for registration, the skill or hook for behavior, and the tests for executable examples.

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

The [command directory](commands/) contains user entry points. [Adapter sources](adapters/) separate host differences. [Maintenance helpers](.agents/skills/) apply to this repository. [Architecture notes](docs/CODEX_ADAPTATION_PLAN.md) record earlier decisions.

<a id="workflow-rules-15"></a>

## Workflow rules
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The [rules index](rules/README.md) defines the scopes. Each `RULE.md` explains when to use a rule. A sibling `snippet.md` supplies the short instruction. ★ marks the 10 shared defaults among 32 registered rules. Scope labels describe use cases. They grant no permissions.

| Rule | Scope | When it matters |
|---|---|---|
| [`native-capability-first`](rules/native-capability-first/RULE.md) | ★ universal | Use a host feature that meets the task. Keep the chosen model and permissions. |
| [`pre-edit-confirmation`](rules/pre-edit-confirmation/RULE.md) | ★ universal | Proceed with authorized reversible edits. Check ambiguous scope, irreversible steps and strict checkpoints. |
| [`phased-planning`](rules/phased-planning/RULE.md) | ★ universal | Order dependent work and stop at agreed checkpoints. |
| [`autorun-mode`](rules/autorun-mode/RULE.md) | ★ personal | Continue through verification within the approved scope. Publishing needs authorization. |
| [`always-on-verification`](rules/always-on-verification/RULE.md) | ★ research-pkg | Check the actual result and look for competing research explanations. |
| [`no-ssh-username-probing`](rules/no-ssh-username-probing/RULE.md) | ★ universal | Verify SSH account, host, port and key. Try once, diagnose failure and avoid identity cycling. |
| [`browser-session-hygiene`](rules/browser-session-hygiene/RULE.md) | ★ personal | Read signed-in pages in attached Chrome. Isolate scripted tests and close only your own tabs. |
| [`output-brevity`](rules/output-brevity/RULE.md) | ★ personal | Lead with the answer in chat. Preserve detail in existing documents. |
| [`writing-style`](rules/writing-style/RULE.md) | ★ personal | Keep the author’s wording, technical distinctions, numbers and qualifications in scope. |
| [`latex-edit-policy`](rules/latex-edit-policy/RULE.md) | ★ research-pkg | Fix syntax directly. Keep prior content as adjacent dated comments for substantive LaTeX edits. |
| [`chinese-output`](rules/chinese-output/RULE.md) | personal | Use Chinese by default for replies and follow requested deliverable languages. |
| [`human-readable-output`](rules/human-readable-output/RULE.md) | personal | Explain the outcome and give the reader a usable next step. |
| [`clickable-links`](rules/clickable-links/RULE.md) | personal | Provide links readers can open. Keep machine-specific paths out of public guides. |
| [`bilingual-docs`](rules/bilingual-docs/RULE.md) | optional | Pair English and Chinese guides and preserve cross-links. |
| [`business-doc-standards`](rules/business-doc-standards/RULE.md) | personal | For funding reports, explain terms, archive authoritative sources and show reproducible calculations in the audience’s currency. |
| [`end-of-turn-marker`](rules/end-of-turn-marker/RULE.md) | personal | Use a requested status marker only when the output format allows it. |
| [`plugin-preflight`](rules/plugin-preflight/RULE.md) | universal | Check the needed plugin’s source, availability, compatibility and permissions. |
| [`tool-proactivity`](rules/tool-proactivity/RULE.md) | personal | Use an authorized tool when it improves the answer. |
| [`no-reread-files`](rules/no-reread-files/RULE.md) | personal | Reuse reliable context and refresh affected facts after a change. |
| [`ui-iteration-loop`](rules/ui-iteration-loop/RULE.md) | ui-project | Compare the real rendering with the reference before the next edit. |
| [`multi-round-redesign`](rules/multi-round-redesign/RULE.md) | ui-project | Choose iterations from the requested scope and measured gaps. |
| [`design-artifacts`](rules/design-artifacts/RULE.md) | personal | Supply testable endpoints, previews or captures for the design under review. |
| [`design-modes`](rules/design-modes/RULE.md) | personal | Match design and verification depth to risk and intent. |
| [`test-first`](rules/test-first/RULE.md) | personal | Specify observable behavior and a case that would disprove it. |
| [`regression-test-on-bugfix`](rules/regression-test-on-bugfix/RULE.md) | universal | Reproduce a failure and demonstrate the same test passing after the fix. |
| [`root-cause-before-fix`](rules/root-cause-before-fix/RULE.md) | personal | Trace the symptom to its cause and inspect history for regressions. |
| [`fallback-discipline`](rules/fallback-discipline/RULE.md) | personal | Report when a fallback masks a failed primary operation. |
| [`incremental-delivery`](rules/incremental-delivery/RULE.md) | universal | Verify independent deliverables as each becomes usable. |
| [`parity-restoration`](rules/parity-restoration/RULE.md) | universal | Compare matching components and preserve the reference environment. |
| [`commit-discipline`](rules/commit-discipline/RULE.md) | universal | Use a meaningful conventional message for an approved commit. |
| [`deploy-process`](rules/deploy-process/RULE.md) | optional | Plan backups and rollback for approved deployments. |
| [`ai-provenance`](rules/ai-provenance/RULE.md) | universal | Record tool, model, effort and date on generated work and commit trailers. |

## Reusable skills
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The 24 entries below come from the shared inventory. Eleven live in [the general catalog](skills/general/SKILL.md). The Codex links in the first column open the host-specific wrappers. **Explicit** means Codex requires a direct request. For the other entries, availability depends on discovery, scope and host settings.

| Source and wrapper | Use case | What you get |
|---|---|---|
| [`init-agent-config`](setup/init-agent-config/SKILL.md) | Claude setup | Inspect a new or existing project and propose instructions, skill links and optional hooks. |
| [`init-codex-config`](skills/init-codex-config/SKILL.md) | Codex setup | Plan `AGENTS.md`, `.codex/hooks.json` and `.agents/skills` alongside current settings. |
| [`agent-config-adapter`](skills/agent-config-adapter/SKILL.md) | Migration | Map instructions, permissions, tools and model choices. Flag unsupported features before moving them. |
| [`code-verifier`](skills/general/code-verifier/SKILL.md) · [Codex](skills/code-verifier/SKILL.md) | Results | Detect skipped tests, stale outputs and successful commands that collected zero cases. |
| [`research-critic`](skills/general/research-critic/SKILL.md) · [Codex](skills/research-critic/SKILL.md) | Research | Test falsifiability, design, comparisons, leakage, claims and alternatives. Skip pure copy edits. |
| [`doc-writing`](skills/doc-writing/SKILL.md) | Writing | Edit manuscripts, rebuttals, proposals, business reports and manuals. Retain scope, figures and history. |
| [`verify-template`](skills/general/verify-template/SKILL.md) · [Codex](skills/verify-template/SKILL.md) | Local checks | Turn actual project commands such as Ruff, mypy and pytest into a repeatable check. |
| [`preview-template`](skills/general/preview-template/SKILL.md) · [Codex](skills/preview-template/SKILL.md) | Local preview | Choose an existing web, Vite, `Next.js`, MkDocs or Storybook preview and verify the page. |
| [`verify-visual`](skills/general/verify-visual/SKILL.md) · [Codex](skills/verify-visual/SKILL.md) | **Explicit** | Match the viewport, reproduce a visible regression and compare measured and rendered results. |
| [`figma-design-fetch`](skills/figma-design-fetch/SKILL.md) | Figma handoff | Query one property, extract assets or implement. For a full handoff, check the frame and connection, extract values, map tokens, implement, compare the render and report discrepancies. |
| [`figma-authoring-constraints`](skills/figma-authoring-constraints/SKILL.md) | Figma source | Check variables, auto layout, variants, naming, Dev Mode and component mappings before handoff. |
| [`task-orchestrator`](skills/task-orchestrator/SKILL.md) | Complex work | Track dependencies, decisions and evidence across steps or sessions. Resume from a verified checkpoint. |
| [`task-relationship-analysis`](skills/task-relationship-analysis/SKILL.md) | Linked tasks | Find shared prerequisites, conflicts and safe parallel work. |
| [`long-running-tasks`](skills/general/long-running-tasks/SKILL.md) · [Codex](skills/long-running-tasks/SKILL.md) | Long jobs | Keep a process handle, choose bounded polling or background monitoring and check completion. |
| [`autopilot`](skills/general/autopilot/SKILL.md) · [Codex](skills/autopilot/SKILL.md) | **Explicit** | Inspect or configure a requested schedule. A one-off run leaves no recurring timer. |
| [`memory-flywheel`](skills/memory-flywheel/SKILL.md) | Continuity | Recall a decision or save an approved short handoff without copying private drafts. |
| [`prompt-library`](skills/prompt-library/SKILL.md) | Reuse | Reuse sanitized patterns and keep private history imports opt-in. |
| [`privacy-redact`](skills/general/privacy-redact/SKILL.md) · [Codex](skills/privacy-redact/SKILL.md) | Privacy | Locate personal paths, usernames, tokens and internal labels before sharing. Review replacements. |
| [`autoresearch-toolfinder`](skills/general/autoresearch-toolfinder/SKILL.md) · [Codex](skills/autoresearch-toolfinder/SKILL.md) | Research tools | Look up a suitable research tool in a local catalog. Assess installation separately. |
| [`agent-update-watcher`](skills/agent-update-watcher/SKILL.md) | Versions | Compare supplied snapshots with known versions and identify items needing verification. |
| [`tui-installer`](skills/tui-installer/SKILL.md) | Terminal | Inspect installed terminal applications and dependencies before selecting a setup. |
| [`system-cleanup`](skills/general/system-cleanup/SKILL.md) · [Codex](skills/system-cleanup/SKILL.md) | Disk space | Measure caches and unused data. Separate the estimate from any authorized cleanup. |
| [`linux-freeze-triage`](skills/general/linux-freeze-triage/SKILL.md) | Linux | Use logs and resource measurements to distinguish display stalls, resource exhaustion and system freezes. |
| [`end-of-turn-marker`](skills/end-of-turn-marker/SKILL.md) | **Explicit** | Supply a requested status marker when the exact output format permits it. |

**Why 25 plugin entries?** Of these 24, the user-link channel alone includes `init-agent-config`. The Codex plugin uses the other 23 plus [agent-harness-general](skills/agent-harness-general/SKILL.md) for browsing the source catalog and [claude-desktop-sessions](skills/claude-desktop-sessions/SKILL.md) for diagnosing missing Desktop sessions. Moving a session index requires an explicit request. The [projection code](adapters/lib/codex-skills.cjs) defines how names reach the host.

## Hooks
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The eight [Claude Code recipes](hooks/README.md) run only after registration. Check the event, matcher and side effects before enabling a command.

| Recipe | Event and target | Effect |
|---|---|---|
| [`ruff-format-on-edit`](hooks/ruff-format-on-edit/README.md) | PostToolUse · Write, Edit | Run `ruff format` then `ruff check --fix` on edited Python. Both can change the file. |
| [`jq-validate-json`](hooks/jq-validate-json/README.md) | PostToolUse · Write, Edit | Check selected JSON under `locales` or `data` and flag invalid content as a blocking error. |
| [`review-gate`](hooks/review-gate/README.md) | UserPromptSubmit, PreToolUse, PostToolUse, Stop | Reset turn state, check publishing controls, record edits and run local checks at Stop. |
| [`typecheck-on-edit`](hooks/typecheck-on-edit/README.md) | PostToolUse · Write, Edit | Format TypeScript with Prettier, then run `tsc --noEmit`. Type errors return exit code 2. |
| [`block-env-read`](hooks/block-env-read/README.md) | PreToolUse · Read | With jq, deny matching `.env`, `.env.*` and `*.env` reads. Allow example, sample, template and dist variants. Other tools need separate controls. |
| [`ssh-guard`](hooks/ssh-guard/README.md) | PreToolUse · Bash | Block rapid changes of username for a host. Confirm host and credentials before connecting. |
| [`task-ledger`](hooks/task-ledger/README.md) | UserPromptSubmit, Stop | Check the owning session’s active work. Accept explicit summaries for handoff. |
| [`memory-supervisor`](hooks/memory-supervisor/README.md) | Stop | When enabled, count successful edits and skip turns without edits. Requires the matching skill. |

Preview one recipe with `node bin/deploy-hooks.mjs --hook block-env-read --enable-new`. Add `--apply` only after comparing registrations. Keep the optional [needs-user-stop](hooks/needs-user-stop/README.md) override off when required checks must run. It can preempt other Stop handlers.

**Codex uses three scripts in five positions** in [hooks.json](hooks.json). The [review script](scripts/codex_review_gate.sh) runs before Bash, after matching tools and at Stop. [Ruff](scripts/codex_ruff_format_on_edit.sh) checks Python with a syntax fallback. Formatting and fixing need explicit switches. [jq](scripts/codex_jq_validate_json.sh) warns about invalid data or locale JSON. Both checks run after matching edits. Inspect the rendered paths and trust in the effective Codex profile.

<a id="recommendations-18-lists"></a>

## Recommendations
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use these 22 [reading lists](recommendations/README.md) to compare tools. Examples describe the catalog. Check source, license, current compatibility, data handling and cost before installing anything.

| List | Context | Examples and decisions |
|---|---|---|
| [`cc-plugins`](recommendations/cc-plugins.md) | Claude Code | Compare workflow plugins, integrations and specialist tools. |
| [`cc-marketplaces-and-skill-bundles`](recommendations/cc-marketplaces-and-skill-bundles.md) | Claude Code | Trace third-party marketplaces and skill bundles to their sources. |
| [`codex-marketplaces`](recommendations/codex-marketplaces.md) | Codex | Find skill collections and check overlapping sources. |
| [`codex-plugins`](recommendations/codex-plugins.md) | Codex | Choose between plugins, external tools and Model Context Protocol (MCP) servers. |
| [`opencode-browsers`](recommendations/opencode-browsers.md) | OpenCode | Compare desktop browsing, Chrome DevTools MCP and isolated Playwright MCP. |
| [`cli-tools`](recommendations/cli-tools.md) | Command line | Find jq, gh, ripgrep, fd, uv and Ruff. |
| [`tui-for-agents`](recommendations/tui-for-agents.md) | Terminal | Combine Zellij or tmux with lazygit and delta for session and diff review. |
| [`js-ui-and-design`](recommendations/js-ui-and-design.md) | UI | Compare Lucide, Radix, Chakra UI, D3, visx, Monaco and shadcn. |
| [`js-animation-and-3d`](recommendations/js-animation-and-3d.md) | Motion | Choose among Motion, GSAP (animation library), `anime.js`, Lottie, `Three.js`, React Three Fiber and MediaPipe. |
| [`js-build-test-style`](recommendations/js-build-test-style.md) | Frontend | Select Vite, `Next.js`, Electron, Vitest, Playwright, Storybook or Tailwind CSS. |
| [`js-state-data`](recommendations/js-state-data.md) | Web apps | Compare Pinia, Zustand, SWR (data fetching library), VueUse, Vue I18n and Vue Router. |
| [`web-auditing`](recommendations/web-auditing.md) | Web quality | Inspect page behavior and accessibility with Chrome DevTools, Lighthouse, pa11y and axe-core. |
| [`image-video-pdf`](recommendations/image-video-pdf.md) | Media | Choose sharp, SVGO (vector graphics optimizer), FFmpeg or Puppeteer for conversion and rendering. |
| [`docs-tools`](recommendations/docs-tools.md) | Docs | Compare MkDocs, Material, ghp-import and latexmk. |
| [`ml-research`](recommendations/ml-research.md) | Experiments | Review Hugging Face Hub, datasets, gpustat, MLflow, Weights & Biases and ClearML. |
| [`orchestra-ml-skills`](recommendations/orchestra-ml-skills.md) | Machine learning | Find task-specific workflows in a research skill catalog. |
| [`ai-coding-tools`](recommendations/ai-coding-tools.md) | Development | Plan changes with OpenSpec and review research claims against local execution evidence. |
| [`cluster-hpc`](recommendations/cluster-hpc.md) | Clusters | Adapt SLURM (cluster workload manager) scheduling and transfer examples to site policy. |
| [`github-actions-frugality`](recommendations/github-actions-frugality.md) | Continuous integration | Review job triggers and [estimate usage offline](scripts/actions-budget.mjs). |
| [`reference-projects`](recommendations/reference-projects.md) | Examples | Study standalone demos and template structure. |
| [`apt-packages`](recommendations/reference/apt-packages.md) | Lookup | Look up system packages without starting an install. |
| [`vscode-extensions`](recommendations/reference/vscode-extensions.md) | Lookup | Compare editor extensions without changing settings. |

## Tooling
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| Source | Context | Starting point |
|---|---|---|
| [`python-uv-ruff`](tooling/python-uv-ruff/README.md) | Python | Use the pyproject template for uv, Ruff, mypy and pytest. Select extras deliberately. |
| [`node-nvm`](tooling/node-nvm/README.md) | Web and desktop | Compare the project’s `Node.js` requirement with the nvm environment before switching versions. |
| [`permissions-allowlist`](tooling/permissions-allowlist/README.md) | Local access | Review each shell pattern against the project before merging a local settings snippet. |

## Project templates
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| Template | Use case | Files and checks |
|---|---|---|
| [`research-package-py`](templates/research-package-py/TEMPLATE_README.md) | Python research | Review the Claude instructions, pyproject, Ruff hook and local verification skill. Add package code and real pytest cases. |
| [`personal-cite-static`](templates/personal-cite-static/TEMPLATE_README.md) | Academic site | Inspect the HTML, English and Chinese locale files, jq hook, preview and visual checks. Verify page styling and matching translation keys. |
| [`actions-frugal-ci`](templates/actions-frugal-ci/TEMPLATE_README.md) | Existing repository | Compare the Git hook and Lefthook examples before adopting local checks to reduce unnecessary Actions runs. |

Try substitutions in a disposable directory first. For Codex, ask for a proposed translation of Claude-specific files. Inspect the resulting differences and run the project checks. [Worked examples](USAGE.md) · [Template catalog](templates/README.md)

## Setup skills
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| Skill | Where to start | Review before applying |
|---|---|---|
| [init-agent-config](setup/init-agent-config/SKILL.md) | Claude Code · `/init-agent-config` | Project type, existing `CLAUDE.md`, selected skills, hooks and file diff |
| [init-codex-config](skills/init-codex-config/SKILL.md) | Codex · `/skills` | Instruction scope, new project links and the proposed hook file |
| [agent-config-adapter](skills/agent-config-adapter/SKILL.md) | Source and destination hosts | Each capability, unsupported command, permission and model route |

For an existing project, try “Show the proposed file changes for a Python research package. Keep my current hooks and make no writes.” A useful preview identifies conflicts and explains how to verify or undo each change.

## Multi-agent architecture
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Read from the shared library down to each host. A manifest makes a capability discoverable. Its invocation still depends on local configuration and the task.

```mermaid
flowchart TD
    SHARED["Shared library<br/>32 rules · 24 skills · 8 hook recipes<br/>22 lists · 3 toolchains · 3 templates"]
    SHARED --> CC[".claude-plugin/plugin.json<br/>skills and commands"]
    SHARED --> CX[".codex-plugin/plugin.json<br/>25 plugin skills or 24 local links"]
    SHARED --> OC["opencode.json<br/>instructions and separate skill links"]
    CC --> CLAUDE["Claude Code<br/>optional hook recipes"]
    CX --> CODEX["Codex<br/>4 roles · 3 hook scripts"]
    OC --> OPENCODE["OpenCode<br/>version-specific events"]
    style SHARED fill:#164377,color:#fff
    style CC fill:#105D4A,color:#fff
    style CX fill:#8B4809,color:#fff
    style OC fill:#563D85,color:#fff
```

The [Codex roles](codex/agents/) cover exploration, review, implementation and mechanical work. Check [model and permission inheritance](docs/MODEL_ROUTING.md) before delegation. For OpenCode compare the [project idle handler](.opencode/plugin/review-gate.js) and [V2 server handler](adapters/opencode-v2/review-gate.mjs). Choose one compatible event path to avoid duplicate notices.

### How to verify a change
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

```mermaid
flowchart LR
    PREVIEW["Preview targets"] --> CHECK{"Conflict?"}
    CHECK -->|Yes| KEEP["Keep local edits<br/>compare sources"]
    CHECK -->|No| APPLY["Apply chosen scope<br/>with authorization"]
    KEEP --> PREVIEW
    APPLY --> PROBE["Fresh session<br/>check source and test"]
    PROBE -->|Pass| DONE["Record evidence"]
    PROBE -->|Fail| UNDO["Undo only this change"]
```

**Visual checks with a text-only model.** [verify-visual](skills/verify-visual/SKILL.md) separates capture from inspection. The optional [capture script](scripts/codex_visual_verify.sh) tries Playwright or headless Chrome, with 1280×720 and 375×812 as defaults. It can use `npx`, so check local tools and network permissions first. The legacy Chrome fallback disables the browser sandbox and may call a different executable from the one detected. Prefer an isolated renderer on a trusted test page. Confirm each screenshot exists and keep it private. For example, with a text-only DeepSeek configuration, measure element overlap or use a pixel comparison at the same viewport and state. Report uninspected details separately.

## Commit discipline
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

For authorized commits, inspect the staged diff separately and use `type(scope): description`. The scope is optional. The [message hook](scripts/codex_commit_msg.sh) accepts `feat fix docs style refactor perf test chore ci build revert` and recognizes merge and revert messages. Explain the reason, checks and remaining limits. Add [provenance](rules/ai-provenance/RULE.md) trailers.

Optional local setup for a trusted checkout with the default Git hook directory and Python 3. The example creates only missing hooks. If `core.hooksPath` is set or a hook already exists, inspect the active hook and integrate manually. Review both scripts first.

```sh
if ! git config --get core.hooksPath; then
  hooks=$(git rev-parse --git-path hooks) &&
  test -d "$hooks" &&
  cp -n scripts/codex_commit_msg.sh "$hooks/commit-msg" &&
  cp -n scripts/check_readme.py "$hooks/pre-commit"
fi
```

The [README guard](scripts/check_readme.py) checks staged content on relevant commits. It compares the index to the previous commit. It only protects a clone that has installed the hook. Local hooks can be bypassed. Also run `npm run check:docs` and review the actual deletions.

## For maintainers
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

These four repository helpers require an explicit request. The links open the Claude Code and Codex instructions side by side.

| Claude Code | Codex | Outcome |
|---|---|---|
| [`/new-rule`](.claude/skills/new-rule/SKILL.md) | [`new-rule`](.agents/skills/new-rule/SKILL.md) | Prepare metadata, rationale, examples and snippet. Check scope and inventory. |
| [`/new-skill`](.claude/skills/new-skill/SKILL.md) | [`new-skill`](.agents/skills/new-skill/SKILL.md) | Check overlap, add source and any host wrapper, then test discovery. |
| [`/new-hook`](.claude/skills/new-hook/SKILL.md) | [`new-hook`](.agents/skills/new-hook/SKILL.md) | Check for duplicates, test sample input, validate the wrapper and verify an event in isolation. |
| [`/publish`](.claude/skills/publish/SKILL.md) | [`publish`](.agents/skills/publish/SKILL.md) | Prepare a version and release evidence. Tag, push and release only as authorized. |

When changing a module, update the source manifest, generated files, both inventories and both README tables together. Before shortening any guide, account for each example, image and historical entry in the diff. A shorter opening can sit above a complete reference.

```sh
npm run check:manifests
npm run test:projection
npm run check:docs
npm run test:docs
```

Use a disposable checkout and isolated homes. See [contribution checks](docs/CONTRIBUTING.md), [behavior evaluation](docs/SEMANTIC_EVAL.md) and [release checks](PUBLISHING.md) for additional cases.

## Build history
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The original phase records below describe what shipped at the time. Current counts and invocation rules appear above.

| Phase | Date | Focus |
|---|---|---|
| P1–P2 | 2026-04-29 | Foundation + 9 rules |
| P3 | 2026-04-29 | 2 hooks (ruff, jq) |
| P4 | 2026-04-29 | 5 skills (verify, preview, long-running, verify-visual, privacy-redact) |
| P5 | 2026-04-29 | 12 recommendation lists |
| P6 | 2026-04-29 | 3 tooling categories |
| P7 | 2026-04-29 | 2 project templates |
| P8 | 2026-04-29 | setup skill |
| P9 | 2026-04-29 | LICENSE + meta-skills + publish |
| P10 | 2026-05 | Plugin packaging, additional rules (writing-style, end-of-turn-marker, etc.) |
| P11 | 2026-07-08 | Codex adapter: .codex-plugin, 12 wrapper skills, [hooks.json](hooks.json), install/verify/update scripts |
| P12 | 2026-07-08 | Multi-agent rename (agent-harness), review-gate Stop hook, visual-verify for non-vision models, code-verifier auto-load, commit discipline enforcement |
| P13 | 2026-07-14 | Codex runtime reconciliation: reproducible 20-skill install, user hooks, custom Agents, model tiers, Admin-installed and MCP auth semantics |

### Changes after P13
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| Date | Commit | Change and impact |
|---|---|---|
| 2026-07-17 | [29b9aca](https://github.com/jajupmochi/agent-harness/commit/29b9aca76d81a3f10efda43a2098f58d13a31bab) | Added rules for finding causes and reporting fallbacks. |
| 2026-07-18 | [044b162](https://github.com/jajupmochi/agent-harness/commit/044b16275f28969ec3b9d4a7272b34b2eb38d40d) | Added native capability selection and task evidence tracking. |
| 2026-07-19 | [18a6c43](https://github.com/jajupmochi/agent-harness/commit/18a6c43298b52348f5b7376a5cd8cfa69a1ec2f2) | Separated hook deployment from the editing workflow. |
| 2026-07-21 | [157d540](https://github.com/jajupmochi/agent-harness/commit/157d5404de2993cb44abead4e0d49eebdbfe4b64) | Documented backup preparation for deployments. |
| 2026-07-24 | [8d2fd58](https://github.com/jajupmochi/agent-harness/commit/8d2fd58befcbe7efa561d395694c5a9adb922566) | Added diagnosis of CLI sessions missing from Claude Desktop. |
| 2026-07-24 | [618a60a](https://github.com/jajupmochi/agent-harness/commit/618a60a3b4e0bc892cd9f7fcf7d70fcbb978fca0) | Corrected handling of file paths containing spaces. |
| 2026-09-22 | [0e91ebf](https://github.com/jajupmochi/agent-harness/commit/0e91ebf38f4f47eb8b1f0223ae44129df8b19f7d) | Documented browser session ownership and OpenCode browser choices. |
| 2026-09-22 | [728b910](https://github.com/jajupmochi/agent-harness/commit/728b91069708dbdfc3ba4398a5c1de46ad2682c5) | Consolidated evidence and financial requirements for business documents. |
| 2026-11-22 | [ad4cc8f](https://github.com/jajupmochi/agent-harness/commit/ad4cc8f10d6549e4b06b153d7f25cb6ecaf4c053) | Added attribution for AI-generated code and documents. |
| 2026-12-27 | [79fb217](https://github.com/jajupmochi/agent-harness/commit/79fb217919ab115140b83fef244882bd1cf765c2) | 0.2.0 introduced adaptive and strict profiles, 24 Codex links, local review defaults and writing evaluations. Both READMEs retained their diagrams and history. |
| 2026-12-28 | [ea2d6d3](https://github.com/jajupmochi/agent-harness/commit/ea2d6d3aa0dbc5594fe83ee03289f4864ff95b28) | 0.2.1 protected existing skills and hooks, separated one-off work from schedules and added a local audit. The shortened READMEs lost the reference tables, architecture diagram and phase history. |
| 2026-12-28 | Documentation repair | Restored the reference in both languages, updated the diagrams and added staged checks for content loss. Plugin versions remain unchanged. |
| 2026-12-28 | [Guidance and calibration](docs/CAPABILITY_GUIDE.md) | Added an offline selector keyed by model snapshot, host version, effective effort and domain. Separate access and tool failures from task misses. Keep specialist methods available on demand and preserve the reference and examples. |
| 2026-12-28 | [Feedback across sessions](docs/CAPABILITY_GUIDE.md#feedback-across-sessions) | Added 118 bilingual selection trials, 120 transfer trials, routing controls and private observation storage. Reuse verified results under matched conditions and withdraw consistently harmful hints. |
| 2026-12-28 | [Answer position bias](docs/CAPABILITY_GUIDE.md#check-answer-position-bias) | Use fixed-order results for diagnosis only. Rotate choices and count one vote for a stable semantic choice. |

[Full commit history](https://github.com/jajupmochi/agent-harness/commits/main/) · [0.2.0 diff](https://github.com/jajupmochi/agent-harness/compare/ad4cc8f...79fb217) · [0.2.1 diff](https://github.com/jajupmochi/agent-harness/compare/79fb217...ea2d6d3)

## Contributing
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Please [open an issue](https://github.com/jajupmochi/agent-harness/issues) first. Pull requests are welcome. Follow the [contribution guide](docs/CONTRIBUTING.md) for source registration, examples, bilingual updates and tests.

## License
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The MIT (Massachusetts Institute of Technology) license permits reuse. See LICENSE (the [full text](LICENSE)) for the notice to keep with copies.

## More detail
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The [inventory](INVENTORY.md) maps the registered rules, skills, hooks and templates. The [user guide](docs/USER_GUIDE.md) explains how to check a missing skill, unexpected review or stale preference. See [host integration](docs/MULTI_AGENT_GUIDE.md) to adapt a tool.

Source versions are `0.2.1` for the package and Claude plugin and `0.2.1+codex.20261228` for Codex. Installed versions may differ. [License](LICENSE).

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Earlier evidence is in the [0.2.0 release notes](docs/ADAPTIVE_RELEASE.md) and [initial audit](docs/strategy/AUDIT_REPORT_2026-12-27.md).
