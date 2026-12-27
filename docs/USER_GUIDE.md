# agent-harness user guide

> Start with current defaults and local verification. The July 2026 examples record one installation.

> **Language:** English | [中文](USER_GUIDE.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
> Deployment observations and test counts below describe a historical environment. For current Codex installation and verification, see [Usage](../USAGE.md#codex-local-activation).

> **Current source** — package and Claude Code `0.2.0`, Codex `0.2.0+codex.20261227`. Check the [inventory](../INVENTORY.md), [profile preview](CONSUMPTION.md) and [audit limits](strategy/AUDIT_REPORT_2026-12-27.md) before updating.

## Master TOC

1. [Read this first: registered, deployed, fires](#read-this-first-registered-deployed-fires)
2. [What makes each capability run](#what-makes-each-capability-run)
3. [The seven capabilities you asked about](#the-seven-capabilities-you-asked-about)
4. [Added this round](#added-this-round)
5. [Rules](#rules)
6. [Skills](#skills)
7. [Hooks](#hooks)
8. [Slash commands](#slash-commands)
9. [Repository tools](#repository-tools)
10. [Templates, tooling, recommendations, setup](#templates-tooling-recommendations-setup)
11. [How deployment works on this machine](#how-deployment-works-on-this-machine)
12. [Verification log](#verification-log)
13. [Known stale docs](#known-stale-docs)

Run commands from the repository root. Historical results and “Live here” observations refer to `feat/harness-meta-optimization-2026-07-18` on 2026-07-18. Recheck your own installation.

## Read this first: registered, deployed, fires
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Check the three stages separately.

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

## The seven capabilities you asked about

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

### 5. Adaptive tooling

**What it does.** [`skills/agent-update-watcher`](../skills/agent-update-watcher/SKILL.md) compares a list of watched sources against the versions you last recorded and prints only what changed, guarded by a minimum interval so re-running it costs nothing.

**It cannot self-drive, and this is the limitation to understand before relying on it.** The skill has a diff engine and no fetcher. It does not reach the network. The latest version of each source has to be handed to it as a `--snapshot` file, and the code that would turn each watched URL into that snapshot was deliberately left to the caller and never written. Nothing in the repository fetches it, and no timer runs it. So it is a comparator you drive by hand, not a watcher that watches.

**How to invoke it.** `Skill(agent-update-watcher)`, or the script directly with a config, a state file and a snapshot.

**How to test it.** This proves both the diff and the interval guard.

```bash
cp skills/agent-update-watcher/scripts/sources.example.json /tmp/sources.json
printf '{"claude-code":"99.99.99","codex":"99.99.99","opencode":"99.99.99"}' > /tmp/latest.json
python3 skills/agent-update-watcher/scripts/check_updates.py \
  --config /tmp/sources.json --state /tmp/state.json --snapshot /tmp/latest.json --min-interval-days 7
python3 skills/agent-update-watcher/scripts/check_updates.py \
  --config /tmp/sources.json --state /tmp/state.json --snapshot /tmp/latest.json --min-interval-days 7
```

Expected output. The first run prints `[agent-update-watcher] 3 update(s) of 3 source(s).` followed by three tab separated lines each starting with `UPDATE`. The second run prints `[agent-update-watcher] skipped: checked 0d ago (< 7d). Use --force to override.` Both were observed. Unit tests: `python3 skills/agent-update-watcher/scripts/test_check_updates.py` reported `check_updates.py: all 6 tests PASS`.

**Live here.** The skill is discoverable and the comparator runs. The capability as a whole is `incomplete`, because the fetcher that would make it adaptive does not exist.

### 6. Automatic plugin curation

**This does not exist.** There is no tool, no script, no hook and no skill that curates plugins.

The claim comes from row 7 of [`docs/OVERHAUL_DELIVERY.md`](OVERHAUL_DELIVERY.md), which reads `Plugin hygiene | rename leftovers, dead-knob templates, malformed-YAML fixes`. Those were three one-off manual edits made during the overhaul, not a capability that runs again. `docs/strategy/agent-harness-overhaul-2026-07-09/STATUS.md` is the more accurate of the two on this point, marking task 7 partial and naming a periodic cleanup tool as still outstanding.

The nearest thing that does exist is [`recommendations/cc-plugins.md`](../recommendations/cc-plugins.md), a hand maintained list of plugins with no automation attached, and `rules/plugin-preflight`, which tells the model to check a plugin is installed and not deprecated before invoking it. Neither curates anything.

**How to test it.** The honest test is that both searches come back empty. The first looks for anything shipped whose name is about plugins or curation, the second looks for it in the registered inventory.

```bash
ls bin scripts hooks skills commands | grep -i "plugin\|curat"
grep -io "plugin[a-z-]*curation\|curate-plugins\|plugin-hygiene" \
  adapters/manifest.source.json .claude-plugin/plugin.json
```

Result on this machine: no output and exit status 1 from both. A plain search for the word `curate` is not a valid test, because it hits the prompt library docstrings, which curate prompts rather than plugins. Status `incomplete`, in the sense that the feature was described but never built.

### 7. TUI (terminal user interface) tool recommendation

**What it does.** This is the only one of the seven that is finished end to end. [`recommendations/tui-for-agents.md`](../recommendations/tui-for-agents.md) is the survey, written for a machine where full editors crash, covering concurrent sessions, sub-agent switching, diff review and approve or reject flows, and marking each claim verified or unverified. [`skills/tui-installer`](../skills/tui-installer/SKILL.md) turns that survey into an installer for four tools, `zellij`, `claude-squad`, `lazygit` and `delta`. TUI here means terminal user interface. Dry run is the default, `--apply` asks yes or no per tool, and a tool with no clean package is marked manual with its upstream URL rather than given an invented command.

**How to invoke it.** `Skill(tui-installer)`, or the script directly. Read the survey with any reader.

**How to test it.** Read only, installs nothing.

```bash
bash skills/tui-installer/scripts/install-tui.sh --check
```

Expected output on a machine with none of them: four lines each beginning `MISSING`, then `4 of 4 recommended tools missing.` That is what this machine printed, so the stack is recommended and not yet installed. Unit tests: `bash skills/tui-installer/scripts/test_install_tui.sh` reported `install-tui.sh: all 11 checks PASS`.

**Live here.** Yes, discoverable as a skill, and the recommendation file is readable. Status `advisory`, complete.

## Added this round

### rules/native-capability-first
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[Native capability first](../rules/native-capability-first/RULE.md) is among the ten shared snippets. Use the simplest effective tool and preserve the user’s privacy, permissions and verification requirements. Feedback is optional. Check the [selected instructions](#rules) separately for each host.

### hooks/task-ledger
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

For an active round, the Claude hook accepts an explicit summary prefixed with `ledger: summary` or `记账： 摘要` on `UserPromptSubmit`. On `Stop` it can block unresolved tasks, missing evidence and untriaged entries in the owning session. Legacy rounds can have project scope. Ordinary prompts stay out of the inbox.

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

### skills/prompt-library and its mined corpus
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Use the [prompt library](../recommendations/prompt-library/) for sanitized reusable examples. Import private history only when explicitly requested. Check the selected scope and redact before sharing.

**How to invoke it.** `Skill(prompt-library)`, or the script with `scan`, `add`, `index`, `find` or `mine`.

**How to test it.**

```bash
python3 skills/prompt-library/scripts/plib.py find --query "documentation audit"
python3 skills/prompt-library/scripts/test_plib.py
```

Expected output. `find` prints scored paths, highest first. This machine returned four hits led by score `9` on `documentation-completeness-audit-and-backlog-consolidation.md`. The test script reported `plib.py + plib_mine.py: all 24 tests PASS`.

`--root` defaults to `recommendations/prompt-library` relative to the working directory. Supply it explicitly when using another checkout.

### `hooks/review-gate/scripts/statsbar.sh`

**What it does.** Renders a counted breakdown as an aligned coloured bar, so a review that reports twelve files with ten clean, one fixed and one open is read at a glance instead of parsed as a sentence. Two output formats, because the numbers are read in two places. `ansi` is the default on a terminal, `md` is a fenced monospace block for a Markdown reader where colour comes from emoji, since escape codes would render as literal noise. `NO_COLOR` forces plain output. It is the shared renderer, so review-gate, task-ledger and anything else report the same shape.

**How to invoke it.**

```bash
bash hooks/review-gate/scripts/statsbar.sh --title "review-gate" --unit files --total 12 \
  --stat "OK:10:green" --stat "fixed:1:yellow" --stat "open:1:red"
```

Colours are `green`, `yellow`, `red`, `blue` and `grey`, and an omitted colour becomes grey. An omitted `--total` becomes the sum of the stats.

**How to test it.**

```bash
bash hooks/review-gate/scripts/statsbar.sh --help
bash hooks/review-gate/scripts/test_statsbar.sh
```

Expected output. `--help` prints the header comment block including the two format names and the usage example. The test script reported `statsbar.sh: all 20 checks PASS`.

The renderer is optional. Its output alone cannot prove a review occurred.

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

**Historical examples from July 2026.** These results belong to the installation at the time.

| Skill | Test command | Result | Live here |
|---|---|---|---|
| [`memory-flywheel`](../skills/memory-flywheel/SKILL.md) | `python3 skills/memory-flywheel/scripts/test_mem.py` | `all 11 tests PASS` | yes |
| [`memory-flywheel`](../skills/memory-flywheel/SKILL.md) eval harness | `python3 skills/memory-flywheel/scripts/test_mem_eval.py` | `all 3 tests PASS` | yes |
| [`memory-flywheel`](../skills/memory-flywheel/SKILL.md) auto-record hook | `python3 skills/memory-flywheel/scripts/test_supervise.py` | `all 7 checks PASS` | script only, the hook is not installed and is off by default |
| [`prompt-library`](../skills/prompt-library/SKILL.md) | `python3 skills/prompt-library/scripts/test_plib.py` | `all 24 tests PASS` | yes, with the `--root` caveat |
| [`agent-update-watcher`](../skills/agent-update-watcher/SKILL.md) | `python3 skills/agent-update-watcher/scripts/test_check_updates.py` | `all 6 tests PASS` | yes, no fetcher |
| [`tui-installer`](../skills/tui-installer/SKILL.md) | `bash skills/tui-installer/scripts/test_install_tui.sh` | `all 11 checks PASS` | yes |
| [`task-relationship-analysis`](../skills/task-relationship-analysis/SKILL.md) | `python3 skills/task-relationship-analysis/scripts/test_scaffold.py` | `all 6 tests PASS` | yes |
| [`doc-writing`](../skills/doc-writing/SKILL.md) | `python3 skills/doc-writing/scripts/test_doccheck.py` | `20/20 tests PASS` | registered, check local deployment |
| [`figma-design-fetch`](../skills/figma-design-fetch/SKILL.md) | `node skills/figma-design-fetch/scripts/test_visual_diff.mjs` | not run, needs the pixelmatch dependency | yes as a skill |

To support a claim, inspect the test, actual output and exit status. Finding `code-verifier` in a list does not show that a check ran.

## Hooks
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

[Eight hooks](../INVENTORY.md#hooks) are registered. For Claude Code, `node bin/deploy-hooks.mjs` previews installation. Review the plan and back up the affected files. `--apply` refreshes existing registrations and `--enable-new` opts into adding missing ones. Check the resulting scripts and event matchers. For Codex, review and trust the rendered commands in `/hooks`.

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
| `/harness-sync` | Check available updates and review the proposed changes before applying them. | Read [`commands/harness-sync.md`](../commands/harness-sync.md). |
| `/figma-fetch` | Fetches a Figma design node, meaning its code, assets and screenshot, into a gitignored import directory through the Figma MCP. | Type `/figma-fetch <node-url>`, or read [`commands/figma-fetch.md`](../commands/figma-fetch.md) |

Check the selected plugin source and enabled state. A running thread may retain older instructions.

## Repository tools
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The table lists selected repository tools. Results are historical examples, including later model and installer updates. The test commands give fresh evidence.

| Tool | What it does | Invoke | Test | Result |
|---|---|---|---|---|
| [`bin/rule-activation.mjs`](../bin/rule-activation.mjs) | Check the selected instructions | `node bin/rule-activation.mjs --check` | `npm run test:rule-activation` | Depends on local configuration |
| [`bin/harness-feedback.mjs`](../bin/harness-feedback.mjs) | Records a harness feature that did not fit | `node bin/harness-feedback.mjs --list` | `npm run test:harness-feedback` | `all 9 tests PASS` |
| [`bin/deploy-skills.mjs`](../bin/deploy-skills.mjs) | Preview Claude Code and OpenCode links | `node bin/deploy-skills.mjs` | `npm run test:deploy-skills` | Review targets before `--apply` |
| [`build.mjs`](../build.mjs) | Regenerates all three agent manifests from the one canonical source | `node build.mjs` | `npm run check:manifests` | `check OK: all manifests match source` |
| [`adapters/test-projection.mjs`](../adapters/test-projection.mjs) | Byte parity gate between the source inventory and each generated manifest | `npm run test:projection` | same | `all 3 parity test(s) PASS` |
| [`scripts/resolve_model.mjs`](../scripts/resolve_model.mjs) | Checks [model choices](MODEL_ROUTING.md) for a host | `node scripts/resolve_model.mjs claude research --json` | `npm run test:models` | `{"source":"host","model":null,"effort":null}` | <!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
| [`scripts/install-codex-local.js`](../scripts/install-codex-local.js) | Preview links, marketplace registration, instructions, hooks and profiles | `node scripts/install-codex-local.js --dry-run` | `npm run test:codex-install` | Activation requires a separate check |
| [`scripts/verify-codex-adapter.js`](../scripts/verify-codex-adapter.js) | Structural checks over the whole Codex adapter | `npm run verify:codex` | same | runs the installer, model, ruff and review-gate tests together |
| [`scripts/codex-update-safe.js`](../scripts/codex-update-safe.js) | Safe Codex updater for release asset rollout windows | `npm run update:codex` | no dedicated test | not exercised |

Two more scripts, [`scripts/actions-budget.mjs`](../scripts/actions-budget.mjs) and the workflow templates under [`templates/actions-frugal-ci/`](../templates/actions-frugal-ci), landed in the same round but are owned by separate work and are not documented here. `node scripts/actions-budget.mjs --help` describes an offline budget check over `.github/workflows` on disk, reporting which workflows fire on a pull request, on a merge and on a schedule, how far each fans out, and the billable minutes floor.

**Run the ten checks from the July example.** Stop at the first failure and keep the evidence visible.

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

The original log reported ten successes on 2026-07-18. This subset excludes the optional host probes.

## Templates, tooling, recommendations, setup

All `advisory`. These are read or copied, never executed against you.

| Area | Contents | Where |
|---|---|---|
| Templates | A Python research package using uv, ruff and pytest; a static personal academic site with internationalization; and a frugal continuous integration workflow set | [`templates/README.md`](../templates/README.md) |
| Tooling | Python with uv and ruff, Node with nvm, and a permissions allowlist snippet | [`tooling/README.md`](../tooling/README.md) |
| Recommendations | 22 inventory entries covering tools, research and workflows | [`recommendations/README.md`](../recommendations/README.md) |
| Setup | The interactive scaffold that composes the right subset of everything above into a project | [`setup/init-agent-config/SKILL.md`](../setup/init-agent-config/SKILL.md) |

The scaffold is invoked as `/init-agent-config` or `Skill(init-agent-config)`. It asks about project type, language preferences and context tags, then writes a project specific `CLAUDE.md`, a settings file and starter files. Step by step walkthroughs for a new Python research package, a new static site and an existing project are already in [`USAGE.md`](../USAGE.md), which this guide does not duplicate.

## How deployment works on this machine
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

**Historical case from 2026-07-18.** The two checkouts and measurements below belonged to the old installation. They illustrate why the actual source matters.

There are two copies of this repository on this machine, and the agent reads the other one.

1. **This checkout**, on branch `feat/harness-meta-optimization-2026-07-18`, is where the work happens.
2. **A separate clone at `~/.claude/agent-harness`**, sitting on `main`, is what the plugin marketplace points at and what every deployed skill symlink resolves into.

So a skill added on this branch is not live until either the clone is updated, or `node bin/deploy-skills.mjs --apply` is run from this checkout to repoint the symlinks. The dry run reports exactly this, with 30 of 38 targets marked for relinking because they currently point into the clone.

**What is live from this branch anyway**, because it was copied or applied by hand during the round.

1. The review-gate scripts `core.sh`, `gate.sh`, `track.sh` and `statsbar.sh`, all byte identical to the branch copies.
2. The managed rules block in `~/.claude/CLAUDE.md`, written by `rule-activation.mjs --apply`.

**What is not live from this branch.** Everything else new this round, which is `rules/native-capability-first`, `hooks/task-ledger`, `bin/rule-activation.mjs`, `bin/harness-feedback.mjs`, `skills/doc-writing` and `recommendations/prompt-library/`. None of them exist in the clone. They all run from this checkout by path.

**One divergence in the other direction.** The deployed `precommit.sh` is newer than the branch copy. It carries the ssh-guard work that landed on `main` after this branch was cut, and this branch does not contain `hooks/ssh-guard` at all. Rebasing onto `main` is tracked separately.

**Current Codex check.** User links follow their source. Plugins can use a cached copy. Full setup covers 24 user links, local marketplace registration, instructions, hooks and four role profiles. The plugin lists 25 entries, including 23 names shared with the links. If `CODEX_HOME` is set, Codex configuration follows it. User links remain under `~/.agents/skills/`.

```bash
node scripts/install-codex-local.js --dry-run
codex plugin list --available --json
node bin/rule-activation.mjs --agent codex --check
```

Confirm the actual marketplace ID and enabled state before any authorized installation. Availability alone leaves activation unverified. Start a new task to check `/skills` and `/hooks`. See [Codex activation](../USAGE.md#codex-local-activation).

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

## Known stale docs
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

**July 2026 findings, retained for provenance.** Counts and file locations below describe the old snapshot. Use [the current inventory](../INVENTORY.md) for today’s source.

1. **`docs/strategy/agent-harness-overhaul-2026-07-09/STATUS.md` contradicts [`docs/OVERHAUL_DELIVERY.md`](OVERHAUL_DELIVERY.md), and both carry the same date.** The status dashboard marks task 8 for the terminal stack and task 9 for the prompt library as not started, tasks 3 and 4 for memory as missing, and task 5 as designed only. The delivery summary says all five shipped, and the code confirms the delivery summary. The status dashboard also lists its own tally as one done, eight partial, two researched and four missing, which no longer describes anything.
2. **The same status dashboard contradicts itself.** Its header states that the review-gate de-fork is complete across all three agents, and its recommended next sequence opens by proposing that same de-fork as the next step.
3. **[`docs/OVERHAUL_DELIVERY.md`](OVERHAUL_DELIVERY.md) undercounts.** It states 16 published skills and 20 rules. The repository now holds 23 top level skill directories and 27 rule directories. Its task 7 row also reads as though plugin hygiene were a shipped capability, when the three items behind it were one off manual edits.
4. **[`INVENTORY.md`](../INVENTORY.md) headline counts are behind its own tables.** The rules section says 14 rules and then lists 26 rows. The skills section says 8 general bucket skills and then lists 11 rows, while omitting `memory-flywheel`, `prompt-library`, `agent-update-watcher`, `tui-installer`, `task-relationship-analysis`, `doc-writing` and `task-orchestrator` entirely. The hooks section says 2 hooks and lists 4, omitting `review-gate` and `task-ledger`. Registration is owned elsewhere, so this guide records the drift rather than repairing it.
5. **[`README.md`](../README.md) section headings are approximate.** They read 15 or more workflow rules and 8 hooks, against 27 rule directories and 6 hook directories.

## Remaining gaps
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The July checklist flagged missing activation, mismatched checkouts, an unregistered rule, missing hooks and gaps in automation. The source now registers `native-capability-first` and ships the ledger. For an actual installation, confirm that the target profile, skill paths and event registrations agree. An update snapshot comparator still requires supplied data. Neither automatic plugin curation nor a measured reduction in context use follows from these checks.
