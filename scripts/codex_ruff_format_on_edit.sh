#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Read-only by default. Only flags in the installed command can opt into writes.
set -uo pipefail
format=--check
fix=--no-fix
for option in "$@"; do
  case "$option" in
    --format) format="" ;;
    --fix) fix=--fix ;;
    *) printf '%s\n' '{"systemMessage":"Unknown Python review option. No files were changed."}'; exit 0 ;;
  esac
done
here="$(cd -P -- "$(dirname -- "$0")" && pwd)" || exit 0
command -v python3 >/dev/null || exit 0
# Source only the installed path selector. Never load a consumer's hook or project environment.
. "$here/codex_jq_validate_json.sh" || exit 0
unset RUFF_OUTPUT_FILE RUFF_CACHE_DIR RUFF_CONFIG
failed=0
unavailable=0
while IFS= read -r -d '' ruff && IFS= read -r -d '' file; do
  if [[ -n "$ruff" ]]; then
    "$ruff" format --isolated --no-cache ${format:+"$format"} -- "$file" >/dev/null 2>&1 || failed=1
    "$ruff" check --isolated --no-cache "$fix" --no-unsafe-fixes -- "$file" >/dev/null 2>&1 || failed=1
  else
    # Parse only. Do not import a project, write bytecode or run a package manager.
    python3 -I -c 'import sys; compile(sys.stdin.buffer.read(), "<edit>", "exec")' \
      < "$file" >/dev/null 2>&1 || failed=1
    if [[ -z "$format" || "$fix" == --fix ]]; then unavailable=1; fi
  fi
done < <(codex_edit_targets ruff)
if [[ "$failed" == 1 ]]; then
  printf '%s\n' '{"systemMessage":"Local Python checks failed. Review the edited code before finishing."}'
elif [[ "$unavailable" == 1 ]]; then
  printf '%s\n' '{"systemMessage":"Ruff is unavailable. Checked syntax only and left the files unchanged."}'
fi
exit 0
