# Review code changes
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

After the first code edit, the adapter asks for review **within the current
turn**. It calls for checks of logic, security, scope, side effects, documentation,
tests and evidence. A patch-only or translation-only response keeps that format.
The local Stop hook runs the shared checks, including Ruff and ShellCheck where
installed. A reminder or a clean linter result cannot prove that a person or
model completed a review.

## Codex
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Install all three registrations in the root [hooks file](../../hooks.json)
through the Codex installer. Review new or changed hook definitions in
`/hooks`. An older Stop-only installation has no information about who edited
the files and therefore cannot attribute changes to this turn.

| Event | Scope | Result |
|---|---|---|
| PreToolUse | Bash | Skip common read commands. For potential writes in Git, capture metadata for pending code changes. |
| PostToolUse | Bash, apply_patch, Edit, Write | Compare matching shell snapshots or extract explicit edit paths. Return one fixed review reminder through additionalContext. |
| Stop | Same session and turn | Run the local checks on recorded files. Report lint failures or relevant Git risks through systemMessage. Consume the records. |

An unrelated dirty tree, an earlier nonconventional commit or a protected branch
alone never starts a review. Once a code change is attributed, the adapter checks
for uncommitted edits, protected branches, commit naming and commit subjects
mentioning destructive operations. These are warnings. A commit subject by itself
cannot establish that an operation occurred. Warning visibility depends on the host.

The adapter never passes project text or tool output to a continuation. On
[Codex Stop](https://learn.chatgpt.com/docs/hooks#stop), a blocking decision
would create a new prompt. A forced stop would override other hooks. This
adapter uses neither. It leaves other hooks and tool results intact.

Explicit edits work outside Git. Bash detection compares Git-visible paths and
file metadata before and after the tool. Concurrent writes during that interval
can be included. Ignored files, shell edits outside Git, tools without matching
events and changes committed entirely within a single shell call can escape
detection. Review such changes directly. Symlinks and names containing line
breaks are excluded from the line-oriented linter input.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
Each shell snapshot checks shared parent directories once and skips symbolic
links. The next snapshot checks them again. Git status has up to four seconds
within the eight-second shell event. An incomplete scan cannot establish which
files changed. Inspect the affected command's edits manually if it times out.
At Stop, a Git status failure is reported alongside any local lint findings.

## Claude Code
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
Preview `node bin/deploy-hooks.mjs --hook review-gate --enable-new` from the
repository root. The publishing checks read policy from the default Claude
profile, so a custom root is refused. Follow the
[installation steps](../README.md#how-to-install-a-hook) and inspect the four
events in [settings.snippet.json](settings.snippet.json).

UserPromptSubmit clears pending records after an interrupted turn.
PostToolUse tracks the current session's Write and Edit paths in the working
directory. Shell writes and external paths need separate review.

The default `stop_mode=local` finishes without another model call. Local lint
failures produce a warning. Existing explicit settings in
[review-gate.conf](review-gate.conf.example) still apply. Both `block` and
`feedback` request one extra review when the first Stop follows a code change.
Both can cost tokens, including [Stop feedback](https://code.claude.com/docs/en/hooks#stop-decision-control).
Neither requests another pass if `stop_hook_active` is set.

The experimental [strict agent hook](strict.snippet.json) is a separate opt-in
that invokes a model at every Stop. Keep it disabled unless that cost is wanted.
The default shell checks do not install or enable it.

PreToolUse for Bash continues to enforce the [publishing rules](scripts/precommit.sh).
Local commits are allowed unless `block_commit=1`. Publishing still requires
the existing authorization and project allowlist or the explicit one-use approval.
The Stop settings cannot grant that permission.

## State and verification
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

The adapters use a private `harness-review-v2` directory under `CODEX_HOME` or
`CLAUDE_CONFIG_DIR` (by default `~/.codex` and `~/.claude`). They do not migrate
or change permissions on the old `review-state` directory. Records use hashed
identifiers and contain only local paths or metadata, never prompts or transcripts.
Stop consumes pending edits. Codex prunes abandoned records on later writes.
Claude also discards pending records when the next user prompt begins.

The shared core accepts `RG_REVIEW_FORMAT=legacy` for direct callers that need
the longer report. Presentation never takes priority over the user's exact
output. The event adapters use fixed context and keep raw diagnostics local.

Run from the repository root with Bash, Git, jq and Python 3.9 or newer.

~~~bash
bash scripts/test_codex_review_gate.sh
bash hooks/review-gate/scripts/test_core.sh
bash hooks/review-gate/scripts/test_precommit.sh
npm run test:opencode-review
~~~

The optional command below runs the installed Codex CLI with an empty disposable
profile and a loopback Responses fixture. It trusts only the three review
registrations in that temporary profile. It checks real tool execution and
context delivery for a question, Bash and apply_patch. The fixture does not
measure model judgment or whether a particular UI displays every warning.

~~~bash
python3 -I hooks/review-gate/scripts/test_codex_runtime.py
~~~
