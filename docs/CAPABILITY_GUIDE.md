> **Language:** English | [中文](CAPABILITY_GUIDE.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# Choosing how much help to offer

A reliable model may need only the outcome. Another run on the same model may need an example because the host, reasoning budget, release or available tools changed. Keep user preferences, source fidelity, review and permission boundaries at every level.

## Master TOC

- [Task decisions](#task-decisions)
- [Offline interface](#offline-interface)
- [Testing for drift](#testing-for-drift)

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
