> **Language:** English | [中文](codex-marketplaces.zh.md)

# Finding a Codex skill
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

A marketplace lists packages. An installed package can expose skills, hooks or connections. The active session determines which ones you can use. Start with the [Codex plugin guide](https://learn.chatgpt.com/docs/plugins) and the commands your version offers.

## Diagnose before changing anything

1. Check `codex --version` and `codex plugin list --help`. In CLI 0.180.0, `codex plugin marketplace list` shows sources. Compare `codex plugin list --json` with `codex plugin list --available --json` to distinguish installed packages from other candidates. Keep the output private. Catalog queries can contact configured sources.
2. In a fresh task in the intended project, inspect `/skills` and `/hooks`. Compare the source, plugin identifier, version and activation state. A similar display name may refer to a different skill. A directory in a cache may be inactive.
3. If a name repeats, identify the selected implementation by source or path. Preserve existing user links. Remove a redundant registration only when its owner, effects and rollback are known and the change is authorized.

## Preview this repository

From the repository root, choose **one** preview. The [local installer](../scripts/install-codex-local.js) lists proposed changes without writing them.

| Goal | Preview |
|---|---|
| Expose individual local skills, including setup | `node scripts/install-codex-local.js --links-only --dry-run` |
| Register the local plugin source | `node scripts/install-codex-local.js --plugin-only --dry-run` |

The previews address different sets of components. A full installation can register both channels and change user hooks. Registration alone cannot establish which plugin the next task will use. See [plugin checks](codex-plugins.md) before granting trust.
