> **Language:** English | [中文](CONSUMPTION.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# Use the harness

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
[Setup and rollback](../USAGE.md) · [Instructions](#instructions) · [Skills](#skills) · [Verification](#verification) · [Host audit](HOST_AUDIT.md)

## Instructions

Keep project constraints local. For long term preferences, review the ten snippets selected in [the shared source](../adapters/manifest.source.json). From a trusted checkout, preview one destination at a time.

```sh
node bin/rule-activation.mjs --agent codex --profile adaptive --apply --dry-run
node bin/rule-activation.mjs --agent claude --profile adaptive --apply --dry-run
```

Back up the file named by the preview. Inspect its existing managed block and any conflicting instructions outside it. Use `strict` to require phase and edit approval. After review, omit `--dry-run` to write only the marked section. The CLI remembers the selected profile. Existing unversioned blocks need an explicit selection. A missing file gets a new block. An override, ambiguous markers or linked configuration path needs manual review. A shared ignore file named `agent-harness-rule-activation.ignore` in the Claude configuration directory accepts one rule name per line.

[Claude imports](https://code.claude.com/docs/en/memory) can instead reference reviewed local files, for example `@~/.claude/agent-harness/rules/output-brevity/snippet.md` if this is the actual clone path. Avoid duplicate delivery. A remote raw URL is not a verified local import. Inspect additional rules in the user's and project's rules directories.

[OpenCode](https://opencode.ai/docs/instructions/) reads project instructions in context. This checkout projects explicit relative paths into `opencode.json`. In another project, merge only paths resolvable from that project or use its own reviewed instructions. The checker verifies the projection only. Set strict checkpoints in the target project when needed.

## Skills

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
Choose one [Codex discovery path](../USAGE.md#codex-local-activation). User links follow the selected checkout. A plugin may use an older cached copy. Use `codex plugin list --available --json` to check the source, plugin ID and enabled state. Select the matching package before approving installation. Keep Claude commands and Codex event definitions separate. Inspect role profiles and trust independently.

## Verification

Run `node bin/rule-activation.mjs --agent codex --check` or replace `codex` with `claude`. Inspect the selected sources with `--verbose`. A different managed block, a missing file or a global Codex override fails the check. Inspect the project chain and the actual prompt in a clean, non-sensitive test project. Start a fresh thread after changing preferences. Restoring an earlier thread can retain both sets of instructions. See the [audit](HOST_AUDIT.md) for limits and probes.

To revert, compare the current marked section with the version just installed. Restore only that section from the backup if unchanged. Keep later edits, other sections and preexisting skill links. If the destination was new, remove it only if it still exactly matches the generated content.
