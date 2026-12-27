#!/usr/bin/env bash
# Tests for review-gate/core.sh (agent-neutral review computation). Run: bash test_core.sh
# Uses .go sample files: no bundled linter matches them, so lint_fail is deterministically 0
# regardless of whether ruff/shellcheck are installed — the tests exercise the review-round logic itself.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
CORE="$HERE/core.sh"
command -v jq >/dev/null 2>&1 || { echo "SKIP: jq not installed"; exit 0; }
pass=0; fail=0
chk(){ if [ "$2" = "$3" ]; then echo "  ok: $1"; pass=$((pass+1)); else echo "  FAIL: $1 (got '$2' want '$3')"; fail=$((fail+1)); fi; }
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Keep a user's optional presentation setting out of the default-mode checks.
unset RG_REVIEW_FORMAT RG_BRIEF_FILE
run_core(){ RG_STATE_DIR="$1/state" RG_SID="$2" bash "$CORE"; }

# 1. unreviewed code change -> emits the forms report + records a round + sets reviewed
T="$(mktemp -d)"; mkdir -p "$T/state" "$T/work"
printf 'package p\nfunc F() int { return 1 }\n' > "$T/work/a.go"
echo "$T/work/a.go" > "$T/state/s1.changed"
out="$(run_core "$T" s1)"
echo "$out" | grep -q "review-gate: automatic review" && r=yes || r=no
chk "unreviewed change -> emits report" "$r" "yes"
chk "  round recorded = 1" "$(cat "$T/state/s1.rounds" 2>/dev/null)" "1"
[ -f "$T/state/s1.reviewed" ] && r=yes || r=no; chk "  reviewed flag set" "$r" "yes"
echo "$out" | grep -q "Per-function/module AI review" && r=yes || r=no
chk "  module heuristic fired (form 12 present)" "$r" "yes"
echo "$out" | grep -q "Bug fix → regression test" && r=yes || r=no
chk "  regression-test-on-bugfix (form 11 present)" "$r" "yes"

# 2. second run on the same state (now reviewed + lint-clean) -> empty stdout (allow stop)
out2="$(run_core "$T" s1)"
[ -z "$out2" ] && r=yes || r=no; chk "reviewed+clean -> allow stop (empty)" "$r" "yes"

# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Both module formats in this repository need the same review as plain JS.
for ext in mjs cjs; do
  printf 'function check() { return 1 }\n' > "$T/work/module.$ext"
  echo "$T/work/module.$ext" > "$T/state/module-$ext.changed"
  out="$(run_core "$T" "module-$ext")"
  if printf '%s' "$out" | grep -qF "module.$ext"; then r=yes; else r=no; fi
  chk "review covers .$ext module" "$r" yes
done

# 3. no .changed file at all -> empty
T="$(mktemp -d)"; mkdir -p "$T/state"
out="$(run_core "$T" nope)"
[ -z "$out" ] && r=yes || r=no; chk "no changed-file -> empty" "$r" "yes"

# 4. only a non-code file changed -> empty (filtered out)
T="$(mktemp -d)"; mkdir -p "$T/state" "$T/work"
echo hi > "$T/work/readme.md"; echo "$T/work/readme.md" > "$T/state/s4.changed"
out="$(run_core "$T" s4)"
[ -z "$out" ] && r=yes || r=no; chk "non-code change -> empty" "$r" "yes"

# 5. max rounds reached -> empty (loop guard allows stop)
T="$(mktemp -d)"; mkdir -p "$T/state" "$T/work"
printf 'package p\nfunc G() {}\n' > "$T/work/b.go"; echo "$T/work/b.go" > "$T/state/s5.changed"
echo 3 > "$T/state/s5.rounds"
out="$(run_core "$T" s5 2>"$T/cap-warning")"
if grep -qF "$T" "$T/cap-warning"; then r=no; else r=yes; fi
chk "round cap never prints private paths" "$r" yes
[ -z "$out" ] && r=yes || r=no; chk "max rounds -> allow stop (empty)" "$r" "yes"

# 6. RG_STATE_DIR is required (fail-closed on missing env, but fail-open exit)
out="$(RG_SID=x bash "$CORE" 2>/dev/null)"; rc=$?
chk "missing RG_STATE_DIR -> non-zero, empty stdout" "${rc}:${out:-EMPTY}" "1:EMPTY"

