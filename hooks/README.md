# Hooks
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Claude Code runs these shell commands on lifecycle events. Registration is optional.

## Master TOC

- [How to install a hook](#how-to-install-a-hook)
- [Hook index](#hook-index)
- [Adding a new hook](#adding-a-new-hook)

## How to install a hook
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

From the repository root, preview one recipe for the current user's profile.

```bash
node bin/deploy-hooks.mjs --hook block-env-read --enable-new
```

Review the target and event, then repeat with `--apply` if wanted. The default and
`--dry-run` only preview changes. `--apply` by itself fills missing scripts for
registered commands. To add registrations, pass both `--enable-new` and one
`--hook NAME`. Conflicting flags and unknown options are errors.

The target is `$CLAUDE_CONFIG_DIR` when set to an absolute directory, otherwise
`$HOME/.claude`. Scripts go under `hooks/<name>/`. The two inline recipes need
no script files. Memory supervision requires the separate skill. Review and
ledger still use default profile state, so the installer refuses to activate
either under a different root.

The installer checks for links in destination paths and refuses to overwrite
different scripts. Compare and back up your local versions before reconciling
them manually. Existing registrations keep their matchers, timeouts and options.
Commands pointing into an existing checkout remain managed there. The installer
backs up an existing `settings.json` beside it before adding registrations.
Verify the result in Claude Code’s `/hooks` and exercise the selected event.
To roll back, compare the backup with current settings and remove only the new
registrations. Leave other handlers and their data in place.

For a project installation, review the recipe's `settings.snippet.json`, check every
script path and append the desired handlers to the corresponding event arrays in
`.claude/settings.json`. Replacing an entire array can remove unrelated handlers.
Avoid registering the same event and command at both project and user scope.

## Hook index
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

8 hooks, matching `inventory.hooks` in [`adapters/manifest.source.json`](../adapters/manifest.source.json).

| Hook | Event | Matcher | Context | Why |
|---|---|---|---|---|
| [`ruff-format-on-edit`](ruff-format-on-edit/README.md) | `PostToolUse` | `Write\|Edit` | research-pkg / any Python project | Auto-format Python files after Claude edits them |
| [`jq-validate-json`](jq-validate-json/README.md) | `PostToolUse` | `Write\|Edit` | static-site (i18n) / any JSON-config project | Block next tool call if Claude wrote invalid JSON to selected paths |
| [`typecheck-on-edit`](typecheck-on-edit/README.md) | `PostToolUse` | `Write\|Edit` | frontend / any TypeScript project | After a `.ts(x)` edit: `prettier --write` then `tsc --noEmit`; type errors **exit 2** and block the turn. Ships `typecheck.sh` + tests |
| [`block-env-read`](block-env-read/README.md) | `PreToolUse` | `Read` | any repo carrying secrets | Deny reading `.env` / `.env.*` / `*.env` so secrets stay out of the transcript (exit 2). Ships `block-env.sh` + tests |
| [`ssh-guard`](ssh-guard/README.md) | `PreToolUse` | `Bash` | any project with SSH access to hosts | Block SSH username-probing — a 2nd distinct `user@host` in a short burst — the pattern that trips fail2ban and IP-bans you (and your human, via the shared egress IP). Same-user retries pass. Exit 2. Ships `ssh-guard.sh` + 13 tests |
| [`review-gate`](review-gate/README.md) | `UserPromptSubmit`, `PostToolUse`, `Stop`, `PreToolUse` | `Write\|Edit`, `Bash` | code changes | Track edited paths, run local checks and enforce publishing controls. Extra review rounds are optional. |
| [`task-ledger`](task-ledger/README.md) | Stop + UserPromptSubmit | — | active round | Check evidence for the owning session. Record only explicit short summaries. |
| [`memory-supervisor`](memory-supervisor/README.md) | `Stop` | — | optional project memory | Disabled by default. When enabled, counts successful editing operations and skips turns with no edits. |

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
The separate [Claude Stop override](needs-user-stop/README.md) is intentionally excluded from bulk deployment. Its stop decision can preempt other checks. Keep it disabled wherever review is mandatory.

## Adding a new hook
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

See [`docs/CONTRIBUTING.md`](../docs/CONTRIBUTING.md) §"Adding a hook". Each hook lives under `hooks/<kebab-name>/` with:

- `README.md` — what it does, which event/matcher, install steps, gotchas, variants
- `settings.snippet.json` — event groups and handlers to review before registration
- `verify.sh` (optional) — script to test the hook manually

Test the command with synthetic event data in a disposable profile. Verify
the intended exit code, output and side effects. Add the snippet and a
regression case for its installation, then check the registered handler
with a sample event in that profile.
