#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
# Explicit foreground heartbeat. Nothing starts this helper automatically.
set -euo pipefail
umask 077
[[ $# == 1 ]] || exit 2
here="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
exec python3 -B -E -s "$here/cycle_status.py" "$1" --heartbeat
