---
name: new-hook
description: Build and check an agent-harness lifecycle hook on explicit request.
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# Add a repository hook

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
Follow [the host integration guide](../../../docs/MULTI_AGENT_GUIDE.md). Isolate registration tests and check that existing handlers survive. For Claude, preview one hook at a time. For Codex, preserve the distinction between a review reminder and a permission decision. Run `npm run check:docs` after updating indexes.

1. Check [existing hooks](../../../hooks/README.md) and verify the target host's event, matcher, input, response and exit conventions. Reuse shared logic with a separate adapter for each host.
2. Write synthetic tests first for a matching event, unrelated event, missing data and a failing command. Use temporary homes, avoid raw payload logs and check that failures surface without loosening approval or secret protections.
3. Put the recipe, installation instructions and tests under `hooks/<name>/`. Update `inventory.hooks` in `adapters/manifest.source.json` and the hook and inventory indexes. For Codex, the repository's `hooks.json` is the installer template. Check command resolution from another working directory and avoid duplicate registration.
4. Run the hook tests and `npm run test:deploy-hooks`. For Codex also run `npm run verify:codex`. Report which events were simulated. Do not install or trust hooks on the user's machine without explicit authorization.
