---
name: new-hook
description: Build and test a lifecycle hook in agent-harness on explicit request.
disable-model-invocation: true
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Add a hook

Use [the hook checklist](../../../docs/CONTRIBUTING.md#adding-a-hook) in this checkout. Define the event, matcher, input, exit behavior and allowed paths first. Exercise an intended edit, unrelated event, malformed input and tool failure in disposable profiles. Keep private payloads out of logs.

For Claude, inspect the snippet alongside the installed command paths. Preview a single hook with `node bin/deploy-hooks.mjs --hook NAME`, replacing `NAME` with the registered name. Test new registrations separately. Other hosts need their own adapters and checks. Update the source manifest and both inventories. Do not install hooks or change trust on a real profile as part of authoring.
