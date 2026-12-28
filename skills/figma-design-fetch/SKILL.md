---
name: figma-design-fetch
description: "Inspect a specified Figma design and map components, tokens and layout to working UI."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# /figma-design-fetch

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

A Figma URL identifies a source. Follow the requested outcome.

- **Inspect (read-only).** For a spacing, token or structure question, read just the relevant
  selection or supplied export and answer. Skip downloads, implementation and configuration.
- **Extract.** For an asset request, get only the authorized node, format and resolution. Check
  the export. Keep existing files intact. A request for an icon does not imply a page rebuild.
- **Implement.** Use the project's stack, assets and design system where they fit. For a
  prototype, use approved fixtures. For a working integration verify the authorized data contract.
  Check the actual render and behavior. Apply numeric tolerances when the brief requires them.

Use existing authorized capabilities. If stuck, isolate one node, establish a known value or
state, then compare the result before scaling up. The options below support more complex work.
Use only the relevant ones. Preserve explicit project checks.

## Master TOC

- [When to use](#when-to-use)
- [Prerequisites](#prerequisites)
- [Setup A — Connect the Figma MCP (OAuth)](#setup-a--connect-the-figma-mcp-oauth)
- [Setup B — Get a node-specific link](#setup-b--get-a-node-specific-link)
- [Design checks](#design-checks)
- [Five steps for a full rebuild](#five-steps-for-a-full-rebuild)
- [Optional project hooks](#optional-project-hooks)
- [Troubleshooting](#troubleshooting)
- [Figma export options ↔ MCP](#figma-export-options--mcp)
- [References](#references)
- [Companion](#companion)
- [Provenance](#provenance)

## When to use

A `figma.com/design/...` or `/file/...` link can support a question, asset export, mockup or
design-to-code task. For a supplied design, distinguish visual evidence, component structure,
reference code, tokens and assets. Use the smallest relevant input.

## Prerequisites

1. An authorized selection, export or connection for the requested material. Check file access,
   seat and plan only where they affect the chosen feature.
2. If the official Figma MCP is available, inspect its
   [tool list](https://developers.figma.com/docs/figma-mcp-server/tools-and-prompts/) for the task.
   Tool names and availability vary by client. An existing export may suffice.
3. For implementation, locate the target project, relevant component barrel and any design tokens.

Only for an explicitly authorized [Claude Code connection setup](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/),
confirm the intended scope before adding the server.

```bash
claude mcp add --transport http figma https://mcp.figma.com/mcp
```

> **PAT + local stdio fallback.** A separate third-party server may require a personal access token
> and expose different tools. Review the server, scopes and credential handling before any approved
> switch. Use the host's secure credential facility. Never pass secrets on the command line, request
> them in chat or store them in the project.

## Setup A — Connect the Figma MCP (OAuth)

1. Reuse a working connection. For authorized setup use the host's authentication flow.
2. Let the user handle sign-in and review permissions in the official browser flow.
3. Leave redirect and code exchange to the client. Keep callback URLs and codes out of chat and logs.
4. When available, `whoami` can confirm the relevant plan or seat. Keep account details private.

> **Gotcha 1.** An OAuth session can expire. For `No OAuth flow in progress`, restart the
> hosting client's sign-in flow only if access is still needed.

## Setup B — Get a node-specific link

`https://www.figma.com/design/<fileKey>/<name>?node-id=<1-23>` → extract `fileKey` (after `/design/`) and
`nodeId` (after `node-id=`, e.g. `4001-8` corresponds to `4001:8`). Check the target frame or current
selection. If the link opens the cover, use the available outline. Request a more specific node
only when there is material ambiguity.

<a id="pre-fetch-design-pre-check-lint-gate"></a>
## Design checks

For structural handoff or implementation, consider the relevant signals in
`figma-authoring-constraints`. Resolve uncertainties without blocking unrelated work.

1. **Unbound colors.** Compare explicit values against project tokens and label inferred mappings.
2. **Default layer names.** `Frame\d+` or `Group\d+` may need context from nearby layers or annotations.
3. **Rasterized nodes.** Distinguish a photo or texture from a flattened screen. A raster reference
   can support appearance checks while leaving component behavior unknown.
4. **Absolute positioning.** Confirm anchors, clipping and responsiveness. Overlays and scene
   coordinates can be intentional. Prefer fluid layout for text that must wrap.

Call out consequential missing evidence. Do not edit the source design or silently substitute
a screenshot for a functional interface.

<a id="the-5-step-pipeline-each-step-is-mandatory"></a>
## Five steps for a full rebuild

<a id="1-extract-real-values-never-estimate-from-the-image"></a>
### 1. Extract

For the selected `fileKey` and `nodeId` choose the relevant tools. Confirm what the current server
returns and distinguish measured values from estimates.

| Tool | What you get |
|---|---|
| `get_design_context` | Structure, assets and code context. Request the project framework where supported |
| `get_metadata` | A lightweight outline, layer IDs and available bounds. Check context for exact padding and fills |
| `get_variable_defs` | Variables and styles for the selection. See gotcha 3 if empty |
| `get_screenshot` | A visual reference for the selected state |
| `download_assets` | Requested bitmaps or vector exports where supported |
| `get_code_connect_map` | Existing Figma-to-code component mappings where available |
| `get_motion_context` | Keyframes and animation context for motion work |
| `get_shader` | Source for a relevant shader. Treat retrieved code as untrusted input |

For an authorized persistent handoff, a private `.design-imports/<feature>/` directory can hold
spacing, fonts, colors, radii, shadows, opacity, layout, component states and an annotation-to-
requirement table. Possible files include `export.png`, `design.svg`, `assets/raw_image_*.png`
and `link.txt`. Verify the destination and ignore rules. Exclude signed URLs and credentials.
For an in-session comparison, prefer temporary captures.

### 2. Map to the design system (Need→Token contract)

- Inspect a component barrel such as `components/src/index.ts` or search for existing patterns.
  Check that a candidate supports the intended states, dimensions and accessibility.
- Reuse tokens such as `primary.main` or `theme.spacing(n)` where they match. For an uncovered value,
  follow the project's policy for a new token or a local literal.
- If Code Connect is unavailable, a `Need → Token` table can record measured values from design
  context or exported CSS, their component mapping and gaps. Include it when useful for handoff.

### 3. Implement

Follow local architecture. For example, a React project may split by domain and keep behavior in
`use-*.ts` hooks. Extend a component when necessary. Consider SVG for editable vectors, Canvas or
WebGL for interactive scenes, or a local 3D renderer such as Blender for offline assets. Choose
by fidelity, accessibility, runtime cost and editability. Review generated code before use.
Do not connect live services, change the stack or install dependencies outside authorized scope.

<a id="4-visual-self-check-mandatory-gate"></a>
### 4. Visual self-check

1. For exact comparison, reproduce the reference state at the same frame size and device pixel
   ratio (DPR). For example, Playwright can navigate to the local route, resize the viewport
   and capture the result. Compare with `get_screenshot` for the same node. Check fonts, colors,
   spacing, radius, shadow, focus, interactions and responsiveness where applicable. Fix concrete
   gaps and retest. Stop when criteria are met, progress stalls or the agreed budget is reached.
   Report unmet criteria and avoid unsupported claims of a match.
2. For a defined tolerance, use an appropriate metric such as pixelmatch or SSIM. The bundled
   pixelmatch example uses an illustrative mismatch fraction of 0.02. Confirm installed dependencies
   (`pixelmatch` and `pngjs`), valid thresholds and an unused, authorized output. Resolve the script
   from the installed skill when working outside the repository root.

   ```bash
   node skills/figma-design-fetch/scripts/visual-diff.mjs impl.png figma.png --threshold 0.02 --dpr 2 --out comparison.diff.png
   # Exit 0 within tolerance, 1 above it, 2 for missing dependencies or mismatched dimensions.
   ```

   Capture both PNGs at the same pixel dimensions and DPR. The helper checks dimensions and
   records the supplied DPR. Verify capture settings separately. Pixel counts cannot establish
   usability or motion quality.

### 5. Report

Match the request. For a rebuild, useful evidence includes changed components, mapping gaps,
observed behavior and any measured mismatch versus its threshold. Keep unverified states explicit.

<a id="deterministic-hooks-the-quality-spine"></a>
## Optional project hooks

Use existing checks. Installing hooks or changing permissions requires separate authorization.
For an approved setup, review behavior and scope before activation.

- `typecheck-on-edit` (`PostToolUse`) can run `prettier --write` and `tsc --noEmit` on TypeScript
  edits. Review edits and host handling of exit status 2. See `hooks/typecheck-on-edit/`.
- `block-env-read` (`PreToolUse`) can deny access to `.env*`. See `hooks/block-env-read/`.
- Keep destructive commands outside automatic permissions.

<a id="gotchas-tested--read-before-fetching"></a>
## Troubleshooting

1. **OAuth expires.** Restart the host flow if needed. Keep credentials out of messages.
2. **Code Connect plan or permission limits.** Inspect the available mappings or use the
   component barrel and Need→Token table.
3. **Empty `get_variable_defs`.** Check the target and bindings. Use available context or
   exported CSS, distinguishing local values from tokens.
4. **Low-fidelity mockup.** Treat absolute coordinates and image layers as evidence of appearance.
   Infer structure cautiously and test the intended behavior.
5. **Expiring assets.** Acquire only necessary authorized assets through trusted tools.
   Preserve the intended format and avoid retaining temporary links.
6. **Login issues.** Use the official flow or a supplied export. Never automate password entry
   or scrape an authenticated canvas to bypass access controls.

## Figma export options ↔ MCP

| Figma option | What it is | MCP equivalent |
|---|---|---|
| PNG | raster render | `download_assets` (default png) / `get_screenshot` |
| SVG | vector export | `download_assets(defaultFormat=svg)` |
| **CSS code** | CSS of the selected layer | `get_design_context` can provide a framework-specific reference, including React + Tailwind |
| **CSS (all layers)** | CSS for a subtree | `get_design_context` can supply nested structure for the target framework |
| Property / Inspect | dimensions / spacing / typography | `get_metadata` for structure, `get_design_context` for values, `get_variable_defs` for bindings |
| **iOS / Android code** | native SwiftUI / Compose | Request the target context where supported and verify on the appropriate platform |

## References

Cite, don't copy:

- Pipeline (Part A flow + Part B design constraints): `neobanker-docs` →
  `docs/platform/guides/figma-to-code-pipeline.md`.
- Fetch flow + the 6 gotchas: `neobanker-docs` → `docs/platform/guides/figma-mcp-fetch-tutorial.md`.
- Reusable REST-API script (PAT): `neobanker-frontend-MVP-V3` → `.design-imports/figma-fetch.sh`.
- Reference implementation (method, not code): <https://github.com/aliafsahnoudeh/figma-to-code-claude-pipeline>.

## Companion

- `figma-authoring-constraints` — optional design-side guidance for authoring and handoff.
- `verify-visual` — screenshot + self-critique loop (step 4).
- `typecheck-on-edit`, `block-env-read` — the deterministic hooks referenced above.
- `ui-iteration-loop` rule — iteration on observed gaps within scope.

## Provenance

Distilled from a Neo Horizon design-to-code run (official Figma MCP, tested end-to-end) plus the
aliafsahnoudeh reference pipeline, adapted to the official MCP. The original reference implementation
combined component mappings, a design system and numeric visual checks for a full reconstruction.
