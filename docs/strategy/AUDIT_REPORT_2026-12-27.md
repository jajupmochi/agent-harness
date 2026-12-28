> **Language:** English | [中文](AUDIT_REPORT_2026-12-27.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# Local harness audit, 27 December 2026
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

> **Initial audit · 2026-12-27.** The instructions and observations below belong to that snapshot. For current behavior, see the [host audit](../HOST_AUDIT.md) and [setup guide](../../USAGE.md).

This initial audit records the first round. See the [0.2.0 review](../ADAPTIVE_RELEASE.md) for the subsequent changes, event hooks and paired trial.

[Defaults](#defaults) · [Runtime checks](#runtime-checks) · [Domain work](#domain-work) · [Tool decisions](#tool-decisions) · [Activation](#activation)

## Defaults

The default profile selects ten [snippets](../../adapters/manifest.source.json) from 32 registered rules. It starts with the answer and honors exact output. The old combination asked for a plan on a small bug, another confirmation before editing and a status suffix even on a one-line email. Reproduce the conflict with the email and bug cases in the [evaluation](../SEMANTIC_EVAL.md). Use `strict` to request explicit phase and edit approval. Both modes preserve consent boundaries, evidence, the author's intent and technical terms. The measured default in a fresh file was 10,938 UTF-8 bytes including the final newline. Byte count measures neither latency nor quality.

A simple request needs no new ledger. Complex work gets a plan with dependencies and checks. The ledger accepts explicit short summaries. A session identifier isolates new rounds. Legacy or manually opened rounds without a session identifier can remain project scoped. The [Stop memory hook](../../hooks/memory-supervisor/README.md) defaults off. If enabled it records activity counts. Manual handoffs use bounded fields, and feedback is checked before saving. Old notes and separate host history remain outside these protections. Heuristics cannot certify that text is anonymous.

## Runtime checks

Use disposable homes, independent host configuration and cache directories, a synthetic project and a local response fixture. Never point an installation test at a real account. Use Node 22, Python 3.12 with PyYAML, Git and jq for this test configuration. Compare all package scripts beginning with `test:`, `check:` and `verify:` individually. The original suite passed 15 of 16 groups. One test assumed a sibling briefing even with a Codex home selected. Explicit and automatic selection now have separate coverage.

| Layer | Observations and limits |
|---|---|
| Installer | Missing parents in preview and a dangling target both reproduced. Regressions cover two installs, real conflicts, custom homes, failed permissions, missing paths and linked ancestors. Check skips. Registration alone still reported installed and enabled as false. |
| [Codex skills](https://learn.chatgpt.com/docs/build-skills) | `npm run probe:skills` uses real registration, plugin installation and app-server discovery with disposable data. Recursive discovery exposed 35 entries including ten duplicate pairs. Explicit projection gives 25 distinct plugin skills. Links grew from 20 to 24. Combining them produces 49 results with 23 shared names. See the [four restored paths and intentional differences](../../USAGE.md#codex-local-activation). Real YAML tests enforce boolean sidecars. Restricted skills can enter the prompt on explicit invocation. No inference about actual model choice. |
| [Codex instructions](https://learn.chatgpt.com/docs/agent-configuration/agents-md) | `npm run probe:instructions` inspects fresh, nested and overridden prompt inputs. A global override can hide the preference. A nested exact format can legitimately take priority. `npm run probe:resume` follows real thread IDs and synthetic receipts over six requests. Old and new text coexisted after a change. Only the new text appeared in a fresh thread. Automatic compaction and obedience remain untested. |
| [Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) | `npm run probe:reviewer` observed the same parent and child model and effort. The child read a canary in both cases, could write with a writable parent and was denied with a read-only parent. Require an isolated read-only parent for enforcement. The [resolver](../MODEL_ROUTING.md) leaves explicit settings alone, inherits when available and checks declared capabilities before fallback. |
| [Review hooks](https://learn.chatgpt.com/docs/hooks) | The previous test injected the core path. A consumer project could supply the same path or omit it. The installed adapter now resolves its own core. The shared review covers JS modules. `RG_REVIEW_FORMAT=legacy` enables the older presentation. Codex `continue:false` ends a turn and can override another continuation. Git warnings and a review form do not prove that the review happened. Keep mandatory checks in the task and before release. Never infer permission to commit from a dirty checkout. |
| [Claude Code](https://code.claude.com/docs/en/memory) | `claude plugin validate --json .` initially ignored five inventory fields and missed a nested Linux skill. After projection cleanup and a thin entry it listed 26 skills, including the four checked cases, with no manifest warnings. A separate warning correctly says the plugin root CLAUDE.md is not project context. No account session tested. Keep any Claude-only Stop override out of Codex packages and bulk hook deployment. |
| [OpenCode](https://opencode.ai/docs/instructions/) | A private test instance on an isolated port listed the project configuration and ten explicit inputs via `opencode debug config`. This verifies configuration parsing. Neither model behavior nor live plugin event delivery is inferred. The project projection cannot replace a user's existing global glob. |

## Domain work

- [Academic editing and licenses](../../skills/doc-writing/references/academic-editing.md) records the two pinned MIT sources, their limits and the original local synthesis. Short edits preserve the supplied voice, numeric associations, negative results, terms, uncertainty and LaTeX backups. Emails, translation and variable renames skip the research workflow.
- [Experiment audit](../../skills/general/research-critic/references/experiment-audit.md) checks resolved configurations, appropriate comparisons, positive controls, denominators and competing explanations. These were also useful in the older backup. Automatic merges and automatic agreement with a disputed assertion were excluded.
- [Business documents](../../rules/business-doc-standards/RULE.md) distinguish confirmed demand from leads, real evidence from estimates, and secured funding from upside. A prospect is not a signed pilot.
- The [local evaluation](../SEMANTIC_EVAL.md) follows [OpenAI's evaluation guidance](https://developers.openai.com/blog/eval-skills). It pairs eleven prompts with good and deliberately wrong outputs. It checks observable actions and LaTeX structure separately from reviewer judgments. A scored live comparison requires matched runs. No live quality, cost or speed comparison was made.

## Tool decisions

The offline watcher compared local versions with releases for [Codex 0.180.0](https://github.com/openai/codex/releases/tag/rust-v0.180.0), [Claude Code 2.1.358](https://github.com/anthropics/claude-code/releases/tag/v2.1.358) and [OpenCode 2.6.7](https://github.com/anomalyco/opencode/releases/tag/v2.6.7). Only OpenCode differed locally, at 2.0.32. The second check respected the weekly interval. No upgrade. The local tool finder had no index, so candidate review used primary sources without running third-party download scripts.

| Candidate | Gap, cost and maintenance | Decision and exit |
|---|---|---|
| [skills-ref](https://github.com/agentskills/agentskills/tree/main/skills-ref), [Apache 2.0](https://github.com/agentskills/agentskills/blob/main/skills-ref/pyproject.toml) | Local [format](https://agentskills.io/specification) check. Requires a pinned Python environment. Cannot verify host policy or collisions. | Use the specification and existing YAML tests. No extra installation to remove. |
| [Promptfoo](https://www.promptfoo.dev/docs/guides/evaluate-coding-agents/), [MIT core](https://github.com/promptfoo/promptfoo/blob/main/LICENSE) | Useful for repeated comparisons across providers. Requires adapters, trace management and budget for each call. Inputs may leave the machine. | Defer. Keep portable fixtures and local scoring independent of any service. |
| [Vale](https://docs.vale.sh/topics/scopes.md), [MIT](https://github.com/vale-cli/vale) | Local, scoped style hints need maintained styles and exclusion tests for technical phrases. No recurrent gap demonstrated beyond doccheck. | Skip the extra binary and rules. |
| [ChkTeX](https://www.ctan.org/pkg/chktex), GPL 2 or later | On a trusted synthetic article, ordinary spaces in `See \cite{a} and Figure \ref{fig:b}.` yielded two warning 2 findings. Ties yielded zero. Markdown doccheck yielded zero for both. Style exceptions require author judgment. | Only optional suggestion. Use the already installed local binary on request. Omit the command to opt out. Never apply corrections or block on warnings. |
| [WorkBuddy and DeepSeek Harness](../SKILL_PORTABILITY.md) | WorkBuddy is a vendor client. DeepSeek skill packages use MIT. Both need maintained target paths and a data policy check before remote use. | Export one dependency-free sentence skill into disposable projects. Remove the sample to exit. Packaging tested, both clients absent, discovery, invocation and effect untested. |

## Activation

Use [the preview and rollback procedure](../CONSUMPTION.md). Inspect symlinks, global overrides, independent hook registrations, user model pins and caches first. Prefer one discovery channel. Reopen a fresh thread and compare actual input against the requested format. Keep personal settings and existing drafts. This change does not install dependencies, publish releases or migrate personal records.
