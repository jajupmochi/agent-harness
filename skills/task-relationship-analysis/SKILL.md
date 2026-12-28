---
name: task-relationship-analysis
description: "Resolve conflicts, shared dependencies or ordering across coupled tasks. Skip independent edits."
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# task-relationship-analysis

Use this when one change affects another's inputs, permissions, acceptance criteria or order.
Handle independent edits directly, regardless of how many there are.

1. Identify the shared file, interface, resource or decision. Separate work with no dependency.
2. Reuse common work where the requirements agree. Resolve conflicting writes before parallel work.
   Order each dependency and its check before the task that needs it. Flag a cycle or a choice that
   needs the user only if it prevents a safe next step.
3. Keep the ordering in the existing plan. Add a separate artifact only when requested or needed
   for an authorized handoff. Preserve the user's scope and approval boundaries.

If the order is unclear, trace one producer to its consumer and name the check that
unblocks it. Verify the order against the real interface before expanding the comparison.
For a sparse graph, work from those edges directly.

A schema change and a reader update may need a compatibility test before switching formats.
Three unrelated typo fixes need no coordination table.

## Optional full comparison

For a requested matrix or many overlapping dependencies, consider the cost of `n(n−1)/2` pairs. Resolve this skill's real directory
and run `scripts/scaffold.py` with Python 3. Supply short, non-sensitive task labels on stdin,
one per line. It prints each unordered pair once. Check the suggested categories for shared work
(SYN), conflict (CONF), ordering (SEQ) and independence (INDEP). Record the direction of each
dependency. The tool enumerates pairs. You still need to decide which constraints apply.
