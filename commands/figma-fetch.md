---
description: "Fetch a Figma design node (code/assets/screenshot) to .design-imports/ via the Figma MCP (Path A)"
argument-hint: "[figma-node-url]"
allowed-tools: ["Bash", "Read", "Write", "Skill"]
---

# /figma-fetch

Fetch one Figma design node into the repo using **Path A (agent + MCP, no token)**, following the
`figma-design-fetch` skill. Target node link: **$ARGUMENTS**

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use the requested node and scope. For a question, return the requested property without writing. For an export, use only the authorized artifacts and existing connection. The full export example below is optional.

1. **Load the skill** — invoke `figma-design-fetch` for the relevant export checks.
2. **Connect if needed** — if the Figma MCP tools (`mcp__plugin_figma_figma__*`) need a new connection, obtain permission before starting
   `authenticate`, have the **user** authorize in the browser (never enter their password), verify with
   `whoami`. Remember gotcha 1: PKCE expires in minutes.
3. **Parse the link** in `$ARGUMENTS` → `fileKey` (after `/design/`) + `nodeId` (after `node-id=`; `4001-8` ==
   `4001:8`). Use another trusted node reference if available. Clarify only an ambiguous target.
4. **Example for a full export**. Select the calls required by the deliverable from `get_metadata` → `get_screenshot` → `get_design_context` → `get_variable_defs` →
   `download_assets` (`defaultFormat=svg` for vector).
5. **For an authorized export only**, save requested assets to `<frontend-repo>/.design-imports/<feature>/` (create it, ensure it is **gitignored**):
   `export.png` / `design.svg` / `assets/raw_image_*.png` / `link.txt`. Use verified sources before links expire (gotcha 5). Avoid storing signed URLs or overwriting user files.
6. **Report** what was saved and where, then stop — reconstruction is a separate, human-reviewed step (see the
   skill's "Recommended workflow"). Do NOT paste raw `get_design_context` output as production code.

Never hardcode, print, or commit any Figma token or OAuth code.
