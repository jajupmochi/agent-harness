> **Language:** English | [中文](CONTRIBUTING.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# Contributing

Start with [the inventory](../INVENTORY.md). Look for an existing module and a real gap. Define one task that should use the change, one that should skip it and the evidence that would show a regression. Keep test data synthetic.

[Rule](#adding-a-rule) · [Skill](#adding-a-skill) · [Hook](#adding-a-hook) · [Other material](#other-material) · [Checks](#verification)

## Adding a rule
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

1. Write the trigger, exceptions and rationale in `rules/<name>/RULE.md`. Put only the reusable instruction in `snippet.md`. Check the [rule index](../rules/README.md) for naming and scope.
2. Register the directory in `inventory.rules` in [the source manifest](../adapters/manifest.source.json). Registration leaves it available on demand.
3. Add a snippet to `opencode.instructions` only if it should enter the shared default for OpenCode, Claude Code and Codex. Test [profile selection](CONSUMPTION.md), explicit strict settings, local overrides and unrelated short tasks.

## Adding a skill
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use a short `SKILL.md` with a matching directory name and YAML `name`. Explain both the use case and exclusions in `description`. Keep scripts and references beside the source. Resolve references after following a link.

For distribution, update `inventory.skills`. Check whether a source under `skills/general/` needs a top level entry for Claude and a `codex.skillWrappers` mapping. For explicit Codex use set `policy.allow_implicit_invocation` to the boolean `false` in `agents/openai.yaml`. Check metadata and delivery in each channel. The [repository helpers](../.agents/skills/) stay outside the distributed inventory.

## Adding a hook
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Document the host, event, matcher, input, permissions, output and failure behavior in `hooks/<name>/README.md`. Add fixtures for a matching event, a near miss, an absent input, failure and a repeated event. Check that unrelated files and previously installed commands stay unchanged.

Use `inventory.hooks` for shared deployment recipes. For Claude Code inspect `settings.snippet.json` and install only the intended commands. For Codex [the hook template](../hooks.json) is rendered separately. Test from a different working directory. See the [host guide](MULTI_AGENT_GUIDE.md) for OpenCode event adapters.

## Other material
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

| Change | Where to put it | What to check |
|---|---|---|
| Recommendation | [Reading lists](../recommendations/README.md) | Source, scope, license, cost and limits. Recheck time-sensitive facts before relying on them. |
| Tooling | [Tooling](../tooling/README.md) | Existing project conventions, prerequisites and which commands write files. |
| Template | [Templates](../templates/README.md) | Render in a disposable directory. Check substitutions, tests and repeated use on existing files. |

Update the matching manifest list, module index and both inventories. Pair new human guides as `NAME.md` and `NAME.zh.md` with relative language links. Keep machine instructions, module metadata and historical reports in their original formats. Avoid publishing private paths, account identifiers or real session content.

## Verification
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use an isolated checkout with temporary homes and caches. For manifest changes, run `npm run build` and inspect the generated diff. Then run `npm run check:manifests`, `npm run check:docs` and `npm run test:projection`. Add the checks for the affected feature.

| Feature | Local checks |
|---|---|
| Rules | `npm run test:rule-activation` and `npm run test:instructions` |
| Skills | `python3 scripts/test_skill_metadata.py`, `npm run test:deploy-skills` and `npm run test:codex-install` |
| Hooks | `npm run test:deploy-hooks`, the hook’s own tests and `npm run verify:codex` for Codex changes |

Review new and untracked files as well as the diff. Report untested paths separately. The [host audit](HOST_AUDIT.md) explains what the probes establish. Follow [release checks](../PUBLISHING.md) for an authorized release. Preparing a change does not authorize a commit, upload or installation.

## Preserve documentation coverage
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Inventory the prior sections, diagrams, tables, examples, links and release history. Preserve useful content when improving navigation. Check both editions, correct stale commands in place and record the authorization for substantial removals. Compare the staged diff, test old anchors, render the diagrams and exercise the examples.

The optional [local commit hook](../README.md#commit-discipline) checks staged README and usage guides against the source manifest and prior content. It flags missing diagrams, table entries, examples and rewritten history. `npm run check:docs` checks links and coverage in the working copy. `npm run test:docs` exercises loss cases. Review and update installed hook copies separately when the checker changes. A structural check cannot validate the accuracy of a claim.
