#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Only a deliberate single-line "ledger: ..." is eligible. Keep the event body
# on stdin and out of command arguments and logs. The hook never blocks a prompt.
set -uo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
command -v python3 >/dev/null 2>&1 || exit 0
python3 -I -B -c '
import json, os, re, subprocess, sys
from pathlib import Path
try:
    event = json.load(sys.stdin)
    if not isinstance(event, dict):
        sys.exit(0)
    cwd, prompt = event.get("cwd"), event.get("prompt")
    if not isinstance(cwd,str) or not os.path.isabs(cwd) or not os.path.isdir(cwd):
        sys.exit(0)
    sid = event.get("session_id")
    if not isinstance(sid, str) or not sid.strip() or not sid.isprintable():
        sys.exit(0)
    if not isinstance(prompt,str):
        sys.exit(0)
    m = re.fullmatch(r"(?:ledger:|记账：) ([^\r\n]{1,200})", prompt)
    if not m:
        sys.exit(0)
    summary = m[1].strip()
    if not summary.isprintable() or not summary or summary.startswith("-") or re.search(
        r"(?i)(password|passwd|credential|api[ _-]?key|secret|token|authorization|private key|Bearer |sk-|gh[pousr]_|github_pat_|://[^/ ]+@|口令|密码|密钥|凭证)", summary
    ):
        sys.exit(0)
    subprocess.run([sys.executable, "-I", "-B", sys.argv[1], "inbox", "--text", summary],
                   cwd=cwd, env={**os.environ, "TL_SESSION_ID": sid}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
except (ValueError, OSError, subprocess.CalledProcessError):
    print("task-ledger: capture unavailable, no automatic retry", file=sys.stderr)
' "$here/ledger.py"
exit 0
