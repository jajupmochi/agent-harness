---
name: commit-discipline
description: Use descriptive commits for authorized changes and preserve the user's index.
scope: universal
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Commit discipline

For authorized commits inspect staged and unstaged changes separately. Include only intended paths. Follow the repository's message convention. Explain the change and its motivation, checks and remaining limits. Add applicable provenance trailers. Inspect the resulting commit.

## Application

For Conventional Commits use `fix(installer): preserve existing destinations` as an example. Inspect any existing hooks and configured hooks directory. Installing or replacing a hook is a separate change. Avoid inferring trust or enforcement from the selected model. Never assume a commit authorizes a push, tag or publication.

[Reusable instructions](snippet.md) · [Profile selection](../../docs/CONSUMPTION.md)
