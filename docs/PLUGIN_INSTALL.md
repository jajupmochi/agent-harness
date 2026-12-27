> **Language:** English | [中文](PLUGIN_INSTALL.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# Install for Claude Code

Choose one way to expose each skill. A marketplace registration, an enabled plugin, discovery in a fresh session and observed invocation are different checks. The older setup installed the plugin and a complete set of skill links together. Duplicate delivery can load two versions.

## Local checkout

Use a reviewed checkout. Inspect the targets of existing links and any local modifications. From the repository root, preview the two operations separately.

```sh
node bin/deploy-skills.mjs --agent claude --dry-run
node bin/rule-activation.mjs --agent claude --profile adaptive --apply --dry-run
```

After review, use `--apply` in place of `--dry-run` on the first command. Omit `--dry-run` from the second to update only the marked block. Back up existing instructions. Retain manual preferences and resolve any conflicting imports separately. For user commands, link the reviewed files under `commands/` to distinct names in the user's Claude commands directory. Leave conflicting paths intact. A bare `/harness-sync` previews local state. Fetching, integrating and deploying require the corresponding scope.

## Plugin

Run `claude plugin validate --json .` before adding a local marketplace. From a trusted checkout, `claude plugin marketplace add .` registers that source and `claude plugin install agent-harness@agent-harness` installs its plugin. Inspect what the client actually offers. The generated manifest uses a string repository and automatic skill discovery. The plugin root's project guidance is not automatically applied to consumer projects. Consult [Claude's plugin reference](https://code.claude.com/docs/en/plugins-reference) for the host contract.

## Check and undo

In a fresh session, check skill paths and try one harmless synthetic task. Keep hook registration separate. Review commands and paths before enabling them. Measure edits and Stop events independently. Preserve any existing trust policy. See [review behavior](ADAPTIVE_RELEASE.md#review-boundaries). To roll back, disable only the channel just enabled, remove only links you created that still point to the same targets and restore the saved managed section.
