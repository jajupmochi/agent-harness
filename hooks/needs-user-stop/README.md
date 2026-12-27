<!-- AI-Provenance: tool=Claude Code; model=claude-opus-5-5; effort=unknown; date=2026-11-29 -->
# needs-user-stop

> Stop hook. Ends the turn when the agent still needs the person, or is waiting on background work or a schedule, after a Stop hook already sent it back once.

## Why

`/goal` registers a session Stop hook (a prompt hook) that blocks stopping until its condition holds, and tells the agent not to pause to ask the user. When the condition depends on something only the person can supply (an image they will make, a decision they deferred), the agent ends with `[END:NEEDS_USER]`, the goal hook blocks, the agent says the same thing again, and the session loops until the person types `/goal clear`. The same loop happens with any blocking Stop hook whose condition the agent cannot meet alone.

<!-- AI-Provenance: tool=Claude Code 2.1.303; model=claude-opus-5-5; effort=unknown; date=2026-11-30 -->
It also happens while the agent waits (`[END:WAIT]`): on 30 November 2026 a goal sent the agent back more than ten times while it waited for a check scheduled two hours ahead at the person's request. A waiting turn is woken by the background task's notification or the schedule, never by the goal, so the goal's bounce only repeats the same wait.

## What it does

| Turn ends with | `stop_hook_active` | Result |
|---|---|---|
| `[END:NEEDS_USER]` | `true` (a Stop hook already sent the agent back) | prints `{"continue": false, "stopReason": ...}`; Claude Code ends the turn and waits for the person, over any other hook's block |
| `[END:NEEDS_USER]` | `false` (first time) | nothing; a goal still gets one chance to send the agent back to work |
| `[END:WAIT]` | `true` | prints `{"continue": false, ...}`; the turn ends and the background task or schedule wakes the agent later |
| `[END:WAIT]` | `false` (first time) | nothing; a goal can still send the agent to work it could do meanwhile |
| anything else | any | nothing |

The marker must be the last thing in the last main thread assistant text; a marker quoted mid text, inside a tool call, or from a subagent does not count. The transcript is read backwards from its end (a long session's file can be hundreds of MB). Any input or read error does nothing and says why on stderr, so the hook can never block a turn by failing.

The goal itself stays set; the person replies to continue, or runs `/goal clear`.

## Install

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
- **Claude only.** This optional hook can take priority over other Stop checks. Keep it off where it could bypass a mandatory review. The shared source does not add a plugin hook registration. Preserve any existing Claude registration separately. Do not include a Claude `hooks/hooks.json` in a Codex plugin, which can discover that path too.
- **In one project only:** merge `settings.snippet.json` into `.claude/settings.json` (see `hooks/README.md`).

Disable for a session with `AGENT_HARNESS_NEEDS_USER_STOP=off`.

## Test

```bash
node --test hooks/needs-user-stop/needs-user-stop.test.mjs
```

The cases run the real hook with JSON on stdin, cover both markers, including a 20 000 line transcript and a tool call that merely mentions the marker (found on a real transcript).
