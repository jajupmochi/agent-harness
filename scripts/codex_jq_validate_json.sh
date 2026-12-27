#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Both Codex validators use this boundary. Only explicit input paths from a
# completed edit count. Never treat a tool response or an arbitrary patch line as a path.
codex_edit_targets() {
  python3 -I - "$1" 3<&0 <<'PY'
import json
import os
from pathlib import Path
import re
import shutil
import sys


def targets():
    with os.fdopen(3) as event:
        record = json.load(event)
    if not isinstance(record, dict) or record.get("hook_event_name") != "PostToolUse":
        return
    tool, data = record.get("tool_name"), record.get("tool_input")
    if tool not in ("Edit", "Write", "apply_patch") or not isinstance(data, dict):
        return
    response = record.get("tool_response")
    if isinstance(response, dict):
        if response.get("error") or response.get("success") is False or response.get("exit_code"):
            return
        metadata = response.get("metadata")
        if isinstance(metadata, dict) and metadata.get("exit_code"):
            return
    cwd = record.get("cwd")
    if not isinstance(cwd, str) or not Path(cwd).is_absolute():
        return
    root = Path(cwd).resolve(strict=True)
    if not root.is_dir() or root == Path(root.anchor):
        return
    if tool == "apply_patch":
        text = data.get("command", data.get("patch", ""))
        if not isinstance(text, str):
            return
        lines = text.strip().splitlines()
        if not lines or lines[0] != "*** Begin Patch" or lines[-1] != "*** End Patch":
            return
        names = re.findall(r"^\*\*\* (?:Add File|Update File|Move to): ([^\r\n]+)\r?$", text, re.M)
    else:
        fields = data.get("args") if isinstance(data.get("args"), dict) else data
        names = [fields.get("file_path", fields.get("filePath", fields.get("path")))]
    binary = shutil.which(sys.argv[1])
    if binary and (not Path(binary).is_absolute() or Path(binary).resolve().is_relative_to(root)):
        binary = None  # A project-supplied executable is not a trusted local checker.
    seen = set()
    for name in names:
        if not isinstance(name, str) or any(c in name for c in "\n\r\0"):
            continue
        path = root / name
        if path in seen or not path.is_relative_to(root) or ".." in path.parts:
            continue
        rel = path.relative_to(root)
        if sys.argv[1] == "jq":
            if path.suffix != ".json" or not {"locales", "data"}.intersection(rel.parts[:-1]):
                continue
        elif path.suffix != ".py":
            continue
        try:
            if path.resolve(strict=True) != path or not path.is_file() or path.stat().st_nlink != 1:
                continue
        except (OSError, RuntimeError):
            continue
        seen.add(path)
        # Separate both values with NUL. Preserve leading spaces and avoid shell expansion.
        sys.stdout.buffer.write(os.fsencode(binary or "") + b"\0" + os.fsencode(path) + b"\0")


try:
    targets()
except (OSError, RuntimeError, ValueError):
    sys.exit(1)
PY
}

# The Ruff entry sources only the checked-path function above.
if [[ "${BASH_SOURCE[0]}" != "$0" ]]; then return 0; fi
set -uo pipefail
command -v python3 >/dev/null || exit 0
failed=0
while IFS= read -r -d '' validator && IFS= read -r -d '' file; do
  # jq accepts a stream of zero or more JSON values, including some non-JSON
  # numeric literals. Enforce a single JSON document without echoing its data.
  if ! python3 -I -c '
import json, sys
def reject_constant(value):
    raise ValueError("non-JSON constant")
json.load(sys.stdin.buffer, parse_constant=reject_constant)
' < "$file" >/dev/null 2>&1; then
    failed=1
  elif [[ -n "$validator" ]] && ! "$validator" empty < "$file" >/dev/null 2>&1; then
    failed=1
  fi
done < <(codex_edit_targets jq)
if [[ "$failed" == 1 ]]; then
  printf '%s\n' '{"systemMessage":"Edited JSON failed local validation. Check the affected data or locale files."}'
fi
exit 0
