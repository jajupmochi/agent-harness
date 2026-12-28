<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Maintaining agent-harness in Claude Code

These instructions apply when editing the library. For a downstream project use [the setup guide](USAGE.md). Check [repository instructions](AGENTS.md), [contribution guidance](docs/CONTRIBUTING.md), the [inventory](INVENTORY.md) and [host evidence](docs/HOST_AUDIT.md) as relevant.

1. Inspect Git status, including untracked files, and preserve local work. Establish the intended behavior and a counterexample before editing code. Check existing modules for overlap.
2. Maintain registrations in [the source manifest](adapters/manifest.source.json). Regenerate affected manifests with `npm run build`. Keep both inventory editions and the relevant module index in sync. Adding a rule to the shared profile changes several hosts and needs separate review.
3. Pair human documentation with its Chinese mirror. Use portable relative links. Keep machine instructions, rule bodies and skill metadata in their native formats. Exclude personal paths, transcripts, session identifiers, credentials and private diagnostics from public examples and history.
4. Use disposable configuration roots and synthetic examples for tests. Run `npm run check:manifests`, `npm run check:docs`, `npm run test:projection` and the checks that exercise the change. Review generated files, links, executable bits and unexpected writes. Distinguish a host check from a model’s answer.
5. Repository maintenance skills are explicit only. A bare [harness sync](commands/harness-sync.md) previews local state. Preserve local settings, account boundaries and review controls. No default task includes modifying global configuration, enabling hooks, setting timers, making a commit or publishing.

For an authorized change to shared history, use a meaningful conventional commit and keep related inventory edits together. Record accurate provenance and keep private identifiers out of commits and reviews. Evaluate review comments on evidence. Follow the [release checklist](PUBLISHING.md) before any separately authorized publication.

## Preserve published documentation
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Brevity applies to chat. Preserve existing documentation, diagrams, examples, history and translations when updating a guide. A shorter introduction can sit above the complete reference. Review deletions against the prior revision and obtain explicit scope for any substantive removal. Run `npm run check:docs` and `npm run test:docs`. Review the staged diff separately.
