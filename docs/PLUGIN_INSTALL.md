> **Language:** English | [中文](PLUGIN_INSTALL.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# Set up Claude Code

Choose a trusted local source and one way to expose each skill. A plugin and a full set of user links can expose two copies. Use the [host audit](HOST_AUDIT.md) to check what was verified for the tested version.

## Local checkout
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Preview the target from a trusted checkout. Choose only the operation you need.

```sh
node bin/install.js --dry-run
node bin/deploy-skills.mjs --agent claude
node bin/rule-activation.mjs --agent claude --profile adaptive --apply --dry-run
```

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. **Only the setup skill.** [The bootstrapper](../bin/install.js) targets the `agent-harness` checkout under `CLAUDE_CONFIG_DIR`, which defaults to `~/.claude`. Removing `--dry-run` can clone the source and link `init-agent-config`. A different existing target needs review. This command is separate from plugin installation.
2. **All registered skills.** [The link deployer](../bin/deploy-skills.mjs) uses the current checkout. Inspect the proposed links in the selected Claude profile. Add `--apply` only if the complete set is wanted and conflicts are resolved. This option avoids a second checkout when the desired source is already local.
3. **Shared instructions.** Back up the existing file and inspect [the selected profile](CONSUMPTION.md). Omit `--dry-run` on the last line only to write the managed section. Preserve strict settings and manual imports.

## Plugin
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use `claude plugin validate --json .` to check a local source when that command is available. Inspect the [marketplace](../.claude-plugin/marketplace.json) and [manifest](../.claude-plugin/plugin.json). For this local marketplace, `claude plugin marketplace add .` registers the source and `claude plugin install agent-harness@agent-harness` installs the matching entry. Both change configuration. Check for an existing source with the same name first.

Verify the skills and commands actually offered in a fresh session. The [project setup skill](../setup/init-agent-config/SKILL.md) is outside the normal plugin skill tree. The plugin root’s `CLAUDE.md` governs this repository. Review project instructions independently. See [the plugin reference](https://code.claude.com/docs/en/plugins-reference) for the host contract.

## Check and undo
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The [hook installer](../hooks/README.md#how-to-install-a-hook) is separate. Select one hook and inspect its commands, profile and permissions before enabling it. Verify the registration and a harmless matching event independently. A bare [harness sync](../commands/harness-sync.md) previews local state.

To undo a trial, disable only the newly enabled plugin or hook, remove only links you created that still have the expected targets and restore only the instruction block you changed. Keep any later edits. Start a fresh session and verify the prior behavior.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
The Claude Code 2.1.358 validator reports that the CLI accepts plugins containing `bin/`. Distribution on claude.ai requires a different layout. The root `CLAUDE.md` serves repository maintainers and does not load as consumer project context.
