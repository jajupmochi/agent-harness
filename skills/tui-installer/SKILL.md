---
name: tui-installer
description: "Plan or install requested terminal tools and configuration after checking existing versions."
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# tui-installer

Overhaul task 8 (installer half). Turns the recommendation in `recommendations/tui-for-agents.md` into a
runnable, **ask-first** installer. Nothing installs unless the user opts in.

## Use

```
bash scripts/install-tui.sh --check    # report what's installed vs missing
bash scripts/install-tui.sh            # dry-run: print the install plan, install NOTHING (default)
bash scripts/install-tui.sh --apply    # install missing tools, asking y/N per tool
```

The recommended stack (see the recommendation doc for why): **zellij** (multiplexer), **claude-squad** (agent
orchestrator, git-worktree isolation), **lazygit** (diff review + staging), **delta** (highlighted diffs).
Tools without a clean apt/cargo package (claude-squad, lazygit on some distros) are marked `MANUAL:` with the
upstream install URL rather than a fabricated command.

## Onboarding behavior (task 8)

Use the existing terminal or Git interface when it already meets the need. For a requested
terminal setup, check the affected tool only or use `--check` for the stack. A missing binary
alone warrants no installation or recurring prompts. For an unresolved gap, check the package
source, platform and version, then preview the plan. Install only authorized tools. Verify the
chosen executable and a small operation, and report any unavailable package separately.
The helper targets Ubuntu and checks presence. It does not compare versions.

## Why dry-run default + fake-install seam

Installing system tools is side-effectful, so the default only *plans*. The detection is testable without
touching the system via `TUI_FAKE_INSTALLED="zellij delta"` (used by `test_install_tui.sh`, 11/11). The actual
package installs are the only non-deterministic part and stay behind `--apply` + a y/N prompt.

Status: v0.1 (check / dry-run plan / apply-with-prompt, tested). Planned: keep the tool table generated from
the recommendation doc, and a "notify when a better tool ships" tie-in with `agent-update-watcher`.
