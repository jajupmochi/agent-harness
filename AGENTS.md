<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# Maintaining agent-harness

These instructions apply to this repository. The installer uses `codex/AGENTS.md` for downstream Codex sessions.

- Check the working tree and preserve existing edits. Consult [contribution guidance](docs/CONTRIBUTING.md) and [the inventory](INVENTORY.md) before adding a module. Keep the English and Chinese indexes in sync.
- Edit `adapters/manifest.source.json` or its projectors. Run `npm run build` to regenerate manifests, then `npm run check:manifests`, `npm run test:projection` and the checks relevant to the change.
- Exercise installation and activation only in disposable homes with isolated configuration and caches. Keep credentials, private prompts and user state out of artifacts. Inspect the final diff, including new files and mode changes.
- Use the local maintenance skills only when explicitly requested. Keep them out of plugin and user skill lists. Release preparation grants no permission to commit, push, tag, publish or deploy.
