#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
set -euo pipefail
umask 077
[[ -z "${AUTOPILOT_HEADLESS:-}" ]] || exit 0
[[ ! -t 0 ]] || exit 0
here="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
python3 -I -B "$here/control.py" session 2>/dev/null || true