# 7. REGRESSION: RG_BRIEF_FILE keeps the brief OUT of the reason.
#    Before the fix the whole ~3KB brief was the Stop reason, and Claude Code renders that verbatim into
#    the user's terminal, so every code-changing turn dumped the internal review forms into their
#    transcript. The brief must now go to a file and stdout must carry only a short pointer.
T="$(mktemp -d)"; mkdir -p "$T/state" "$T/work"
printf 'package p\nfunc H() {}\n' > "$T/work/c.go"; echo "$T/work/c.go" > "$T/state/s7.changed"
brief="$T/state/s7.brief.md"
out="$(RG_STATE_DIR="$T/state" RG_SID=s7 RG_BRIEF_FILE="$brief" bash "$CORE")"
[ -n "$out" ] && r=yes || r=no; chk "brief mode: still blocks (non-empty stdout)" "$r" "yes"
[ "$(printf '%s' "$out" | wc -c)" -lt 600 ] && r=yes || r=no
chk "brief mode: reason is short (<600 bytes)" "$r" "yes"
printf '%s' "$out" | grep -q "Review forms and tools" && r=no || r=yes
chk "brief mode: the forms list is NOT in the reason" "$r" "yes"
printf '%s' "$out" | grep -q "Present your review IN CHINESE" && r=no || r=yes
chk "brief mode: the presentation boilerplate is NOT in the reason" "$r" "yes"
printf '%s' "$out" | grep -qF "$brief" && r=yes || r=no
chk "brief mode: reason names the brief file" "$r" "yes"
[ -s "$brief" ] && r=yes || r=no; chk "brief mode: brief file written and non-empty" "$r" "yes"
grep -q "Review forms and tools" "$brief" && r=yes || r=no
chk "brief mode: the full forms survive in the file" "$r" "yes"
grep -q "Per-function/module AI review" "$brief" && r=yes || r=no
chk "brief mode: form 12 survives in the file" "$r" "yes"

# 8. Backward compatibility: with RG_BRIEF_FILE unset the output must be unchanged, because core.sh is
#    shared with the Codex and opencode shims which have not opted in.
T="$(mktemp -d)"; mkdir -p "$T/state" "$T/work"
printf 'package p\nfunc I() {}\n' > "$T/work/d.go"; echo "$T/work/d.go" > "$T/state/s8.changed"
out="$(run_core "$T" s8)"
printf '%s' "$out" | grep -q "Review forms and tools" && r=yes || r=no
chk "no RG_BRIEF_FILE -> full inline brief (unchanged behaviour)" "$r" "yes"

# 9. Fail-safe: an unwritable brief path must fall back to the FULL inline brief, never to silence.
#    Degrading toward more enforcement is correct; losing the review would not be.
T="$(mktemp -d)"; mkdir -p "$T/state" "$T/work"
printf 'package p\nfunc J() {}\n' > "$T/work/e.go"; echo "$T/work/e.go" > "$T/state/s9.changed"
out="$(RG_STATE_DIR="$T/state" RG_SID=s9 RG_BRIEF_FILE=/proc/nope/nope/brief.md bash "$CORE" 2>/dev/null)"
printf '%s' "$out" | grep -q "Review forms and tools" && r=yes || r=no
chk "unwritable brief path -> falls back to full inline brief" "$r" "yes"

# 10. REGRESSION: a path containing a space must stay splittable in the changed-files list.
#     It used to be space-joined (`tr '\n' ' '`), so the reader could not tell where one path ended and
#     the next began. This harness's own checkout lives under "New Volume1", so the bug was live here.
T="$(mktemp -d)"; mkdir -p "$T/state" "$T/work dir" "$T/work"
printf 'package p\nfunc L() {}\n' > "$T/work dir/f.go"
printf 'package p\nfunc M() {}\n' > "$T/work/plain.go"
printf '%s\n' "$T/work dir/f.go" "$T/work/plain.go" > "$T/state/s10.changed"
out="$(run_core "$T" s10)"
# `--` is required: the pattern starts with "- ", and grep (ugrep here) otherwise parses it as an option.
printf '%s' "$out" | grep -qF -- "- $T/work dir/f.go" && r=yes || r=no
chk "space-containing path is listed on its own line" "$r" "yes"
n="$(printf '%s' "$out" | sed -n '/^\*\*Changed files:\*\*/,/^\*\*Review forms/p' | grep -c '^- ')"
chk "  exactly 2 changed-file entries, not 3 from a split path" "$n" "2"

# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# 11. The generated instructions used to mandate a table and a second summary,
# even for patch-only output. Compare the same change under both formats. These
# assertions test the instructions delivered, not a model's response to them.
T="$(mktemp -d)"; mkdir -p "$T/state" "$T/work" "$T/.claude/review-state"
sample="$T/work/review.go"
printf 'package p\nfunc Review() {}\n' > "$sample"
for sid in plain decorated; do printf '%s\n' "$sample" > "$T/state/$sid.changed"; done
plain="$(run_core "$T" plain)"
decorated="$(RG_REVIEW_FORMAT=legacy run_core "$T" decorated)"
forms() { printf '%s\n' "$1" | grep -E '^[0-9]+\. \*\*'; }
chk "all 12 review forms survive" "$(forms "$plain" | wc -l)" "12"
[ "$(forms "$plain")" = "$(forms "$decorated")" ] && r=yes || r=no
chk "presentation choice preserves the same substantive review" "$r" "yes"
case "$plain" in
  *"MARKDOWN TABLE"*|*"FULL turn summary"*|*"blockrule.sh"*|*"statsbar.sh"*|*"ledger.py path"*) r=no ;;
  *"patch only"*"translation only"*) r=yes ;;
  *) r=no ;;
esac
chk "inline review respects exact output without mandatory tables or task links" "$r" "yes"
case "$decorated" in
  *"exact output"*"blockrule.sh"*"statsbar.sh"*) r=yes ;;
  *) r=no ;;
esac
chk "legacy layout is available by opt-in and defers to exact output" "$r" "yes"

# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# 12. Real Claude event flow. The reminder must precede the final answer. A later
# Stop may report failures but must not start a model turn without an explicit opt-in.
state="$T/.claude/harness-review-v2"
old="$T/.claude/review-state"
chmod 0775 "$old"
printf legacy > "$old/old.changed"
conf="$T/.claude/hooks/review-gate/review-gate.conf"
mkdir -p "$(dirname "$conf")"
claude_event() {
  jq -nc --arg sid "$1" --arg ev "$2" --arg file "$3" --arg cwd "$T/work" --argjson active "$4" \
    '{session_id:$sid,hook_event_name:$ev,tool_name:"Edit",cwd:$cwd,tool_input:{file_path:$file},stop_hook_active:$active}' |
    HOME="$T" CLAUDE_CONFIG_DIR="$T/.claude" bash "$HERE/$5.sh"
}
track() { claude_event "$1" PostToolUse "$2" false track; }
stop() { claude_event "$1" Stop "" "$2" gate; }
chk "Claude Q&A has no unrelated review" "$(stop scope false)" ""
chk "Claude ignores non-code changes" "$(track scope "$T/work/notes.md")" ""
response="$(track scope "$sample")"
chk "Claude passes one review reminder before Stop" "$(jq -r '.hookSpecificOutput.hookEventName' <<<"$response")" PostToolUse
case "$response" in
  *"$sample"*|*"TABLE"*) r=no ;;
  *"security"*"regression"*"exact output"*) r=yes ;;
  *) r=no ;;
esac
chk "review context is fixed and respects exact output" "$r" yes
chk "no repeated reminder on a second edit" "$(track scope "$sample")" ""
chk "another session cannot inherit a review" "$(stop other false)" ""
chk "successful local Claude review needs no continuation" "$(stop scope false)" ""
chk "Claude uses a private directory" "$(stat -c %a "$state" 2>/dev/null || stat -f %Lp "$state")" 700
chk "legacy Claude state permissions remain untouched" "$(stat -c %a "$old" 2>/dev/null || stat -f %Lp "$old")" 775
chk "legacy Claude state content remains untouched" "$(cat "$old/old.changed")" legacy
chk "only the original legacy record remains" "$(find "$old" -type f | wc -l)" 1
chk "consumed state is private and cleaned" "$(find "$state" -type f | wc -l)" 0

# 13. Opt-in delivery remains available. Never send lint output, file paths or
# markdown into a continuation, including after a failed deterministic check.
for mode in block feedback; do
  printf 'stop_mode=%s\n' "$mode" > "$conf"
  track scope "$sample" >/dev/null
  response="$(stop scope false)"
  if [ "$mode" = block ]; then
    chk "Claude explicit block still requests review" "$(jq -r '.decision' <<<"$response")" block
    reason="$(jq -r '.reason' <<<"$response")"
  else
    reason="$(jq -r '.hookSpecificOutput.additionalContext' <<<"$response")"
  fi
  case "$reason" in
    *"$T"*|*"Review forms and tools"*|*"TABLE"*) r=no ;;
    *"exact output"*) r=yes ;;
    *) r=no ;;
  esac
  chk "Claude $mode sends only static review instructions" "$r" yes
  track scope "$sample" >/dev/null
  chk "active $mode Stop cannot start a review loop" "$(stop scope true)" ""
  chk "clean second Stop emits no follow-up" "$(stop scope false)" ""
