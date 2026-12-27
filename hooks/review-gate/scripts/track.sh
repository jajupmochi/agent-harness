#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# One fixed reminder before the final answer, only after an actual code edit.
set +e
here="$(cd -P -- "$(dirname -- "$0")" && pwd)" || exit 0
. "$here/review_session.sh" || exit 0
event="$(jq -r '.hook_event_name // "PostToolUse"' <<<"$input")"
if [ "$event" = UserPromptSubmit ]; then
  # A cancelled turn might not have fired Stop.
  [ ! -f "$pending" ] || rm -f -- "$pending"
  exit 0
fi
[ "$event" = PostToolUse ] || exit 0
file="$(jq -er 'select(.tool_name == "Write" or .tool_name == "Edit" or .tool_name == null)
  | (.tool_input.file_path // .tool_response.filePath)
  | select(type=="string" and (test("[\r\n]")|not))' <<<"$input" 2>/dev/null)" || exit 0
case "$file" in
  *.py|*.js|*.mjs|*.cjs|*.jsx|*.ts|*.tsx|*.sh|*.bash|*.go|*.rs|*.java|*.rb|*.c|*.cc|*.cpp|*.h|*.hpp|*.lua|*.php) ;;
  *) exit 0 ;;
esac
cwd="$(jq -r '.cwd // empty' <<<"$input")"
cwd="$(cd -P -- "${cwd:-$PWD}" 2>/dev/null && pwd)" || exit 0
[[ "$file" = /* ]] || file="$cwd/$file"
[[ -f "$file" && ! -L "$file" && "$file" != *$'\n'* ]] || exit 0
parent="$(cd -P -- "$(dirname -- "$file")" && pwd)" || exit 0
[[ "$parent/" == "${cwd%/}"/* ]] || exit 0
mkdir -p -- "$dir" || exit 0
first=yes
[ ! -s "$pending" ] || first=no
printf '%s/%s\n' "$parent" "${file##*/}" >> "$pending" || exit 0
if [ "$first" = yes ]; then
  jq -nc '{hookSpecificOutput:{hookEventName:"PostToolUse",additionalContext:
    "Before finishing, review this turn’s code edits for logic, edge cases, security, scope, modularity, naming, docs and side effects. Run applicable lint and tests, add regression coverage for fixes and verify claims with evidence. Preserve the user’s exact output."}}'
fi
exit 0
