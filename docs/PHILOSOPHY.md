> **Language:** English | [中文](PHILOSOPHY.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# How the defaults are chosen

The same instruction can help a risky release and get in the way of a one-line edit. Keep permanent instructions short. Use a skill when it supplies a procedure the task needs. Add an executable hook only when its event and permissions match the check.

## Speed and control
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Let authorized, reversible work proceed. Ask when a decision changes scope, exposes information or is difficult to reverse. Offer strict review before each phase and edit when the user chooses it. The number of files or tools does not measure risk.

## Shared defaults and local choices
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| Situation | Choice | Example |
|---|---|---|
| A constraint applies throughout a project | Put it in the nearest project instructions. | Use the project’s existing test command and preserve its release policy. |
| A preference should follow the user | Preview a small [managed profile](CONSUMPTION.md). | Lead with the answer and honor an exact output format. |
| A procedure depends on the task | Select a [skill](../skills/README.md) on demand. | Check a research comparison when judging evidence. Keep a spelling correction local. |
| The same event needs a repeatable check | Review a [hook](../hooks/README.md) and its host adapter. | Check edited Python locally. Request formatting separately where it is optional. |

Use the requested language and the project’s own tools. A template can propose conventions. It cannot authorize publication, create a schedule or grant a reviewer weaker permissions than its parent. Address dependencies when changes overlap. Handle unrelated edits independently.

## What counts as evidence
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

A manifest shows registration. A host listing shows discovery. An event or command trace can show execution. A result still needs a check against the user’s request. For example, a proofreading test should verify that a change preserved the reported number and its qualification. A successful hook exit cannot establish that.

Use [the host audit](HOST_AUDIT.md) for current coverage, [the evaluation guide](SEMANTIC_EVAL.md) for paired examples and [the inventory](../INVENTORY.md) to find each rule. Keep opt-in behaviors reversible. If a preference changes, verify a fresh session and compare it with any resumed thread.
