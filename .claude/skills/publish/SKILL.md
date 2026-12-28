---
name: publish
description: Prepare local release checks for agent-harness on explicit request. Publication requires separate authorization.
disable-model-invocation: true
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Prepare release evidence

Start with [the release checklist](../../../PUBLISHING.md). A bare invocation is local and read only with respect to the checkout. Identify the requested revision, version, target and previous working version. Inspect the source manifest, marketplace metadata, generated files, diff and untracked additions. Use a disposable copy for testing and package inspection.

Report the candidate, evidence, untested paths and proposed recovery. Do not change versions, commit, tag, push, upload, publish or deploy unless the user explicitly authorized that specific action and target. Keep authentication local. Do not alter permissions or bypass review to complete a release.
