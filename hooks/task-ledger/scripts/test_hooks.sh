#!/usr/bin/env bash
# Tests for the task-ledger hook shims. Run: bash test_hooks.sh
#
# ledger.py has its own test suite; this one covers the shell layer that actually does the enforcing —
# the Stop gate's decision JSON and the UserPromptSubmit capture. An untested shim is where hard
# enforcement silently stops enforcing, so every case here drives the real script with a real payload.
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GATE="$HERE/gate.sh"
CAPTURE="$HERE/capture.sh"
LEDGER="$HERE/ledger.py"

command -v jq >/dev/null 2>&1 || { echo "SKIP: jq not installed"; exit 0; }

n=0
ok() { n=$((n + 1)); echo "  ok: $1"; }
fail() { echo "  FAIL: $1"; echo "       $2"; exit 1; }

# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Existing tests cover legacy, project-wide rounds even when run from an agent.
unset TL_SESSION_ID CLAUDE_CODE_SESSION_ID CODEX_THREAD_ID
ROOT="$(mktemp -d)"
export TL_STATE_DIR="$ROOT/state"
mkdir -p "$ROOT/proj/.agent/ledger"
PROJ="$ROOT/proj"
trap 'rm -rf "$ROOT"' EXIT

payload() { jq -nc --arg cwd "$PROJ" --arg sid "$1" --arg p "${2:-}" \
  '{cwd:$cwd, session_id:$sid, prompt:$p}'; }

led() { (cd "$PROJ" && python3 "$LEDGER" "$@"); }

# 1. No active round: the gate must stay out of the way entirely.
out="$(payload s1 | bash "$GATE")"; rc=$?
[ "$rc" -eq 0 ] && [ -z "$out" ] || fail "no round should allow silently" "rc=$rc out=$out"
ok "gate: no active round -> empty output, exit 0"

# 2. An open task must produce a real block decision naming the task.
led open --title "Hook test" --task "Wire the gate|it blocks" >/dev/null
out="$(payload s1 | bash "$GATE")"
[ "$(printf '%s' "$out" | jq -r '.decision')" = "block" ] || fail "open task must block" "$out"
printf '%s' "$out" | jq -r '.reason' | grep -q "T1" || fail "block reason must name T1" "$out"
printf '%s' "$out" | jq -r '.reason' | grep -q "ROUND NOT COMPLETE" || fail "missing headline" "$out"
ok "gate: an open task returns {decision:block} naming the task"

# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# A legacy host can omit the session identifier. The old project-wide
# enforcement still applies when there is a real, known working directory.
out="$(jq -nc --arg cwd "$PROJ" '{cwd:$cwd}' | bash "$GATE")"
[ "$(jq -r .decision <<<"$out")" = block ] || fail "legacy round without session id bypassed" "$out"
ok "legacy Stop without session ID still checks the active project"

# 3. A settled round is allowed through.
led done T1 --evidence "bash test_hooks.sh passes" >/dev/null
out="$(payload s1 | bash "$GATE")"; rc=$?
[ "$rc" -eq 0 ] && [ -z "$out" ] || fail "settled round should pass" "rc=$rc out=$out"
ok "gate: every task settled -> allowed"

# 4. An untriaged mid-round requirement blocks on its own.
led inbox --text "also handle the empty state" >/dev/null
out="$(payload s1 | bash "$GATE")"
[ "$(printf '%s' "$out" | jq -r '.decision')" = "block" ] || fail "untriaged inbox must block" "$out"
printf '%s' "$out" | jq -r '.reason' | grep -q "untriaged inbox" || fail "reason must say why" "$out"
ok "gate: an untriaged inbox item blocks on its own"
led triage I1 --drop "covered by T1" >/dev/null

