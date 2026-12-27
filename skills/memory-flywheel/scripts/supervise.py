#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Optional Claude Stop hook. Count completed edits without copying conversation data."""
import datetime
import hashlib
import importlib.util
import io
import json
import os
import re
import sys
from collections import Counter
from contextlib import redirect_stdout
from types import SimpleNamespace

HERE = os.path.dirname(os.path.abspath(__file__))
EDIT_TOOLS = ("Edit", "MultiEdit", "Write", "NotebookEdit")


def extract_round(messages):
    """Return fixed labels and counts only when the latest user turn has matching success receipts."""
    calls, completed = {}, {}
    started = False
    for entry in messages:
        if not isinstance(entry, dict):
            continue
        msg = entry.get("message", entry)
        if not isinstance(msg, dict):
            continue
        role = entry.get("type") or msg.get("role")
        content = msg.get("content")
        blocks = content if isinstance(content, list) else []
        if role == "user":
            # Tool receipts also have role=user. A new request ends the previous turn.
            if not blocks or any(not isinstance(b, dict) or b.get("type") != "tool_result" for b in blocks):
                calls.clear()
                completed.clear()
                started = True
                continue
            for block in blocks:
                ref = block.get("tool_use_id")
                if isinstance(ref, str) and ref in calls and block.get("is_error", False) is False:
                    completed[ref] = calls[ref]
        elif started and role == "assistant":
            for block in blocks:
                if not isinstance(block, dict) or block.get("type") != "tool_use":
                    continue
                ref, name = block.get("id"), block.get("name")
                if isinstance(ref, str) and ref and name in EDIT_TOOLS:
                    calls[ref] = name
    if not completed:
        return None
    counts = Counter(completed.values())
    names = sorted(counts)
    # A repeated Stop can append system messages. Only new completed edits change this fingerprint.
    token = hashlib.sha256(json.dumps(completed, sort_keys=True).encode()).hexdigest()
    return {"kind": "round", "title": "Completed editing operations",
            "body": "Change: " + ", ".join(f"{name}={counts[name]}" for name in names),
            "keywords": ",".join(name.lower() for name in names), "token": token}


def enabled(env=None):
    env = os.environ if env is None else env
    if "AGENT_HARNESS_MEM_SUPERVISE" in env:
        return env["AGENT_HARNESS_MEM_SUPERVISE"].strip().lower() in ("1", "true", "on", "yes")
    try:
        with open(os.path.join(HERE, "supervise.conf"), encoding="utf-8") as f:
            return any(re.fullmatch(r"\s*supervise\s*=\s*(on|1|true|yes)\s*", line, re.I) for line in f)
    except FileNotFoundError:
        return False


def _state_file(state_dir, sid):
    digest = hashlib.sha256(sid.encode()).hexdigest()
    return os.path.join(state_dir, f"supervise-{digest}.state")


def should_record(state_dir, sid, token):
    """Read the last fingerprint without creating state on quiet turns."""
    try:
        with open(_state_file(state_dir, sid), encoding="utf-8") as f:
            return f.read().strip() != token
    except FileNotFoundError:
        return True


def _mark_recorded(state_dir, sid, token):
    os.makedirs(state_dir, mode=0o700, exist_ok=True)
    with open(_state_file(state_dir, sid), "w", encoding="utf-8") as f:
        f.write(token)


def _load_mem():
    spec = importlib.util.spec_from_file_location("mem", os.path.join(HERE, "mem.py"))
    mem = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mem)
    return mem


def _read_transcript(path, limit=2 * 1024 * 1024):
    """Read a bounded tail. Skip a partial first line and require an in-window user turn."""
    with open(path, "rb") as f:
        start = max(0, f.seek(0, os.SEEK_END) - limit)
        f.seek(start)
        data = f.read(limit)
    if start:
        data = data.partition(b"\n")[2]
    return [json.loads(line) for line in data.splitlines() if line.strip()]


def run(payload, mem_root=None, mem=None):
    """Opt-in only. A Stop without a project or confirmed edits has no side effects."""
    if not enabled():
        return "disabled"
    tpath = payload.get("transcript_path")
    if not tpath or os.path.islink(tpath) or not os.path.isfile(tpath):
        return "no-transcript"
    cwd = payload.get("cwd")
    if not cwd or (not mem_root and not os.path.isdir(cwd)):
        return "no-project"
    root = mem_root or os.path.join(cwd, ".agent", "memory")
    if not mem_root and os.path.islink(os.path.join(cwd, ".agent")):
        return "unsafe-path"
    note = extract_round(_read_transcript(tpath))
    if not note:
        return "nothing-to-record"
    state_dir = os.path.join(root, ".supervise-state")
    sid = str(payload.get("session_id") or "nosess")
    if any(os.path.islink(p) for p in (root, state_dir, _state_file(state_dir, sid))):
        return "unsafe-path"
    if not should_record(state_dir, sid, note["token"]):
        return "already-recorded"
    mem = mem or _load_mem()
    project = re.sub(r"[^A-Za-z0-9._-]", "-", os.path.basename(os.path.normpath(cwd))) or "project"
    args = SimpleNamespace(root=root, project=project, kind=note["kind"], title=note["title"],
                           keywords=note["keywords"], ts=datetime.date.today().isoformat())
    with redirect_stdout(io.StringIO()):
        mem.cmd_record(args, body=note["body"])
    _mark_recorded(state_dir, sid, note["token"])
    return f"recorded:{project}"


def main():
    try:
        status = run(json.load(sys.stdin))
        if status == "unsafe-path":
            print("memory-supervisor: linked storage path, skipped", file=sys.stderr)
    except Exception as exc:
        # Nonblocking Stop. Exceptions can contain transcript excerpts, identifiers or private paths.
        print(f"memory-supervisor: {type(exc).__name__}, check Stop data and memory storage", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
