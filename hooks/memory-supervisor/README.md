# memory-supervisor

> Optional Claude Stop hook that records counts of completed edits.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

## Master TOC

- [Behavior](#behavior)
- [Registration](#registration)
- [Storage](#storage)

## Behavior

The [supervisor](../../skills/memory-flywheel/scripts/supervise.py) is off by default. When enabled,
it examines at most the last 2 MiB of the local transcript. It needs a user turn and successful tool
receipts for `Edit`, `MultiEdit`, `Write` or `NotebookEdit`. It skips incomplete turns, read-only work,
failed operations and repeated Stop events with the same completed calls. A count describes tool
receipts, not a verified code change. It cannot detect changes made through shell commands.

The stored body looks like `Change: Edit=2, Write=1`. Titles and keywords come from fixed labels.
The script never copies conversation text, tool inputs, drafts, reasoning or tool results to memory.
Malformed input produces a short diagnostic on stderr without the underlying payload and leaves
Stop nonblocking. To record a decision, evidence location or next step, use a reviewed
[manual handoff](../../skills/memory-flywheel/SKILL.md#record-a-handoff).

## Registration
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

The [installer](../README.md#how-to-install-a-hook) checks for both `supervise.py` and
`mem.py` under `skills/memory-flywheel/scripts/` in the selected Claude profile.
The [snippet](settings.snippet.json) uses the default profile. Register the hook
only when the user asks for it. Preview the change with
`node bin/deploy-hooks.mjs --hook memory-supervisor --enable-new`. Add `--apply` to register.

Registration alone leaves recording off. Set `AGENT_HARNESS_MEM_SUPERVISE=1` in the host environment
or set `supervise=on` in `supervise.conf` beside the script. An explicit environment value takes
precedence. Set it to `0` to disable future recording without touching prior notes.

## Storage

Under `<project>/.agent/memory/`, the project name selects the directory containing `INDEX.md`
and `rounds/NNNN-round.md`. The sibling `.supervise-state/` stores hashes for deduplication.
Do not publish these directories. Older records remain in place and may contain private material.
The new index suppresses their original prompt-derived titles and keywords. Existing records,
logs and state files are never deleted or migrated.
