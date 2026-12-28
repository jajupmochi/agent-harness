> **Language:** English | [中文](CAPABILITY_GUIDE.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# Choosing how much help to offer

A reliable model may need only the outcome. Another run on the same model may need an example because the host, reasoning budget, release or available tools changed. Keep user preferences, source fidelity, review and permission boundaries at every level.

## Master TOC

- [Task decisions](#task-decisions)
- [Offline interface](#offline-interface)
- [Testing for drift](#testing-for-drift)
- [Feedback across sessions](#feedback-across-sessions)
- [Check answer position bias](#check-answer-position-bias)

## Task decisions

For each skill, plugin or tool, ask what unique access, technique or check it adds. Compare with an unaided attempt and a single useful cue. Keep essential checks, narrow broad triggers and separate side effects. Retain a specialized fallback when it helps with real failures. Remove an entry only after verifying equivalent coverage and dependencies.

| Outcome | A cue when it helps | A concrete check when stuck |
|---|---|---|
| Simple translation or rename | Usually none | Inspect only the exact output or changed identifiers. |
| Offline animation | Consider a physical renderer such as Blender and an encoder such as FFmpeg. | Inspect one difficult frame, contact, motion, source editability and export timing. |
| Interactive view | Try the existing stack, SVG, Canvas or WebGL. | Check picking, accessibility and frame rate on the target device. |
| Research and writing | Consult primary evidence or the relevant typesetting and citation tools. | Trace a claim to the independent observations. Compare numbers, uncertainty, references and visible figures after editing. |
| Data and business | Consider scoped SQL and a reproducible financial model. | Check denominators, units, time period and unconfirmed income. |
| Software and operations | Consider the project runner, profiler or read-only diagnostics. | Reproduce an isolated failure, identify its layer and rerun its check. |
| Host and service integrations | Inspect available methods and scopes. | Check the resource and authorization before a write. Verify its result without repeating it. |

The [shared rule](../rules/native-capability-first/snippet.md) adapts within a task. It leaves simple work alone. The optional [selector](../scripts/capability-support.mjs) can also apply recent evidence supplied by an evaluator. Hosts do not automatically collect outcomes or run this command on every request. No automatic network refresh, new permanent hook, model reassignment, or background log is required.

## Offline interface

From the checkout root, run the following example using Node 18 or newer.

```sh
printf '%s\n' '{"domain":"interactive","preference":"guided"}' | node scripts/capability-guide.mjs
npm run test:capabilities
```

The [guide](../scripts/capability-guide.mjs) returns one domain, help level, explanation code, retest flag, eligible case count and advice. An explicit domain takes precedence over an optional Harness skill identifier. Use an existing domain for other integrations. Unknown skills use general guidance. An unknown explicit domain is an error. `preference` may be `auto`, `native`, `hint` or `guided`. Explicit choices take priority. With automatic selection, `simple: true` yields empty advice. A first complex task can receive a short cue. Add a worked check when the model needs it. Advice never grants access.

```json
{
  "model": "example/local", "host": "sample", "hostVersion": "1",
  "effort": "low", "release": "snapshot-a", "domain": "research",
  "asOf": "2026-12-28",
  "events": [
    {
      "model": "example/local", "host": "sample", "hostVersion": "1",
      "effort": "low", "release": "snapshot-a", "domain": "research",
      "date": "2026-12-27", "trialId": "heldout-01", "outcome": "pass", "level": "native"
    }
  ]
}
```

Supply the effective effort, including `none` when explicitly supported. Use a provider-qualified ID and the actual release date or immutable snapshot. Missing or uncertain metadata calls for a retest. Never guess these settings. The six context values must match exactly. Dates are UTC. Only sanitized, independently verified local results are eligible. Use a fresh trial ID per independent case and reuse that ID and one UTC batch date for paired runs. Across dates the latest eligible batch for that ID replaces its earlier vote. Omit raw prompts, outputs, personal details, secrets and hidden reasoning. Use `pass` for a verified result, `miss` for an unmet criterion and `infra` for a missing tool, permission, outage or inconclusive result. Label the actual level. An omitted level means native.

## Testing for drift

These are initial policy thresholds, subject to [paired evaluation](SEMANTIC_EVAL.md). Use independent cases in the last 30 UTC dates, with at least one eligible result in the most recent seven. Four recent independent native passes can remove guidance. Three recent passes with at most a hint allow light support. Otherwise three misses, or two misses despite help, among the most recent five can justify guidance. Include date ties. Expanded windows also require at least 40% misses in the qualifying recent interval. A guided success alone cannot justify withdrawal. Retest with less support. The [tests](../scripts/test-capability-support.mjs) cover stale evidence, replay, ties and recovery.

Check comparable external measurements and release notes for reasons to retest. Setting `externalDrift: true` raises the retest flag only. Compare matched tasks on the same host and effective effort. Check the tool schema, accessibility, latency and version first. Blind-score delivered artifacts, effort and unintended side effects. Never infer ability from geography, age or a single leaderboard. Keep any explicit model and cost limit. A material drop justifies investigation and bounded extra help in that domain.

See [OpenAI on prompt migration](https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6.3-astra), [Anthropic on effort](https://platform.claude.com/docs/en/build-with-claude/effort), [DeepSeek on effort mapping](https://api-docs.deepseek.com/guides/thinking_mode/), [Qwen vision modes](https://help.aliyun.com/zh/model-studio/vision/) and [cross-harness methodology](https://artificialanalysis.ai/methodology/coding-agents-benchmarking/).

## Feedback across sessions
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

When the latest three independent cases all pass unaided and miss with a hint in matched same-day trials, withdraw the hint and flag a retest. Include every tie at the cutoff. One counterexample in that set rules out this shortcut. Sparse evidence, outages and provider identity do not establish a regression. Stateless events also match language and protocol. Omitted language means English.


```sh
npm run test:feedback
node scripts/capability-bench.mjs generate
node scripts/capability-bench.mjs generate --transfer
node scripts/record-reviewed.mjs --template --routing
printf '%s\n' '{"model":"example/local","release":"snapshot-a","host":"runner","hostVersion":"1","effort":"low","language":"zh","domain":"research","protocol":"selection-v1"}' | node scripts/capability-history.mjs guide
```

1. [Generate](../scripts/capability-bench.mjs) 118 inputs covering 19 domains in Chinese and English at three levels plus four simple controls. Use fresh contexts and matched order, snapshots, hosts and budgets. Expose only the prompt to the model. Isolate the answer key, scorer and write access. Give unconstrained and forced-choice runs distinct runtime IDs. Pipe `[{id,answer,truncated?,infra?}]` to `score`. It separates correct choices, wrong choices, format errors, truncation and infrastructure failures. To reshuffle options, supply the same unsigned 32-bit seed to both commands.
2. A trusted runner sends `{model,host,hostVersion,effort,release,date,records}` to [calibrate-bench](../scripts/calibrate-bench.mjs) on stdin. Use the default paper and the reply array above for `records`. Preview first. Add `--apply` for authorized storage. The bridge recomputes the key, counts unambiguous choices and skips simple controls and failures to obtain a choice. The protocol is `selection-v1`. All three levels share one vote per domain and language. This tests selection. Check actual deliverables independently.
3. After a real acceptance check, the trusted runner calls [recordHistory](../scripts/capability-history.mjs) or pipes the same JSON to `node scripts/capability-history.mjs record`. Extend the query with `source=local`, `verified=true`, `validator` (`test`, `artifact`, `rubric` or `exact`), `trialId`, `level`, `outcome` and UTC `date`. The runner verifies evidence independently of the model. For manual review see [semantic evaluation](SEMANTIC_EVAL.md). Query `guideHistory` on the next run under the same conditions. Separate real tasks, selection and reviewed outcomes by protocol. Use `zh` or `en`.
4. On POSIX the private store lives under `XDG_STATE_HOME` or `~/.local/state` at `agent-harness-feedback/capability-history/scores-v1.json`. It holds a random salt, hashed IDs, dates, levels, validator types and outcomes. It rejects links and unsafe modes. Reads create nothing. Each observation commits atomically. A failed batch stops partway. Check its receipt and replay unchanged input. Rows expire after 30 days and are pruned on a subsequent write. No background collector, chat reader or model switch is installed. The caller must authenticate the reviewer and protect the scorer. Input flags alone cannot authenticate a source.

For a [transfer paper](../scripts/selection-transfer.mjs) use `capability-bench.mjs generate --transfer`, `capability-bench.mjs score --transfer` and `calibrate-bench.mjs --transfer`. Four independent decisions in each of writing, research, engineering, interactive work and business give 120 inputs across both languages and three levels. Protocol `transfer-v1` stays separate. Tests pin both papers and answer keys. Version changes to prompts, guidance or grading semantics. Use public items for regression and fresh, unseen items for generalization.

## Check answer position bias
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

In one local small-model test, 111 of 120 constrained choices were A. A was correct on three of four tasks in one domain and none in another. A domain score could therefore reward position preference. Existing `selection-v1` and `transfer-v1` observations remain available for diagnosis. In automatic mode, matched votes yield `unrotated-screen` with a retest flag and cannot change the assistance level.

```sh
node scripts/capability-bench.mjs generate --transfer --rotate
node scripts/capability-bench.mjs score --transfer --rotate < replies.json
node scripts/calibrate-bench.mjs --transfer --rotate < batch.json
```

Use three independent contexts per task with cyclic option order and IDs ending in `.r0`, `.r1` and `.r2`. Keep other conditions fixed and expose only prompts. In this example `replies.json` is the per-call answer array. `batch.json` wraps that same array with runtime fields. Preview is the default. Only add `--apply` to the importer after independent verification. Omit `--transfer` on all three commands for the base paper.

Report per-call accuracy separately from consensus. Count a pass or miss only when all three answers select the same semantic option. Fixed letters, inconsistent choices, incomplete groups, format errors, truncation and outages do not vote. Report eligible coverage and abstentions. Use `selection-rotated-v1` or `transfer-rotated-v1` and keep both separate from artifact and human evaluations. Rotations add no independent cases and cannot correct content bias or memorization.
