---
name: figma-authoring-constraints
description: "Advise designers on Figma structure for implementation, including tokens, components and layout."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# /figma-authoring-constraints

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use these checks for a requested Figma handoff or authoring review. Choose the parts that
help preserve the intended design, behavior and implementation constraints. A single layout
question can be answered directly. A missing token or unlabeled layer is a clue for review.
Make edits to a design file only within explicit scope.

If the intent is unclear, inspect one representative frame and its variants. Compare the
expected result at two sizes, document remaining ambiguity and expand only where the pattern
repeats. Use existing project conventions. See Figma's
[structure guidance](https://developers.figma.com/docs/figma-mcp-server/structure-figma-file/).

## Master TOC

- [Variables / tokens (1–5)](#variables--tokens-15)
- [Auto layout (6–9)](#auto-layout-69)
- [Components / variants (10–12)](#components--variants-1012)
- [Naming (13–15)](#naming-1315)
- [Dev Mode / Code Connect readiness (16–18)](#dev-mode--code-connect-readiness-1618)
- [Don't use raster placeholders (19–20)](#dont-use-raster-placeholders-1920)
- [How these map to the MCP gotchas](#how-these-map-to-the-mcp-gotchas)
- [Companion](#companion)
- [Provenance](#provenance)

## Variables / tokens (1–5)

1. **Bind reused colors, spacing, radii and font sizes to variables** when the project uses tokens.
   For a one-off value, retain the measured value and its source. `get_variable_defs` can reveal bindings.
   ([Figma](https://developers.figma.com/docs/figma-mcp-server/structure-figma-file/), [variables guide](https://help.figma.com/hc/en-us/articles/15339657135383-Guide-to-variables-in-Figma))
2. **Consider a primitive → semantic mapping when the system needs two tiers.** Primitives hold raw values
   (color ramps / spacing steps). Semantic tokens alias them by UI role (page background / primary action / danger text).
   ([zeroheight](https://zeroheight.com/blog/figma-variables-and-design-tokens-part-one-variable-architecture/))
3. **Name semantic tokens by intent.** For example, `text/subdued` survives a dark mode switch,
   while `text/gray` can become misleading.
4. **Prefer variables over styles for anything tokenizable** (variables carry modes/themes, scoping, and
   code-syntax handoff); reserve styles for what variables can't express — gradients / compound fills / shadows.
   ([Figma](https://help.figma.com/hc/en-us/articles/18490793776023-Update-1-Tokens-variables-and-styles))
5. **Set code syntax on variables** where the client uses code-side token names for handoff.

## Auto layout (6–9)

6. **Use auto layout for responsive flows.** Check padding and wrapping when you resize the frame.
   An intentional overlay, map pin or freeform canvas may need absolute positioning. Document its anchor,
   scaling and clipping behavior. Flexbox, grid and scene coordinates solve different problems.
   ([Figma](https://developers.figma.com/docs/figma-mcp-server/structure-figma-file/), [auto layout guide](https://help.figma.com/hc/en-us/articles/360040451373-Guide-to-auto-layout))
7. **Set padding / gap / direction / alignment in the auto-layout panel, don't hand-nudge** — they map directly
   to `padding` / `gap` / `flex-direction` / alignment.
8. **Use hug vs fill deliberately** (buttons/cards hug = content-sized; sections fill = `flex-grow:1`); don't mix
   fill children under a hug parent.
9. **Nest auto-layout frames where they help express web structure** (header + content each with its own padding/gap).

## Components / variants (10–12)

10. **Componentize repeated patterns** (button / card / input / nav item).
11. **Use variants for states and separate components for distinct purposes.** Organize by named
    properties (Size / State). ([variants](https://help.figma.com/hc/en-us/articles/360056440594-Create-and-use-variants))
12. **Describe relevant states** (default / hover / active / focus / disabled) through variants or annotations.
    Record transitions or keyframes when timing matters.

## Naming (13–15)

13. **Replace default names with intent names**: `Frame1268` / `Group5` → `CardContainer` / `ProductImage` /
    `CTA_Button`.
14. **Match component names to what developers call them in code**, encoding hierarchy with `/`
    (`Button/Primary/Default`). Follow the project's convention.
    ([LogRocket](https://blog.logrocket.com/ux-design/design-to-code-with-figma-mcp/))
15. **Give pages / sections / frames clear, navigable names** — think about how a developer or agent finds this
    frame. ([Dev Mode guide](https://help.figma.com/hc/en-us/articles/15023124644247-Guide-to-Dev-Mode))

## Dev Mode / Code Connect readiness (16–18)

16. **Use Code Connect where available** to link Figma components to code. When access or mappings
    are unavailable, match actual project components or provide a small `Need→Token` table from #2/#13.
17. **Use annotations + dev resources** to convey intent visuals can't (behavior / alignment / responsiveness;
    link to the real component / doc).
18. **Select a small frame for focused work** (one Card or Header). Include parent frames when needed
    to interpret the responsive layout or interactions.
    ([custom rules](https://developers.figma.com/docs/figma-mcp-server/add-custom-rules/))

## Don't use raster placeholders (19–20)

19. **Preserve editable layers for structural handoff.** A flattened mockup can show visual intent,
    but cannot establish component boundaries. Photographs and textures are valid raster assets.
    For reusable designs, provide layers, variables and components. ([LogRocket](https://blog.logrocket.com/ux-design/design-to-code-with-figma-mcp/))
20. **Avoid unnamed / deeply-nested layers mixed with tokens** (the inverse of #13/#2).

## How these map to the MCP gotchas

- **Empty `get_variable_defs`** may mean that a selection has no bound variables. Check scope and
  permissions. Use measured values or project definitions when available (#1–#5).
- **`get_design_context` quality tracks structure.** Auto layout, componentization, semantic names
  and Code Connect can make a component mapping easier to verify.
- **Low-fidelity mockup.** Compare with project conventions. Distinguish inferred behavior from
  measured appearance and request only missing details that materially affect the result (#19).
- **Code Connect access.** Where seat or plan limits apply, the `Need→Token` table and component
  barrel can record an equivalent mapping (#2/#13).

## Companion

- `figma-design-fetch` can inspect a selection or support a requested build. Its design checks
  surface specific uncertainties around #1, #6, #13 and #19.

## Provenance

The Figma-side (Part B) half of the Figma→code pipeline, distilled from Figma's official "structure your file"
guidance + the aliafsahnoudeh reference project. Kept as a standalone designer-facing spec so the design and the
agent-side pipeline evolve together.
