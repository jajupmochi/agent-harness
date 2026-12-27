#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Claude Stop consumes one batch. It never echoes project paths or linter output into a prompt.
set +e
here="$(cd -P -- "$(dirname -- "$0")" && pwd)" || exit 0
. "$here/review_session.sh" || exit 0
[ -s "$pending" ] || exit 0
work="$(mktemp -d "$dir/check.XXXXXXXX")" || exit 0
cleanup_review() {
  rm -f -- "$work/current.changed" "$work/current.reviewed" "$work/current.rounds"
  rmdir -- "$work" 2>/dev/null
}
trap cleanup_review EXIT
mv -- "$pending" "$work/current.changed" || exit 0
if ! report="$(cd -- "$here" && RG_STATE_DIR="$work" RG_SID=current RG_BRIEF_FILE= BASH_ENV= bash "$here/core.sh")"; then
  printf '%s\n' '{"systemMessage":"Review hook failed. Review the code changes manually."}'
  exit 0
fi
[ -n "$report" ] || exit 0
conf="$profile/hooks/review-gate/review-gate.conf"
mode=local
if [ -f "$conf" ] && [ ! -L "$conf" ]; then
  mode="$(sed -n 's/^[[:space:]]*stop_mode[[:space:]]*=[[:space:]]*\([a-z]*\).*/\1/p' "$conf" | head -1)"
fi
# Claude Stop.additionalContext also asks the model to continue. Both explicit
# modes are limited to the first Stop. On subsequent Stops only warn on failure.
if jq -e '.stop_hook_active == false' <<<"$input" >/dev/null; then
  reason="Review this turn's code changes, verify tests and fix confirmed issues within scope. Preserve the user's exact output."
  case "$mode" in
    block) jq -nc --arg reason "$reason" '{decision:"block",reason:$reason}'; exit 0 ;;
    feedback) jq -nc --arg reason "$reason" '{hookSpecificOutput:{hookEventName:"Stop",additionalContext:$reason}}'; exit 0 ;;
  esac
fi
if [[ "$report" == *"**Deterministic checks FAILED"* ]]; then
  printf '%s\n' '{"systemMessage":"Local lint failed. Check the edited code before publishing."}'
fi
exit 0
