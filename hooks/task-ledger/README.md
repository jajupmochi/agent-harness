# task-ledger

> One markdown document per round of work, enforced by a Stop hook that refuses to end the round while anything in it is unfinished.

## Master TOC

- [The problem](#the-problem)
- [How it works](#how-it-works)
- [The document](#the-document)
- [Commands](#commands)
- [Install](#install)
- [Per agent and per model](#per-agent-and-per-model)
- [Composing with review-gate](#composing-with-review-gate)
- [Tests](#tests)

## The problem

Three failures show up on any round with more than about ten sub-tasks, and none of them is fixable by
telling the model to be more careful, because the failure *is* the model's memory.

1. **Drift.** By task nine the agent has lost the shape of tasks one through four. It reports the round
   done having settled six of twelve.
2. **Mid-round requirements evaporate.** The user adds a requirement in passing at turn 30. At turn 60 it
   is far outside the working context and nothing on disk remembers it was ever said.
3. **Sub-agent handoffs lose detail.** The dispatching agent retypes the task from memory, and the user's
   original wording and the acceptance bar are the first things dropped.

## How it works

State lives in a file, and a hook checks the file. The agent's recollection is never what decides whether
a round is finished.

| Piece | Event | What it does |
|---|---|---|
| `scripts/capture.sh` | `UserPromptSubmit` | Accepts only an explicit, short, sanitized `ledger: summary` or `记账： summary` during an open round. Normal prompts cause no ledger writes. |
| `scripts/gate.sh` | `Stop` | Runs `ledger.py check`. While any task is open, any task is marked done without evidence, or any inbox item is untriaged, it returns `{"decision":"block"}` and the round continues. |
| `scripts/ledger.py` | CLI | Reads and writes the document. Also generates sub-agent briefs, so a handoff is generated rather than remembered. |

Three properties are deliberate:

- **The markdown file is the single source of truth.** No sidecar JSON, so nothing can drift out of sync,
  and a human editing the file by hand is a supported path.
- **A ledger that fails to parse fails CLOSED.** An unreadable ledger blocks with the parse error. The
  alternative — reading a corrupt file as an empty, trivially complete round — is the one outcome that
  would defeat the entire tool.
- **A missing dependency fails OPEN.** No `jq`, no `python3`, no ledger: the hook exits silently. Broken
  infrastructure must never wedge a session.

`done` requires `--evidence`, and `block` and `drop` require `--reason`. There is no path that closes a
task on an assertion alone, and there is always an honest way out that records why.

## The document

Lives at `.agent/ledger/<round-id>.md`, with `.agent/ledger/ACTIVE` naming the current round.

```markdown
# Round: Harness meta optimization

<!-- task-ledger: v1 -->

> **7/12 settled** · 2 doing · 3 todo · 1 inbox untriaged

## Meta
| field | value |
|---|---|
| round-id | 2026-07-18-harness-meta-optimization |

## Inbox
- [ ] `I1` 2026-07-18T17:02:11Z — also make the docs bilingual

## Tasks
### `T3` Bilingual docs
- **status**: `todo`
- **acceptance**: both README.md and README.zh.md exist and cross-link
- **evidence**: —
- **verbatim**:
  > also make the docs bilingual
```

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Only include wording explicitly approved for sharing in `--verbatim`. Keep private drafts, credentials and chat transcripts out of the ledger. A prefix filter cannot detect every sensitive value. Store a minimal decision, evidence location and next action instead. The nearest repository boundary wins over an enclosing ledger.

When explicitly supplied, `verbatim` is the requirement of record. It is what `ledger.py brief` hands a sub-agent, and where the
brief and a paraphrase disagree, the verbatim text wins.

## Commands
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

When [Claude Code provides a session ID](https://code.claude.com/docs/en/env-vars),
`open` binds the round to that session. Other callers can supply `TL_SESSION_ID`
in their process environment. The ID must match the host hook event. Only its
SHA-256 digest enters the document and retry file name. This is routing metadata,
not an access control mechanism. Do not use a credential as the session ID.

The project has one active pointer. Resume the owning session to finish or close
its round before starting a different one. Another session cannot replace the
pointer, append an inbox item or inherit that round's Stop checks. Legacy rounds
and manual rounds opened without an ID stay project wide. The independent code
review gate still applies.

```bash
L=~/.claude/hooks/task-ledger/ledger.py

python3 $L open --title "Harness overhaul" --task "Wire the gate|it blocks on open work"
python3 $L add --title "Docs" --acceptance "README renders" --verbatim "写个用户文档" --detail "..."
python3 $L start T2
python3 $L done  T2 --evidence "python3 test_ledger.py -> 16 passed"
python3 $L block T5 --reason "waiting on the org's Actions billing"
python3 $L drop  T7 --reason "superseded by T3"

python3 $L triage I1 --new "Bilingual docs|both files exist"   # or --into T3, or --drop "why"

python3 $L status            # one line
python3 $L status --json     # machine readable
python3 $L check             # exit 2 while anything is unfinished
python3 $L view --compact    # what to hold in context on a long round
python3 $L brief T3          # a complete sub-agent prompt for one task
python3 $L close
```

## Install
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Preview the default Claude profile with
`node bin/deploy-hooks.mjs --hook task-ledger --enable-new` from the repository
root. Follow the [installation steps](../README.md#how-to-install-a-hook) to
apply and check both events. The ledger reads its global configuration from
the default profile, so the installer refuses a custom root.

Optionally copy
`task-ledger.conf.example` to `~/.claude/hooks/task-ledger/task-ledger.conf` and
`profiles.example.json` to a project's `.agent/ledger/profiles.json`.

The gate only acts when a round is open, so installing it does not change ordinary turns.

## Per agent and per model

`profiles.example.json` controls how much ledger a given agent or model tier gets, and which sections
survive into a sub-agent brief. It is data, so supporting a new agent or a newly released model is an edit
to that file rather than a code change — which is what lets this keep pace as agents and models change.

`brief_includes` is ordered by what to drop first. `verbatim` and `acceptance` should survive every
budget: they are the user's own words and the bar for being finished. `detail` and `siblings` go first
when context is tight.

The Stop adapter here emits the Claude Code hook schema. The Codex installer
does not register this ledger hook.

## Composing with review-gate

Both register a `Stop` hook and both follow the same contract, so they compose: empty stdout allows the
stop, and either one can block. `review-gate` asks whether the code was reviewed; `task-ledger` asks
whether the round is finished. They answer different questions and neither supersedes the other.

## Tests

```bash
python3 scripts/test_ledger.py   # parsing, transitions, project boundaries and profiles
bash    scripts/test_hooks.sh    # Stop decisions, explicit capture, session isolation and retry guard
```
