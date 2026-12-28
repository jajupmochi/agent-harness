---
name: claude-desktop-sessions
description: "Diagnose Claude CLI sessions missing in Desktop. Migrate session indexes only on explicit request."
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# claude-desktop-sessions

Surface terminal-CLI Claude Code sessions in the **Claude Desktop** app's **Code** tab, and hand a
running session off to Desktop. Reaching it from a phone requires separately enabled Remote Control.

Check the actual host version and built-in session list first. A missing entry alone does
not authorize reading transcripts, registering sessions, changing providers or enabling remote
access. For a requested migration, inspect the authorized registry and preview a specific ID.
Validate that the registry gained exactly the expected ID and that repeating the preview adds
nothing. Do not terminate a live session or restart another app without authorization.

## Why the sessions are missing (the root cause)

In the tested Linux build, Desktop and the CLI kept **separate session lists** but **shared one transcript store**. The official
docs say it plainly: coming from the CLI, "each maintains separate session history" while sharing
configuration and `CLAUDE.md`. In that configuration a session started in the terminal could be absent from Desktop,
even though Desktop could read its transcript.

Two facts, both verified against Desktop 1.24012.0 (bundled Claude Code 2.1.215) on Linux:

1. **Shared transcript store.** Both write `~/.claude/projects/<encoded-cwd>/<cliSessionId>.jsonl`.
   Desktop's bundle joins `claudeConfigDir` (default `~/.claude`) with `projects` and names files
   `${cliSessionId}.jsonl` — identical to the CLI. So the transcript never needs to move.
2. **Separate sidebar registry.** Desktop's Code sidebar is driven by one small JSON file per
   session at `~/.config/Claude/claude-code-sessions/<accountId>/<workspaceId>/local_<uuid>.json`.
   That file is the only thing the CLI does not create — this skill creates it.

In the inspected build the in-session `/desktop` command was disabled by a gate returning
`false`. Prefer a supported native handoff when available. Check the schema again before using
the registry approach on a different version.

The encoded-cwd directory name is the cwd with every non-`[a-zA-Z0-9]` character replaced by `-`
(e.g. `/volumes/example/New Volume1/projects/2026.04.29_agent_rules` →
`-volumes-example-New-Volume1-projects-2026-04-29-agent-rules`). The tool reads the real cwd from inside
the transcript rather than trying to reverse this lossy encoding.

## The tool

`scripts/migrate.py` — dry-run by default, writes only with `--apply`. It never changes a transcript. It reads transcript metadata and only adds registry files. Any rollback must verify and remove only the newly created records with authorization.

```bash
MIG="./scripts/migrate.py"                  # from the resolved skill directory, set session_id after review

python3 "$MIG" --list                    # numbered table of registerable sessions (writes nothing)
python3 "$MIG" --pick 1,3,5              # preview only, verify IDs first
python3 "$MIG" --pick 1-4,7 --expect-ids a,b,c,d,e --apply   # substitute exact IDs, in row order
python3 "$MIG" --session "$session_id" --title "My label" --apply   # one exact session, custom title
python3 "$MIG" --apply                   # register ALL registerable sessions (use --max-mb to cap size)
```

`--list` orders conversations newest first. If a session appears, disappears or lacks a
timestamp, row numbers can change. Use `--session` or supply `--expect-ids` with `--pick`
for automation. Bare `--apply` covers every eligible session and requires that full scope.
The CLI uses a neutral title unless you supply `--title`. It omits model, effort and permission
overrides. The output contains private paths and IDs, so keep it local.

### What it refuses to do, and why

- **Deleted sessions stay deleted.** Deleting a session in Desktop writes a `deleted_<id>`
  tombstone; the tool skips tombstoned ids so a batch run never resurrects them. (Deleting a session
  in Desktop does *not* delete its transcript — verified.)
- **`/tmp` scratch sessions are filtered out.** A cwd of `/tmp` or under it (where throwaway sessions
  accumulate — over a thousand on this machine) is skipped.
- **Already-registered and orphaned sessions are skipped** — no duplicate sidebar rows, and a session
  whose cwd no longer exists is left out.
- **Live-session checks are best effort.** The detector checks same-user Claude processes and may miss wrappers, inaccessible processes and late starts. Confirm independently before handoff. If a session is running in a CLI right now
  (`--list`/output marks it `[RUNNING NOW]` and warns on stderr), you must **exit that CLI before
  opening the session in Desktop**. Two processes appending to one transcript corrupts it — the worst
  outcome this tool can cause.

## Handing a running session to Desktop (the safe order)

1. Register only the requested ID with `python3 "$MIG" --session "$session_id" --title "…" --apply`.
2. With approval, fully quit and reopen Desktop if this version reads the registry only at startup.
3. **Exit the CLI** running that session; confirm no `claude` process is still on it.
4. Open the session in Desktop's Code tab. Its history loads from the shared transcript.

Order matters: the CLI must exit before the session is opened in Desktop (step 3 before step 4).

## Remote Control (reaching it from the phone)

Remote Control needs separate authorization. The following settings affected all sessions in the observed build. Recheck current support before changing them.

- Set `remoteControlAtStartup: true` in `~/.claude/settings.json` (or run `/config` →
  *Enable Remote Control for all sessions*), **and**
- In the Desktop app, enable **Settings → Claude Code → Enable remote control by default**. The
  settings-file flag alone did not make Desktop-hosted sessions connect; the Desktop toggle was
  required. Once both are on, the session shows in the Claude mobile app's Code list.

A custom `ANTHROPIC_BASE_URL` can prevent Remote Control. Preserve the user’s endpoint and report the limitation.

## Does the session archiver cover Desktop sessions?

Yes, automatically, and for the same reason the migration works: the archiver
(`claude-session-archiver` / worknroll `daily archive`) globs `~/.claude/projects/*/*.jsonl`, which
is exactly where Desktop-hosted Code sessions write. No change is needed for Desktop coverage —
verified that the glob matches a live Desktop session's transcript and that the daily
`wd-archive.timer` picks it up. (Cowork VM sessions are a separate store and out of scope here.)

## Caveats

- **Undocumented schema.** The registry record shape was read off a sample Desktop itself produced. A
  Desktop upgrade may change it; if a migrated session stops opening, re-run after re-reading one
  freshly-created record.
- **Restart required.** New records appear only after Desktop restarts.
- **Huge transcripts are slow to resume.** Desktop opens a session by spawning `claude --resume`;
  a multi-hundred-MB transcript can be slow or memory-heavy. Use `--max-mb` to cap a batch. A 95 MB
  session was verified to open fine; the largest here are ~200 MB.
- **`model`/`effort` are intentionally omitted** from the record, so a migrated session keeps
  whatever model the CLI would pick rather than being silently re-pointed.

## Tests

`scripts/test_migrate.py` — 18 cases including a conditional live-session check, run `python3 scripts/test_migrate.py`. Two are regressions
that lock out real bugs found while building this: a `/tmp` filter that let a bare `/tmp` cwd through,
and a UTC-vs-local timestamp skew. The timestamp test runs under a non-UTC timezone on purpose,
because the bug is invisible under `TZ=UTC`.
