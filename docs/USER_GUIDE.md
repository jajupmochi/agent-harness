> **Language:** English | [中文](USER_GUIDE.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# agent-harness user guide

> For a first installation, start with [setup and rollback](../USAGE.md). To troubleshoot an existing setup, check the [host audit](HOST_AUDIT.md) for coverage, then inspect the copy your host actually selected.

[Rules](#rules) · [Skills](#skills) · [Review events](#review-gate) · [Repository tools](#repository-tools) · [Earlier results](#verification-log)

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
> Deployment observations and test counts at the end describe a historical environment. See the [inventory](../INVENTORY.md) for current versions.

## Read this first: registered, deployed, fires
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

With Python 3.11 or later and PyYAML, `npm run --silent audit:local` reads user skill directories and summarizes enabled settings for Codex and Claude Code. It reports local metadata and link issues. It cannot show which source a session loaded or invoked.

```mermaid
flowchart LR
    A["Registered in source"] --> B["Available in host"]
    B --> C["Selected for this task"]
    C --> D["Executed on the intended input"]
    D --> E["Result checked"]
```

| State | What it means | Where you check it |
|---|---|---|
| Registered | Its path is listed in the canonical inventory that generates every agent's manifest. On its own this changes nothing at runtime. | [`adapters/manifest.source.json`](../adapters/manifest.source.json) |
| Deployed | The file now sits in the directory the agent actually reads. | `~/.claude/skills/`, `~/.claude/hooks/`, `~/.claude/settings.json` |
| Fires | Something causes it to run on a real turn. | A hook event, a slash command you type, or the model deciding to use it |

**Check what reached the host.** [The Claude projector](../adapters/claude.mjs) omits a `rules` loader. Claude Code and Codex use the selected instructions in `CLAUDE.md` and `AGENTS.md`. OpenCode uses explicit paths in `opencode.json`. A skill can be discoverable without being selected. To verify a claim, inspect what actually ran and which files it used.

## What makes each capability run
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

A registered hook can be disabled, untrusted, unmatched or advisory. A blocking decision depends on the host and configuration.

| Status | Meaning |
|---|---|
| `enforced` | A trusted hook or the host blocks a specific action when its condition matches. |
| `advisory` | Text the model reads, or a tool it may call. It runs when the model chooses to, or when you type the command yourself. |
| `incomplete` | It ships, but a piece needed to do the job it describes is missing, so it cannot do that job unaided. |

Headline inventory, with the detail in the sections that follow.

| Area | Source inventory | How to check |
|---|---|---|
| [Rules](#rules) | 32 registered, ten shared snippets | Inspect the selected profile and active project instructions. |
| [Skills](#skills) | 24 registered | Inspect the source path and invocation policy. |
| [Hooks](#hooks) | Eight registered, one separate Claude Stop override | Inspect event matchers, scripts and trust. |
| [Slash commands](#slash-commands) | Two Claude commands | Check the enabled plugin. |
| [Repository tools](#repository-tools) | Selected commands below | Check the command’s exit code and output. |
| [Templates and tooling](#templates-tooling-recommendations-setup) | Three templates, three tooling packs and 22 recommendations | Select what fits the project. |

[Review reminders](#review-gate) and blocking checks serve different purposes. Neither proves a review was completed.

## Choosing a workflow
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

### 1. The two design modes
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The optional [design modes rule](../rules/design-modes/RULE.md) adjusts verification to the risk. A prototype and a production migration both need a real check. Clarify the mode only when the answer changes the work. [Preview the selected profile](CONSUMPTION.md) to see which snippets it includes.

### 2. Context optimization
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[Lead with the answer](../rules/output-brevity/RULE.md). [Reuse reliable context](../rules/no-reread-files/RULE.md) and refresh affected details when evidence changes. Load [memory](../skills/memory-flywheel/SKILL.md) for relevant decisions on demand. Check delivery with `npm run test:instructions`. File size alone cannot show what the host included in a turn.

### 3. Cross-session information
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[`mem.py`](../skills/memory-flywheel/scripts/mem.py) recalls approved project decisions. For an authorized handoff, supply short lines labeled `Decision:`, `Evidence:`, `Change:` or `Next:`. Exclude prompts, replies and sensitive material. Keep `--root` and `--project` consistent. Exercise recording, recall and privacy with `npm run test:memory` in an isolated environment.

### 4. Multi-granularity document memory
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Read the project’s `INDEX.md` first. Use `recall` to select relevant, authorized notes under `rounds/`. Older notes may contain sensitive text. Verify past decisions against current evidence. The optional Claude Stop supervisor records activity counts by default when enabled.

### 5. Check for updates
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The [update watcher](../skills/agent-update-watcher/SKILL.md) compares a supplied version snapshot with saved information. It does not fetch releases, run a timer or curate installed plugins. For a synthetic check, run `python3 skills/agent-update-watcher/scripts/test_check_updates.py`. Verify current release details separately before approving an update.

### 6. Review installed tools
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Check a tool’s source, local version, permissions and relevant task before use. [Recommendations](../recommendations/README.md) are a reading list. Confirm availability and scope in the actual host.

### 7. Terminal tools
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The [terminal survey](../recommendations/tui-for-agents.md) compares options for multiple sessions. `bash skills/tui-installer/scripts/install-tui.sh --check` reports local availability without installing tools. Treat installation as a separate decision.

## Working with project records

### rules/native-capability-first
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[Native capability first](../rules/native-capability-first/RULE.md) is among the ten shared snippets. Use the simplest effective tool and preserve the user’s privacy, permissions and verification requirements. Feedback is optional. Check the [selected instructions](#rules) separately for each host.

### hooks/task-ledger
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

In an active round, the Claude `UserPromptSubmit` hook accepts a single short line such as `ledger: verify the sample` or `记账： 核验示例`. A space follows the prefix. `Stop` can block unresolved work, missing evidence or untriaged entries in the owning session. A legacy round may have project scope. Ordinary prompts stay out of the inbox.

**How to invoke it.** The two hooks fire on the events above once installed. The command line is `python3 hooks/task-ledger/scripts/ledger.py <subcommand>`, with `open`, `add`, `inbox`, `triage`, `start`, `done`, `block`, `drop`, `status`, `check`, `approvals`, `brief`, `view` and `close`.

**How to test it.**

```bash
python3 hooks/task-ledger/scripts/ledger.py status
npm run test:task-ledger
```

`status` describes the selected round, if any. Check the event registrations against the [ledger setup](../hooks/task-ledger/README.md). A working CLI alone cannot establish that either hook fired.

### `bin/rule-activation.mjs`
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[Preview a profile](CONSUMPTION.md) before writing. The following commands leave the target files untouched.

```bash
node bin/rule-activation.mjs --agent claude --profile adaptive --apply --dry-run
node bin/rule-activation.mjs --agent codex --profile adaptive --apply --dry-run
node bin/rule-activation.mjs --agent opencode --check
npm run test:rule-activation
```

An existing unversioned block requires an explicit profile. Preserve a deliberate `strict` choice. Inspect overrides and conflicting instructions outside the managed block before changing anything.

### `bin/harness-feedback.mjs`
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

For an authorized proposal, record only a brief sanitized description of the mismatch and suggested change. Skipping a tool creates no automatic entry. Use `node bin/harness-feedback.mjs --list` to inspect an authorized local queue and `npm run test:harness-feedback` to test the command without filing a real proposal.

### skills/doc-writing
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Use [project documentation](../skills/doc-writing/references/project-docs.md) for manuals, technical reports and algorithms. Consult [academic editing](../skills/doc-writing/references/academic-editing.md) for manuscripts, rebuttals and proposals as needed. For a short polish, return the requested edit and preserve meaning, order and qualifications. Use `research-critic` only when judging scientific evidence or methods. Routine proofreading and translation alone need no scientific review.

Check [`doccheck.py`](../skills/doc-writing/scripts/doccheck.py) with `npm run test:doccheck`. A formatting check cannot establish the accuracy of a research conclusion. Resolve references from the copy of the skill that the host selected.

### Reuse a prompt
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Use the [prompt library](../recommendations/prompt-library/) for sanitized reusable examples. Import private history only when explicitly requested. Check the selected scope and redact before sharing.

Test the search and privacy checks with `python3 skills/prompt-library/scripts/test_plib.py`. The working directory determines the default location. Supply `--root` when selecting another approved library.

### `hooks/review-gate/scripts/statsbar.sh`
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The [optional renderer](../hooks/review-gate/scripts/statsbar.sh) formats counts for a terminal or Markdown. Test it with `npm run test:statsbar`. A formatted summary cannot establish whether a review took place.

### The review-gate brief file
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

A July 2026 implementation wrote a Markdown brief on Stop. The current [review gate](#review-gate) prompts during the editing turn and checks locally at Stop by default. Update the entire script set and event registrations together when migrating.

## Rules
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The [inventory](../INVENTORY.md) lists 32 rules. Ten snippets form the shared default. `adaptive` allows authorized, reversible edits directly. `strict` adds phase and editing checkpoints when selected. Both preserve explicit limits and publication permissions.

Use `node bin/rule-activation.mjs --agent codex --check --verbose` or change `codex` to `claude`. The check compares files. The OpenCode check validates explicit paths in [`opencode.json`](../opencode.json). Use `npm run probe:instructions` and `npm run probe:resume` to inspect what a local Codex submits to a synthetic endpoint. Restored threads may include both old and new preferences. Test a changed preference in a fresh thread.

## Skills
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The [skill index](../skills/README.md) covers 24 registered skills. Check the selected path, especially if plugin and user entries share a name. Codex requires an explicit invocation of `verify-visual`, `autopilot` and `end-of-turn-marker`. Exact output takes priority over a status marker.

- Use [dependency analysis](../skills/task-relationship-analysis/SKILL.md) for shared inputs, conflicting edits or ordering. Handle independent tasks directly, even when there are three or more. Request a full matrix when it adds value.
- For [visual verification](../skills/general/verify-visual/SKILL.md), inspect a rendered view against the supplied reference and report any missing evidence.
- Use [writing support](#skillsdoc-writing) for documentation or research writing. Pure proofreading does not require a research audit.

Preview each host from the intended checkout.

```bash
node bin/deploy-skills.mjs
node scripts/install-codex-local.js --dry-run
```

The first command needs `--apply` to write Claude Code and OpenCode links. The second **writes unless `--dry-run` is present**. On a fresh home, choose `--links-only` or `--plugin-only` for a single channel. These choices leave existing channels in place. Run `npm run probe:skills` for a separate local Codex discovery and explicit invocation check.

See the [local setup guide](../USAGE.md) for the exact single-channel previews and plugin checks. Test advisory workflows with both a matching request and an unrelated request. When investigating a failure, preserve the command, exit status and observed output without raw private data.

### Scheduled work
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use [autopilot](../skills/general/autopilot/SKILL.md) only on an explicit scheduling or maintenance request. A single task stays in the current host. The old prompt could prolong completed work, renew timers or create commits without separate approval. The [bounded prompt](autopilot/PROMPT.md) keeps scope, owner, schedule, expiry and budget explicit.

- [Installation](../skills/general/autopilot/scripts/install.sh) previews by default. `--enable-monitor` is a separate opt-in for local monitoring and summary timers. The host schedules the actual work.
- [One foreground Claude run](../skills/general/autopilot/scripts/run.sh) requires `--approve-claude-once` and explicit approval for that client and cost. Check `repo`, `role_scope` and any pause first. The timeout defaults to 900 seconds. There is no automatic retry.
- To stop future work, pause or cancel the selected host schedule and check the monitoring timers separately. The local pause flag set by [skip.sh](../skills/general/autopilot/scripts/skip.sh) cannot cancel a host schedule. A status check gives no authority to restart or resume.

## Hooks
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

For Claude Code, `node bin/deploy-hooks.mjs --hook review-gate` previews a single hook. For existing registrations, `--apply` supplies missing scripts only. To preview a new registration, combine `--enable-new` with one `--hook`. Inspect the commands, back up the target and add `--apply` only when authorized. A custom `CLAUDE_CONFIG_DIR` is incompatible with commands that still hardcode the default root, including `review-gate` and `task-ledger`. For Codex, verify generated command paths and trust in `/hooks`. See the [hook inventory](../INVENTORY.md#hooks).

The separate Claude [`needs-user-stop` override](../hooks/needs-user-stop/README.md) can suppress a blocking Stop. Leave it disabled when the check must hold the session open.

### review-gate
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The [current review gate](../hooks/review-gate/README.md) requests a review in the editing turn. By default, Stop checks locally without requiring an extra model turn or a Markdown report. Older registrations may still behave differently.

| Host | Event | Behavior |
|---|---|---|
| Claude Code | `UserPromptSubmit` | `track.sh` clears stale tracking after an interrupted turn. |
| Claude Code | `PostToolUse` | `Write` and `Edit` identify paths and prompt for review. Review shell writes separately. |
| Claude Code | `PreToolUse` | `precommit.sh` checks Bash publishing actions. A local commit is allowed by default. Publishing still requires authorization. |
| Claude Code | `Stop` | `gate.sh` runs local checks. `stop_mode=local` is the default. Explicit `block` or `feedback` may request one extra review. |
| Codex | `PreToolUse` | Record metadata before potential Bash writes in Git. |
| Codex | `PostToolUse` | Attribute Bash, `apply_patch`, Edit and Write changes. Send at most one reminder via `additionalContext`. |
| Codex | `Stop` | Report local lint or relevant Git warnings via `systemMessage` and clear the turn’s records. |
| OpenCode | `session.idle` | Return an advisory review through the [idle handler](../.opencode/plugin/review-gate.js). |

Update [Claude registrations](../hooks/review-gate/settings.snippet.json) with the full set of scripts, including `review_session.sh`. For Codex, [the template](../hooks.json) calls [the shell adapter](../scripts/codex_review_gate.sh) and [`codex_turn.py`](../hooks/review-gate/scripts/codex_turn.py). A Stop-only installation misses the edit events. Changes outside the tracked paths require manual review.

Codex [Ruff](../scripts/codex_ruff_format_on_edit.sh) and [JSON](../scripts/codex_jq_validate_json.sh) checks run locally without downloads or file changes by default. If Ruff is missing, only Python syntax is checked. For authorized edits, set `--format` for formatting or `--fix` for safe fixes on the installed Ruff command.

```bash
npm run test:review-gate-core
bash hooks/review-gate/scripts/test_precommit.sh
bash scripts/test_codex_review_gate.sh
npm run test:opencode-review
```

`npm run probe:hooks` additionally exercises a local Codex session with synthetic responses. It checks event delivery, not the quality of a model review. See [all hooks](../hooks/README.md) for formatting, JSON validation, type checks, environment protection, SSH safeguards, the task ledger and optional memory counts.

## Slash commands
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Check which Claude plugin commands the current session offers. Invoke only the one you intend to use.

| Command | What it does | Test |
|---|---|---|
| `/harness-sync` | The bare command previews local changes against the known upstream reference. Fetching, integration and deployment require separate scope. | [Command](../commands/harness-sync.md) |
| `/figma-fetch` | Uses a Figma connection for a specified design node. Check account access and scope before fetching. | [Command](../commands/figma-fetch.md) |

Check the selected plugin source and enabled state. A running thread may retain older instructions.

## Repository tools
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| Question | Local check | What it establishes |
|---|---|---|
| Do generated files match the source? | `npm run check:manifests` | The generated manifests agree with the source. |
| Are the guide entries valid? | `npm run check:docs` | Local documentation links and selected entry points agree. |
| Does the setup preserve existing files? | `npm run test:codex-install` | Tests exercise isolated fixtures. Inspect any skipped targets on the actual machine. |
| What model is requested? | `node scripts/resolve_model.mjs claude research --json` | A default `host` result leaves model and effort to the client. |
| Do the review adapters handle events? | `npm run test:review-gate-core` and `npm run test:opencode-v2` | Tests exercise local checks and simulated events. Check delivery separately. |

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
The [model guide](MODEL_ROUTING.md) explains inheritance. [Self-contained evaluation cases](SEMANTIC_EVAL.md) check whether an instruction change affects the result. A command that changes the client version requires separate authorization.

## Templates, tooling, recommendations, setup

All `advisory`. These are read or copied, never executed against you.

| Area | Contents | Where |
|---|---|---|
| Templates | A Python research package using uv, ruff and pytest; a static personal academic site with internationalization; and a frugal continuous integration workflow set | [`templates/README.md`](../templates/README.md) |
| Tooling | Python with uv and ruff, Node with nvm, and a permissions allowlist snippet | [`tooling/README.md`](../tooling/README.md) |
| Recommendations | 22 inventory entries covering tools, research and workflows | [`recommendations/README.md`](../recommendations/README.md) |
| Setup | The interactive scaffold that composes the right subset of everything above into a project | [`setup/init-agent-config/SKILL.md`](../setup/init-agent-config/SKILL.md) |

Follow [project setup](../USAGE.md#project-setup) for new and existing projects. Review each proposed file and local hook before writing.

## Which copy is active?
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

In the July 2026 case, a development branch, linked checkout and manually copied scripts differed. To diagnose this today, check the resolved source for each skill, the enabled plugin version and the executable command for each event. A cached copy and a source link may legitimately differ. Compare any changes before replacing a file. See [local checks](../USAGE.md#check-an-installation).

## Verification log
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The July 2026 log is retained for comparison. Later adapter examples include `test:models`, `test:codex-install` and `resolve_model.mjs`. Old counts, deployment plans and rule reachability are historical observations. For current evidence see the [December audit](strategy/AUDIT_REPORT_2026-12-27.md).

| Command | Result |
|---|---|
| `npm run check:manifests` | `check OK: all manifests match source` |
| `npm run test:projection` | `projection: all 3 parity test(s) PASS` |
| `npm run test:opencode-review` | Installed review core, path isolation and event checks |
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
| `node bin/rule-activation.mjs --check` | `all registered rules are reachable`, 26 of 26 for all three agents |
| `node bin/harness-feedback.mjs --list` | `no open entries` |
| `python3 hooks/task-ledger/scripts/ledger.py status` | `Harness meta optimization — 8/16 settled · 8 todo` |
| `bash skills/tui-installer/scripts/install-tui.sh --check` | `4 of 4 recommended tools missing.` |
| `node scripts/resolve_model.mjs claude research --json` | `{"source":"host","model":null,"effort":null}` |
| `node bin/deploy-skills.mjs` | `plan: link=4 relink=30 ok=0 kept=4 nosrc=0` |

Two tests were not run, and neither result is claimed. [`hooks/typecheck-on-edit/test_typecheck.sh`](../hooks/typecheck-on-edit/test_typecheck.sh) needs a TypeScript toolchain, and [`skills/figma-design-fetch/scripts/test_visual_diff.mjs`](../skills/figma-design-fetch/scripts/test_visual_diff.mjs) needs the pixelmatch dependency.

## Interpreting older reports
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The [July delivery summary](OVERHAUL_DELIVERY.md) and branch counts above record different points in development. Use the [current source inventory](../INVENTORY.md) for counts and the [host audit](HOST_AUDIT.md) for runtime observations.

## Remaining gaps
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The July checklist flagged missing activation, mismatched checkouts, an unregistered rule, missing hooks and gaps in automation. The source now registers `native-capability-first` and ships the ledger. For an actual installation, confirm that the target profile, skill paths and event registrations agree. An update snapshot comparator still requires supplied data. Neither automatic plugin curation nor a measured reduction in context use follows from these checks.
