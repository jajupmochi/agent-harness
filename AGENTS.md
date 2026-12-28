<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# Maintaining agent-harness

These instructions apply to this repository. The installer uses `codex/AGENTS.md` for downstream Codex sessions.

- Check the working tree and preserve existing edits. Consult [contribution guidance](docs/CONTRIBUTING.md) and [the inventory](INVENTORY.md) before adding a module. Keep the English and Chinese indexes in sync.
- Edit `adapters/manifest.source.json` or its projectors. Run `npm run build` to regenerate manifests, then `npm run check:manifests`, `npm run test:projection` and the checks relevant to the change.
- Exercise installation and activation only in disposable homes with isolated configuration and caches. Keep credentials, private prompts and user state out of artifacts. Inspect the final diff, including new files and mode changes.
- Use the local maintenance skills only when explicitly requested. Keep them out of plugin and user skill lists. Release preparation grants no permission to commit, push, tag, publish or deploy.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
## Checking host integrations

Read the [host audit](docs/HOST_AUDIT.md) for the scope of existing evidence. Run `npm run check:docs` after changing guide links or repository entry points. Check both the Claude and Codex maintenance helpers for explicit invocation. Keep user profiles separate from test fixtures. A live audit reads local metadata and enablement settings, so use a disposable home for development and report only sanitized findings. See [release checks](PUBLISHING.md) before proposing a release.

## Preserve published documentation
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Brevity applies to chat. Preserve existing documentation, diagrams, examples, history and translations when updating a guide. A shorter introduction can sit above the complete reference. Review deletions against the prior revision and obtain explicit scope for any substantive removal. Run `npm run check:docs` and `npm run test:docs`. Review the staged diff separately.
