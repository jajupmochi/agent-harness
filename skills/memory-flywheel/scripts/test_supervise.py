#!/usr/bin/env python3
"""Tests for supervise.py (memory-flywheel supervising hook). Run: python3 test_supervise.py"""
import importlib.util
import json
import os
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))


def _load(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, f"{name}.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


sup = _load("supervise")
mem = _load("mem")

n = 0


def ok(m):
    global n
    n += 1
    print("  ok:", m)


# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Only confirmed edits from the latest exchange count. Never retain tool arguments or text.
from test_privacy import exchange

messages = exchange("Write", call_id="old") + exchange()
r = sup.extract_round(messages)
assert r["body"] == "Change: Edit=1"
assert r["title"] == "Completed editing operations"
assert r["keywords"] == "edit"
ok("only the latest successful editing operations are counted")

# Unmatched, failed, unknown or read-only results cannot establish a change.
assert sup.extract_round(exchange()[:-2]) is None
assert sup.extract_round(exchange("Read")) is None
assert sup.extract_round(exchange(failed=True)) is None
assert sup.extract_round([]) is None
assert sup.extract_round([{"type": "user", "message": {"content": ""}}]) is None
ok("unconfirmed or empty exchanges do not create records")

# Duplicate result blocks do not represent additional edits.
extra = exchange("Write", call_id="other")
two = sup.extract_round(messages + extra[1:] + extra[2:])
assert two["body"] == "Change: Edit=1, Write=1"
assert two["token"] != r["token"]
ok("edit count and token reflect unique completed operations")

# 4. enabled() honors env and defaults off
assert sup.enabled({"AGENT_HARNESS_MEM_SUPERVISE": "1"}) is True
assert sup.enabled({"AGENT_HARNESS_MEM_SUPERVISE": "on"}) is True
assert sup.enabled({}) is False  # off by default (no conf file present in a clean env)
ok("enabled(): env on/off, default OFF")

# 5. should_record / _mark_recorded dedup by token
with tempfile.TemporaryDirectory() as sd:
    assert sup.should_record(sd, "s1", "tokA") is True
    sup._mark_recorded(sd, "s1", "tokA")
    assert sup.should_record(sd, "s1", "tokA") is False, "same token must be deduped"
    assert sup.should_record(sd, "s1", "tokB") is True, "new token records again"
    assert sup.should_record(sd, "s2", "tokA") is True, "different session records"
ok("should_record/_mark_recorded: per-(session,token) dedup")

# 6. run() end-to-end: enabled + real transcript + temp mem_root -> writes a round via mem.cmd_record
with tempfile.TemporaryDirectory() as root:
    tp = os.path.join(root, "transcript.jsonl")
    with open(tp, "w", encoding="utf-8") as f:
        for m in messages:
            f.write(json.dumps(m) + "\n")
    payload = {"session_id": "sess-xyz", "transcript_path": tp, "cwd": "/tmp/myproj"}
    os.environ["AGENT_HARNESS_MEM_SUPERVISE"] = "1"
    try:
        status = sup.run(payload, mem_root=root, mem=mem)
        assert status == "recorded:myproj", status
        # A round contains counts alone, never session text.
        rounds = os.path.join(root, "myproj", "rounds")
        files = os.listdir(rounds)
        assert len(files) == 1, files
        content = open(os.path.join(rounds, files[0]), encoding="utf-8").read()
        assert "Change: Edit=1" in content and "synthetic_draft_canary" not in content
        assert "kind: round" in content
        # INDEX.md was refreshed by mem.cmd_record -> cmd_index
        assert os.path.isfile(os.path.join(root, "myproj", "INDEX.md"))
        # second run with the SAME transcript state -> deduped
        status2 = sup.run(payload, mem_root=root, mem=mem)
        assert status2 == "already-recorded", status2
        assert len(os.listdir(rounds)) == 1, "must not double-record an unchanged turn"
    finally:
        del os.environ["AGENT_HARNESS_MEM_SUPERVISE"]
ok("run(): records counts + index, then dedups the unchanged turn")

# 7. run() is safe/no-op when disabled or transcript missing
assert sup.run({"session_id": "s", "transcript_path": "/no/such"}, mem_root=tempfile.gettempdir()) == "disabled"
os.environ["AGENT_HARNESS_MEM_SUPERVISE"] = "1"
try:
    assert sup.run({"session_id": "s", "transcript_path": "/no/such/file.jsonl"}, mem=mem) == "no-transcript"
finally:
    del os.environ["AGENT_HARNESS_MEM_SUPERVISE"]
ok("run(): disabled -> no-op; missing transcript -> no-transcript (never raises)")

print(f"\nsupervise.py: all {n} checks PASS")
