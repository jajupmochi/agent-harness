---
name: init-agent-config
description: "Scaffold the requested project integrations for Claude Code, adapting to its existing conventions."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# Set up a Claude Code project

Use the user's requested scope and inspect existing project instructions, manifests, Git status (including untracked files), skills and local settings. Infer project type, language and tooling where evident. Ask only about choices that change the outcome or create a real conflict. A question about setup needs no file changes.

1. Select a source already available to this project. A local checkout can supply offline references. A plugin supplies only its registered components. Do not assume remote imports or plugin rules are active. Avoid installing a skill through two channels. Do not download, publish or change permissions without authorization.
2. For new projects, preview the relevant files in `templates/research-package-py` or `templates/personal-cite-static` in a scratch directory. Select only the requested parts. Resolve placeholders from verified values. Leave personal contact, credentials and access decisions to the owner. For an existing checkout compare individual paths, merge only requested changes, leave conflicts intact and preserve local settings.
3. Keep `CLAUDE.md` focused on project facts, commands and exceptions. Import only local sources the host can read. Put project skills under `.claude/skills` with their scripts and references. Verify any links from the real target. Only enable hooks the user requested after inspecting their commands, permissions, lifecycle and existing registrations. Never apply an example allowlist as a default.
4. Use project tooling already present. For a new Python project, consult `tooling/python-uv-ruff`. For Node, consult `tooling/node-nvm`. Add recommendations or a README note only on request.
5. Parse edited configuration, inspect the diff and untracked additions, check for unresolved placeholders and run applicable project checks. Verify discovery separately from invocation. Repeating setup should propose no further edits. Report actual changes, conflicts and any necessary reload.

For a Codex-only request use `init-codex-config`. Do not modify unrelated host settings.