done
track stale "$sample" >/dev/null
claude_event stale UserPromptSubmit "" false track >/dev/null
chk "a new prompt drops an interrupted turn's changes" "$(stop stale false)" ""
track ../escape "$sample" >/dev/null
chk "session IDs never select output paths" "$(test -f "$T/.claude/escape.changed" && echo escaped || echo clean)" clean
stop ../escape false >/dev/null
ln -s "$sample" "$T/work/linked.go"
chk "linked source is not reviewed through its target" "$(track scope "$T/work/linked.go")" ""
chk "linked source leaves no pending state" "$(stop scope false)" ""
printf 'stop_mode=local\n' > "$conf"
mkdir -p "$T/bin"
printf '#!/bin/sh\necho SECRET-LINT-SAMPLE\nexit 1\n' > "$T/bin/ruff"
chmod +x "$T/bin/ruff"
printf 'print("sample")\n' > "$T/work/private.py"
track scope "$T/work/private.py" >/dev/null
response="$(PATH="$T/bin:$PATH" stop scope false)"
case "$response" in
  *"SECRET-LINT-SAMPLE"*|*"private.py"*|*"decision"*|*"additionalContext"*) r=no ;;
  *"systemMessage"*"failed"*) r=yes ;;
  *) r=no ;;
esac
chk "Claude surfaces lint failure without leaking source or continuing" "$r" yes
chk "failed lint cannot retrigger on later Q&A" "$(stop scope false)" ""

# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Both deployment snippets must preserve the turn boundary. The optional
# model review must not read sibling sessions' lists or continue recursively.
jq -e '.hooks.UserPromptSubmit | any(.[]; any(.hooks[]; .command | endswith("track.sh\"")))' \
  "$HERE/../settings.snippet.json" >/dev/null 2>&1 && r=yes || r=no
chk "Claude registration includes interrupted-turn cleanup" "$r" yes
jq -e '.hooks.Stop[0].hooks[0].prompt | (contains("*.changed")|not) and contains("stop_hook_active")' \
  "$HERE/../strict.snippet.json" >/dev/null && r=yes || r=no
chk "optional strict review stays within the current turn" "$r" yes

# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# 14. A project can enable fixes in its Ruff configuration. A Stop check
# must never inherit that mutation, even in the shared core.
fixture="$T/work/clean.py"
printf 'print("ok")\n' > "$fixture"
printf '%s\n' "$fixture" > "$T/state/nofix.changed"
cat > "$T/bin/ruff" <<'RUFF'
#!/bin/bash
echo "$@" > "$CORE_RUFF_ARGS"
[[ "$*" == *"--no-fix"* ]] || echo '# rewritten' >> "${!#}"
RUFF
chmod +x "$T/bin/ruff"
out="$(CORE_RUFF_ARGS="$T/args" PATH="$T/bin:$PATH" run_core "$T" nofix)"
chk "shared local review does not rewrite Python" "$(cat "$fixture")" 'print("ok")'
case "$(cat "$T/args")" in
  *"--isolated"*"--no-cache"*"--no-fix"*"--no-unsafe-fixes"*) r=yes ;;
  *) r=no ;;
esac
chk "shared Ruff ignores project fixes, caches and unsafe options" "$r" yes
# Without Ruff, compile the in-memory source only. No import, .pyc or raw
# syntax diagnostic may escape in a continuation.
printf 'def SECRET-SAMPLE(:\n' > "$T/work/bad.py"
printf '%s\n' "$T/work/bad.py" > "$T/state/syntax.changed"
out="$(PATH="/usr/bin:/bin" run_core "$T" syntax)"
case "$out" in
  *"SECRET-SAMPLE"*) r=no ;;
  *"Deterministic checks FAILED"*) r=yes ;;
  *) r=no ;;
esac
chk "local review catches Python errors without displaying source" "$r" yes
chk "review creates no Python bytecode" "$(test -e "$T/work/__pycache__" && echo written || echo clean)" clean

# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# External tools may quote full source lines, including credentials. The local
# report identifies the failed tool, without copying diagnostics into hook text.
printf '#!/bin/sh\necho SECRET-LINT-SAMPLE >&2\nexit 1\n' > "$T/bin/shellcheck"
chmod +x "$T/bin/shellcheck"
printf 'echo sample\n' > "$T/work/file.sh"
printf '%s\n' "$T/work/file.sh" > "$T/state/lintmsg.changed"
out="$(PATH="$T/bin:$PATH" run_core "$T" lintmsg)"
case "$out" in
  *"SECRET-LINT-SAMPLE"*) r=no ;;
  *"FAIL "*shellcheck*"Deterministic checks FAILED"*) r=yes ;;
  *) r=no ;;
esac
chk "shared review names the failed checker without embedding raw diagnostics" "$r" yes

echo
if [ "$fail" -eq 0 ]; then echo "core.sh: all $pass checks PASS"; else echo "core.sh: $fail FAIL / $pass pass"; fi
[ "$fail" -eq 0 ]
