> **Language:** English | [中文](PUBLISHING.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# Prepare a release

A release check is local. Committing, tagging, pushing, publishing a package, submitting a listing or changing an installation requires authorization for that action and destination. Check the actual channel before reporting its status. A previous submission or local manifest cannot prove availability.

## Identify the candidate
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. Record the requested target, revision, version and prior known good version. Review the branch, staged and unstaged changes, untracked files and any changes to executable permissions.
2. Compare [package metadata](package.json), the [source manifest](adapters/manifest.source.json) and the [Claude marketplace](.claude-plugin/marketplace.json). This checkout targets `0.2.1` for the package and Claude plugin and `0.2.1+codex.20261228` for Codex. The marketplace entry is maintained separately.
3. Only when a source change is in scope, update the relevant source and run `npm run build`. Inspect the generated [Claude manifest](.claude-plugin/plugin.json), [Codex manifest](.codex-plugin/plugin.json) and [OpenCode configuration](opencode.json). Preserve independent version schemes. Check the [inventory](INVENTORY.md) and both language editions of every affected guide.

## Verify locally
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use a disposable checkout and isolated settings and caches, with no accounts or personal history. Run the checks that cover the release and stop on failure.

```sh
npm run check:manifests
npm run check:docs
npm run test:projection
npm run test:deploy-skills
npm run test:deploy-hooks
npm run test:instructions
npm run verify:codex
npm pack --dry-run --ignore-scripts --json
```

Inspect the package file list for missing scripts or references, unexpected links, unreviewed executables, private prompts, logs and credentials. Compare [host evidence](docs/HOST_AUDIT.md) with the proposed claims. Report untested clients, skipped cases and missing prerequisites. The package preview cannot reserve a registry name or establish installation.

## Keep channels separate
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| Channel | Evidence to collect only within the authorized scope |
|---|---|
| Git and project releases | Verify repository, target revision and tag. Record the remote revision or release link after publication. |
| Claude Code | Compare marketplace source and plugin version. Validate discovery in a clean session using [Claude setup](docs/PLUGIN_INSTALL.md). |
| Codex | Verify the listed plugin ID, installed and enabled state, skill source and trusted event handlers. [Registration and activation](USAGE.md#codex-local-activation) are separate. |
| OpenCode | Verify selected instruction paths, the chosen event adapter and its actual loading in the target host. |
| Package registry or directory | Verify ownership, current submission requirements and exact artifact. Use the channel’s own confirmation as evidence. Keep authentication local. |

## If a check fails
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Before publication, keep the candidate local and report the failing command and a minimal reproduction. For an installed test copy, [undo only the trial changes](USAGE.md#rollback). If a published version is affected, document the impact, prior working version and available recovery options. Obtain approval before changing any remote state. Never rewrite history or replace a published artifact to hide a failure.

## Review history and distribution channels
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The [earlier publishing manual](https://github.com/jajupmochi/agent-harness/blob/79fb217919ab115140b83fef244882bd1cf765c2/PUBLISHING.md) preserves the original channel examples and their historical status. Recheck the following against the current candidate.

| Channel | What to verify |
|---|---|
| awesome-claude-code | Check the existing listing, related pull requests and contribution requirements before proposing a duplicate. |
| Anthropic plugin marketplace | Keep separate evidence of local installation, submission and public listing. |
| claudemarketplaces.com and buildwithclaude.com | Verify each directory’s project URL and version independently of source metadata. |
| npm | Run `npm pack --dry-run --ignore-scripts`, inspect the manifest, private file exclusions and executable entry points, then test a package in a temporary directory. |
| GitHub Topics | Match each topic to actual behavior. Changes to the repository’s topics need separate authorization. |

Review deletions in both READMEs, worked examples and build history. Explain each authorized removal and retain earlier release evidence. Run `npm run check:docs` and `npm run test:docs`, then inspect rendered output and test the commands separately.