# 5. A corrupt ledger fails CLOSED. This is the case where failing open would hide unfinished work.
doc="$PROJ/.agent/ledger/$(cat "$PROJ/.agent/ledger/ACTIVE")"
cp "$doc" "$ROOT/doc.bak"
printf '# Round: tampered\n\nmarker removed\n' > "$doc"
out="$(payload s1 | bash "$GATE")"
[ "$(printf '%s' "$out" | jq -r '.decision')" = "block" ] || fail "corrupt ledger must fail closed" "$out"
printf '%s' "$out" | jq -r '.reason' | grep -qi "could not be read" || fail "must explain" "$out"
cp "$ROOT/doc.bak" "$doc"
ok "gate: an unreadable ledger fails CLOSED, not open"

# 6. enabled=0 turns the gate off without uninstalling it.
led add --title "Reopen it" --acceptance "x" >/dev/null
printf 'enabled=0\n' > "$PROJ/.agent/ledger/task-ledger.conf"
out="$(payload s1 | bash "$GATE")"; rc=$?
[ "$rc" -eq 0 ] && [ -z "$out" ] || fail "enabled=0 should disable" "rc=$rc out=$out"
rm -f "$PROJ/.agent/ledger/task-ledger.conf"
ok "gate: enabled=0 disables enforcement"

# 7. Loop guard: repeated blocks degrade to a warning rather than wedging the session forever.
printf 'max_rounds=2\n' > "$PROJ/.agent/ledger/task-ledger.conf"
for i in 1 2; do payload s9 | bash "$GATE" >/dev/null; done
out="$(payload s9 | bash "$GATE")"; rc=$?
[ "$rc" -eq 0 ] || fail "loop guard should exit 0" "rc=$rc"
[ "$(printf '%s' "$out" | jq -r '.hookSpecificOutput.hookEventName')" = "Stop" ] \
  || fail "loop guard should emit additionalContext" "$out"
printf '%s' "$out" | jq -r '.hookSpecificOutput.additionalContext' | grep -q "NOT complete" \
  || fail "loop guard must still say the round is unfinished" "$out"
rm -f "$PROJ/.agent/ledger/task-ledger.conf"
ok "gate: loop guard degrades to a warning that still reports the round unfinished"

# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Ordinary messages, private drafts, slash commands and malformed paths never enter shared history.
before="$(led status --json | jq '.inbox | length')"
for prompt in "please also add a dark mode toggle" "/compact" "/loop SECRET_SYNTHETIC" $'first\nPRIVATE_DRAFT' "ledger: password=PRIVATE_DRAFT"; do
  out="$(payload s1 "$prompt" | bash "$CAPTURE")"; rc=$?
  [ "$rc" -eq 0 ] && [ -z "$out" ] || fail "capture must never block" "rc=$rc"
done
[ "$(led status --json | jq '.inbox | length')" -eq "$before" ] || fail "raw input persisted" ""
ok "ordinary requests and drafts stay out of the ledger"
out="$(payload s1 "ledger: add dark mode" | bash "$CAPTURE")"
[ -z "$out" ] && [ "$(led status --json | jq -r '.inbox[-1].text')" = 'add dark mode' ] || fail "missing concise explicit item" ""
ok "one explicit summary lands in the active inbox"
for prompt in $'ledger: first\nPRIVATE_DRAFT' 'ledger: token=SECRET_SYNTHETIC' "ledger: $(printf 'x%.0s' {1..300})" 'ledger: -----BEGIN PRIVATE KEY-----' 'ledger: --help'; do
  payload s1 "$prompt" | bash "$CAPTURE"
done
[ "$(led status --json | jq '.inbox | length')" -eq "$((before+1))" ] || fail "invalid or sensitive explicit text retained" ""
ok "credentials, flags and multiline or oversized material are not captured"

# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# An external ACTIVE file cannot be used to read or update an unrelated project.
active="$PROJ/.agent/ledger/ACTIVE"
original="$(cat "$active")"
cp "$PROJ/.agent/ledger/$original" "$ROOT/outside.md"
printf '%s\n' "$ROOT/outside.md" > "$active"
led check >/dev/null 2>&1; rc=$?
[ "$rc" -eq 1 ] || fail "escaped pointer must fail closed" "rc=$rc"
printf '%s\n' "$original" > "$active"
ok "ledger: reject an external pointer"
# 11. With no round open, capture is a silent no-op rather than an error.
led close --force >/dev/null
out="$(payload s1 "ledger: synthetic summary" | bash "$CAPTURE")"; rc=$?
[ "$rc" -eq 0 ] && [ -z "$out" ] || fail "capture with no round must no-op" "rc=$rc out=$out"
ok "capture: no active round -> silent no-op"

# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# A new Claude round belongs to its host session. An unrelated short question
# must not write a loop counter, expose an open task or append a summary.
owner="fixture-owner-492001"
other="fixture-other-492002"
CLAUDE_CODE_SESSION_ID="$owner" led open --title "Scoped" --task 'private task|ready' >/dev/null || fail "open scoped round" ""
scoped="$PROJ/.agent/ledger/$(cat "$active")"
cp "$scoped" "$ROOT/scoped.bak"
export TL_STATE_DIR="$ROOT/new-state"
out="$(payload "$other" 'Explain git status.' | bash "$GATE")"
[ -z "$out" ] && [ ! -e "$TL_STATE_DIR" ] || fail "foreign Stop must be silent and write nothing" "$out"
payload "$other" 'ledger: foreign note' | bash "$CAPTURE"
jq -nc --arg cwd "$PROJ" '{cwd:$cwd, prompt:"ledger: unowned note"}' | bash "$CAPTURE"
cmp -s "$scoped" "$ROOT/scoped.bak" || fail "foreign or unidentified capture modified the round" ""
CLAUDE_CODE_SESSION_ID="$other" led open --title "Other" >/dev/null 2>&1 && fail "foreign open replaced the active pointer" ""
[ "$scoped" = "$PROJ/.agent/ledger/$(cat "$active")" ] || fail "lost active pointer" ""
ok "foreign Stop and capture leave a scoped round alone, including its counters"

# The owner must still see unfinished work, including on resume and from a
# subdirectory. Neither the document nor the counter file stores the raw ID.
payload "$owner" 'ledger: owner item' | bash "$CAPTURE"
grep -q 'owner item' "$scoped" || fail "owner summary missing" ""
out="$(payload "$owner" | bash "$GATE")"
[ "$(jq -r .decision <<<"$out")" = block ] && grep -q 'private task' <<<"$out" || fail "owner must block" "$out"
if grep -rFq "$owner" "$PROJ" "$TL_STATE_DIR" || find "$TL_STATE_DIR" -name "*$owner*" | grep -q .; then
  fail "raw ID leaked into state or file name" ""
fi
mkdir "$PROJ/nested"
out="$(PROJ="$PROJ/nested" payload "$owner" | bash "$GATE")"
[ "$(jq -r .decision <<<"$out")" = block ] || fail "resumed nested session bypassed checks" "$out"
ok "owner capture and completion checks survive resume without persisting the raw ID"

# A linked state directory or document must not cause a write to its target.
mkdir "$ROOT/elsewhere"
ln -s "$ROOT/elsewhere" "$ROOT/redirect-state"
out="$(payload "$owner" | TL_STATE_DIR="$ROOT/redirect-state" bash "$GATE")"
[ "$(jq -r .decision <<<"$out")" = block ] && [ -z "$(ls -A "$ROOT/elsewhere")" ] || fail "unsafe state directory" "$out"
ln "$scoped" "$ROOT/elsewhere/linked.md"
cp "$scoped" "$ROOT/untouched"
payload "$owner" 'ledger: must skip' | bash "$CAPTURE"
cmp -s "$scoped" "$ROOT/untouched" || fail "updated a multiply linked round" ""
ok "linked loop state and multiply linked documents cannot redirect writes"

echo ""
echo "task-ledger hooks: all $n tests PASS"
