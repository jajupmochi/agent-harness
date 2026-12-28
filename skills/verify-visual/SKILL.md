---
name: verify-visual
description: "Compare a rendered interface with a supplied reference or investigate a visible regression."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# verify-visual

Check the relevant screen in a real render. Use available, authorized capture and inspection
capabilities. If the user supplied a reference, match its viewport and state. For a regression,
reproduce the reported symptom and repeat the same steps after the change.

Inspect the result against the requested behavior. Report the specific difference, evidence and
remaining uncertainty in the requested format. A screenshot alone proves capture. If you cannot
inspect the image, limit conclusions to measured behavior and flag the visual check as pending.

For detailed comparisons or missing browser capabilities, resolve this skill directory to its real
path and consult `../general/verify-visual/SKILL.md` as needed. Keep existing tabs and accounts
unchanged. Never upload private screenshots or install a tool solely to satisfy this workflow.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

For motion or interactive work, try the affected action and check key states in a real
renderer. One still cannot establish timing, hit testing or keyboard access. If the
environment is limited, compare a small reproducible case and identify the gap.

## Choosing evidence
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use the same state and viewport in both captures. Choose evidence based on the available capabilities.

```mermaid
flowchart TD
    START["Reproduce in the target viewport"] --> VIEW{"Can you inspect the rendered image?"}
    VIEW -->|Yes| VISION["Compare layout, contrast and legibility"]
    VIEW -->|No| METRICS{"Comparable reference and metric?"}
    METRICS -->|Yes| DIFF["Measure the difference and its location"]
    METRICS -->|No| LIMIT["Record bounds and leave visual review open"]
    DIFF --> REPORT["Report findings and unverified details"]
    VISION --> REPORT
    LIMIT --> REPORT
```
