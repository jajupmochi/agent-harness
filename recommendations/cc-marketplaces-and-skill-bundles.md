> **Language:** English | [中文](cc-marketplaces-and-skill-bundles.zh.md)

# Claude Code marketplaces and skill bundles
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Run `claude plugin marketplace list` to identify configured catalogs. Compare their names and sources with [installed plugins](cc-plugins.md). A repository that contains a skill may have no marketplace at all. Check the manifest before choosing an installation method.

## Earlier sources worth checking

| Need | Repository names from earlier catalogs |
|---|---|
| Workflow or general skills | `obra/superpowers-marketplace`, `MiniMax-AI/skills`, `ConardLi/garden-skills` |
| Interface design | `nextlevelbuilder/ui-ux-pro-max-skill`, `shadcn/ui`, `pbakaus/impeccable`, `alchaincyf/huashu-design`, `Leonxlnx/taste-skill`, `ibelick/ui-skills` |
| Motion and video | `greensock/gsap-skills`, `remotion-dev/skills` |
| Illustrations and publishing | `jimliu/baoyu-skills`, `plurigrid/asi` |

Treat these as search terms. Ownership, packaging and distribution may have changed. Verify the repository owner and revision, read the selected skill and any invoked scripts, and inspect proposed links and destinations. Keep publishing or network features off unless authorized for the task.

## Scope of a change

The [Claude Code installation guide](https://code.claude.com/docs/en/plugins/install) explains how adding a marketplace can change user settings even for a project installation. Check whether the intended team should inherit the change. Third-party installers can download code and modify several hosts. Inspect the exact version and select only the required component. Avoid blanket settings replacement, bulk symlinks and a second copy of an existing skill.
