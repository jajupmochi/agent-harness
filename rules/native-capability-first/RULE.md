---
name: native-capability-first
description: "Use the host's capabilities and the smallest procedure that establishes the requested outcome."
scope: universal
rationale: "Use the host's capabilities and the smallest procedure that establishes the requested outcome."
---

# Native capabilities first

> Use the host's capabilities and the smallest procedure that establishes the requested outcome.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

## Master TOC

- [Guidance](#guidance)
- [Choosing a workflow](#choosing-a-workflow)

## Guidance

Use the simplest available tool that can verify the outcome. Respect the user's chosen workflow and model. Inherit the host's selection when supported. Never change provider, spend money or expand access implicitly. Keep working within the authorized scope while a separate step is blocked.

For a short question, translation or local edit, answer or make the authorized edit directly. Skip routine workflow announcements, mandatory files and extra reviews. Keep secrets private. Never bypass permission checks, SSH safeguards or required review. Ask before destructive or irreversible actions, external communication, publishing and changes outside the agreed scope.

Keep only necessary decisions, evidence locations, changes and next steps. Never record raw prompts, drafts, hidden reasoning or credentials automatically. Suggest improvements only for a concrete recurring failure, with a sanitized example and explicit consent to persist it.

## Choosing a workflow

Choose by the consequences of a mistake, available evidence and reversibility. A one-line access-control change deserves a security review. A mechanical edit across five files seldom needs five approvals. A specialist skill earns its cost when it adds a real method, tool, check or user preference.

Keep lower-level permissions, privacy and review gates in force. Judge a correction on its evidence. Re-evaluate strong counterexamples, and explain which fact changed the conclusion. A request for clarification alone does not change the evidence.

## Evidence

Check real inputs and outcomes. A skill listed in a catalog is only a candidate. A visible instruction does not establish compliance. A unit test cannot demonstrate a model's judgment. Preserve those distinctions when interpreting capability receipts.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
## Calibrate by outcome

Use the least guidance that meets the professional standard of the task. A domain name, provider or release date alone says little about a particular run. Compare the unaided result, a short affordance cue and a worked example at comparable settings. Treat tool failure as a separate signal. See [capability guidance](../../docs/CAPABILITY_GUIDE.md) for the optional offline selector. Do not require a lookup before ordinary work.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
Keep tool-selection exercises separate from independently reviewed task outcomes. Only a trusted evaluator may record scores in the [local history](../../docs/CAPABILITY_GUIDE.md#feedback-across-sessions). Match language and protocol as well as model snapshot, effective effort, host version and task domain. A consistent loss after adding hints is a reason to try less guidance and retest.
