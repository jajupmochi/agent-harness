<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Set up one project

First check the existing project and its instructions. In a reviewed checkout, use `node bin/install.js --dry-run` to preview the Claude setup link. The standalone installer without that flag clones the repository if needed and links only [init-agent-config](init-agent-config/SKILL.md). Check for the skill in a fresh Claude Code session. Direct instructions work when a slash command is unavailable.

For Codex see [init-codex-config](../skills/init-codex-config/SKILL.md). For a full inventory preview, use the [host-specific commands](../USAGE.md). Select one channel per skill.

Start with a single change. Compare files before applying a template. Preserve authored settings and existing changes. Installation, authorization, enabling a hook and observing it run are separate steps. Repeating setup should leave the same files in place.
