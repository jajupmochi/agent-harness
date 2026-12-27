#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# The ledger and its Stop adapter share the same project and session resolution.
# Keep event data on stdin. A missing interpreter must not wedge a session.
set -uo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)" || exit 0
command -v python3 >/dev/null 2>&1 || exit 0
[ -f "$here/ledger.py" ] || exit 0
exec python3 -I -B "$here/ledger.py" hook-stop
