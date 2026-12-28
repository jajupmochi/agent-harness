> **Language:** English | [中文](ADAPTIVE_RELEASE.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# Agent Harness 0.2.0
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

> **0.2.0 release notes · 2026-12-27.** The instructions and observations below belong to that snapshot. For current behavior, see the [host audit](HOST_AUDIT.md) and [setup guide](../USAGE.md).

The default profile gives short answers first, respects exact output requests and checks work in proportion to its consequences. Keep strict checkpoints when you request them. See [activation](CONSUMPTION.md), the [initial audit](strategy/AUDIT_REPORT_2026-12-27.md) and [reproduction guide](SEMANTIC_EVAL.md).

## Why the defaults changed

[OpenAI's guidance on skills](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra) and [Claude Code best practices](https://code.claude.com/docs/en/best-practices) both support moving specialist procedures out of everyday context. [One study of repository instructions](https://arxiv.org/abs/2602.11988) reported overhead and mixed task outcomes. [A two-agent ablation](https://arxiv.org/abs/2607.27250) found the effects depended on the context and agent. These findings motivate local controls. They do not predict a particular success rate here.

| Decision | Problem and replacement |
|---|---|
| Keep ten short excerpts from 32 registered rules | A short email used to inherit long domain checklists. Keep the user's language, exact format, paths, spelling, privacy, authorship, evidence and editing boundaries visible. Consult specialist guidance when it changes the work. |
| Reduce mandatory steps | A count of tools or tasks cannot establish risk. Authorized edits proceed. Map dependencies when work interacts. Match visual verification to available rendering and the reference. Preserve an explicit strict profile. |
| Use host capabilities | Remove assumed model tiers, fixed effort and automatic fallback to another provider. Keep explicit pins. A reviewer name does not reduce a writable parent's authority. Use a separate read-only parent when isolation matters. See [routing](MODEL_ROUTING.md). |
| Recover useful differences | Two project snapshots agreed. Another checkout held nine extra rules. Keep audience and completeness checks, algorithm examples, verification of incidental changes and explicit repository maintenance skills. Leave out private notes, repeated transcripts, blanket approvals, fixed progress displays and old automatic Stop registration. The three caches added no independent implementation. |
| Keep one registration per host | Duplicate wrappers and caches inflated discovery and could load different bodies. The Codex projection has 25 unique plugin entries. The standard link installer has 24. Combining them exposed 23 shared names. The four repository maintenance skills are explicit only. [Claude setup](PLUGIN_INSTALL.md) explains the independent channels. |
| Protect the author's facts | [Both pinned MIT projects](../skills/doc-writing/references/academic-editing.md#design-references) informed local instructions and counterexamples. Keep uncertainty, negative outcomes, terms, units, references, author voice and proposal status. Avoid defensive filler, universal templates, unsupported causal language and invented sources. Keep reviewer analysis separate from manuscript prose. |
| Limit side effects | Record short decisions only on request. Never import existing private records into a release. Automatic Python checks do not fetch tools or rewrite the file. A trusted command may request Ruff formatting or fixes explicitly. JSON diagnostics stay generic. |

## Review boundaries

The [Codex event API](https://learn.chatgpt.com/docs/hooks) tracks structured edits and changes around eligible shell calls. Its local Stop check consumes this turn's batch. It can miss ignored, already committed or unversioned shell edits, and cannot distinguish a simultaneous outside write perfectly. Inspect the final diff. [Claude Code](https://code.claude.com/docs/en/hooks#stop-decision-control) clears interrupted state at prompt submission, reminds on the first supported code edit and checks locally at Stop. A message can be hidden by the client. A clean exit alone gives no proof that a user saw it.

For [OpenCode V2](https://opencode.ai/docs/build/plugins/server/#events), a trusted global module can re-export the default export from [the installed handler](../adapters/opencode-v2/review-gate.mjs) by absolute file URL. Do not load project code as a trusted handler. The handler skips child sessions, deduplicates delivery and gives a fixed local notice. It does not submit a prompt. The separate project adapter handles idle events. Pick the adapter for the host.

## What was measured

- On the evaluated installation the Codex managed section shrank from 36,462 to 4,742 UTF-8 bytes, excluding the final newline. This metric concerns instruction text only. It does not estimate tokens, cost or latency.
- Three independent Codex subagents each received the same eleven synthetic prompts in one batch with separate file fixtures, the same inherited settings and a different instruction profile. Skills were self-reported. The operator checked the answers, transcribed six sets of facts and reran the generated Node tests against both implementations. This is an exploratory comparison. Effort, token bills and per-prompt independence were unavailable.
- Legacy and revised profiles each satisfied the eleven case rubrics. The intermediate profile had one extra research review during copy editing. After clarifying the scope, a fresh run had none. The legacy responses appended an end marker ten times, the revised responses never did. No factual conflict was found in the transcribed fields. The result does not establish a quality gain on other work.
- Run the package scripts starting with `check:`, `test:` and `verify:` in an isolated checkout. The optional `probe:instructions`, `probe:skills`, `probe:resume`, `probe:reviewer` and `probe:hooks` use the installed Codex CLI. The hook probe used local responses. A question needed one request with no review, each edit scenario needed two requests with one reminder and no extra continuation. V2 tests use a simulated event stream with the real local review script.
- See [tool and adapter decisions](strategy/AUDIT_REPORT_2026-12-27.md#tool-decisions) and [offline skill export](SKILL_PORTABILITY.md). No additional model service or third party runtime was enabled. Keep each client check separate from proof that its model followed an instruction.
