#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Codex event adapter. The workspace is data, never a source of executable hooks.
set -uo pipefail
umask 077
root="$(cd -P -- "$(dirname -- "$0")/.." && pwd)" || exit 0
helper="$root/hooks/review-gate/scripts/codex_turn.py"
if ! command -v python3 >/dev/null 2>&1 || [[ ! -f "$helper" || -L "$helper" ]]; then
  printf '%s\n' '{"systemMessage":"Review hook unavailable. Check the installation and review changes manually."}'
  exit 0
fi
exec python3 -I "$helper"
