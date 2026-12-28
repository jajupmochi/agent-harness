<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Review project permissions

The [example](settings.local.snippet.json) contains a few exact version probes. It is inactive until a user deliberately adopts entries. A project with suitable native controls needs no additional list.

1. Check the executable, project trust, scope and active [Claude Code permissions](https://code.claude.com/docs/en/permissions). Inspect the command the host would run.
2. If requested, merge individual approved entries into the existing project configuration. Preserve deny and ask rules, comments, unrelated fields, array members and the original file. Never copy a replacement over existing settings.
3. Inspect the diff and try a harmless matching command. Check that an unrelated action still follows its usual permission flow. Remove only the added entries to undo.

Keep dependency installation, code execution, staging, configuration changes and publishing separate. A wildcard after a package runner can authorize unrelated programs. Review changes to skills and hooks at their source.
