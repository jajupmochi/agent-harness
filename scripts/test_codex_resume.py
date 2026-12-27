#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Optional Codex CLI resume probe. Inspect submitted messages without generating model text."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import subprocess
import tempfile
import threading

ROOT = Path(__file__).resolve().parents[1]
CUE = "先给结论"
REVISED = "先列测试范围，再给结论"
ANSWER = "Synthetic receipt number "


def probe(base):
    """Keep session history, the provider, and all instructions inside the fixture."""
    env = {k: str(base / k) for k in (
        "HOME", "CODEX_HOME", "TMPDIR", "AGENT_HARNESS_HOME", "CLAUDE_CONFIG_DIR",
        "XDG_CONFIG_HOME", "XDG_DATA_HOME", "XDG_CACHE_HOME", "XDG_STATE_HOME")}
    for path in env.values():
        Path(path).mkdir(mode=0o700)
    env.update(PATH=os.environ["PATH"], LANG="C.UTF-8", HTTP_PROXY="http://127.0.0.1:1",
               HTTPS_PROXY="http://127.0.0.1:1", NO_PROXY="127.0.0.1",
               GIT_CEILING_DIRECTORIES=str(base), CODEX_DISABLE_UPDATE_CHECK="1")
    project = base / "project"
    project.mkdir()
    (project / ".git").mkdir()
    home = Path(env["CODEX_HOME"])
    policy = home / "AGENTS.md"
    observations = []
    settings = set()

    def run(*args):
        result = subprocess.run(args, env=env, cwd=project, text=True, capture_output=True,
                                stdin=subprocess.DEVNULL, timeout=30)
        if result.returncode:
            raise RuntimeError(f"{args[0]} exited {result.returncode}: {result.stderr[:240]}")
        return result.stdout

    class LocalResponses(BaseHTTPRequestHandler):
        def log_message(self, *args):
            return  # Never print prompt bodies or session IDs.

        def do_POST(self):
            if self.path != "/v1/responses":
                self.send_error(404)
                return
            data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            settings.add((data["model"], data.get("reasoning", {}).get("effort")))
            messages = [(item.get("role"), part["text"])
                        for item in data["input"] if item.get("type") == "message"
                        for part in item["content"] if "text" in part]
            ordinal = len(observations) + 1
            # Only record preference positions and prior synthetic acknowledgments.
            observations.append({
                "cue": [i for i, (_, text) in enumerate(messages) if CUE in text],
                "changed": [i for i, (_, text) in enumerate(messages) if REVISED in text],
                "history": [i for i in range(1, ordinal) if ("assistant", ANSWER + str(i)) in messages],
            })
            item = {"type": "message", "id": f"msg_{ordinal}", "role": "assistant",
                    "content": [{"type": "output_text", "text": ANSWER + str(ordinal)}]}
            response_id = f"resp_{ordinal}"
            events = [
                {"type": "response.created", "response": {"id": response_id}},
                {"type": "response.output_item.done", "output_index": 0, "item": item},
                {"type": "response.completed", "response": {
                    "id": response_id, "status": "completed", "output": [item]}},
            ]
            body = "".join("data: " + json.dumps(e) + "\n\n" for e in events).encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    def turn(label, resume=None):
        number = len(observations) + 1
        action = ["resume", resume] if resume else []
        out = run("codex", "exec", "--sandbox", "read-only", *action, "--strict-config",
                  "--json", "--web-search", "disabled", "--skip-git-repo-check",
                  f"Check the synthetic case numbered {number}.")
        events = [json.loads(line) for line in out.splitlines()]
        ids = [e["thread_id"] for e in events if e["type"] == "thread.started"]
        if len(ids) != 1 or (resume and ids[0] != resume):
            raise AssertionError(f"{label}: missing or different thread")
        if len(observations) != number or not any(e["type"] == "turn.completed" for e in events):
            raise AssertionError(f"{label}: expected one completed local request")
        print(label, observations[-1], flush=True)
        return ids[0]

    catalog = json.loads(run("codex", "debug", "models", "--bundled"))
    model = next(entry["slug"] for entry in catalog["models"]
                 if not entry.get("tool_mode") and not entry.get("use_responses_lite")
                 and entry.get("shell_type") == "unified_exec")
    with ThreadingHTTPServer(("127.0.0.1", 0), LocalResponses) as server:
        (home / "config.toml").write_text(f'''model = "{model}"
model_provider = "fixture"
approval_policy = "never"
check_for_update_on_startup = false
[model_providers.fixture]
name = "Offline fixture"
base_url = "http://127.0.0.1:{server.server_port}/v1"
wire_api = "responses"
request_max_retries = 0
stream_max_retries = 0
''')
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            before = turn("Before activation")
            run("node", str(ROOT / "bin/rule-activation.mjs"), "--agent", "codex", "--apply")
            content = policy.read_text()
            if content.count(CUE) != 1 or REVISED in content:
                raise AssertionError("The adaptive profile needs one unambiguous preference")
            original = turn("Fresh after activation")
            turn("Resume pre-activation thread", before)
            turn("Resume same preferences", original)
            policy.write_text(content.replace(CUE, REVISED))
            turn("Resume after revision", original)
            fresh = turn("Fresh after revision")
        finally:
            server.shutdown()
    if len({before, original, fresh}) != 3:
        raise AssertionError("Fresh controls must start distinct threads")
    if [obs["history"] for obs in observations] != [[], [], [1], [2], [2, 4], []]:
        raise AssertionError("No evidence of the expected conversation history")
    if len(settings) != 1:
        raise AssertionError("Model or effort changed between controls")
    # Count only submitted instruction versions. A resumed thread can retain
    # the old instruction in history while receiving a new instruction later.
    counts = [(len(item["cue"]), len(item["changed"])) for item in observations]
    expected = [(0, 0), (1, 0), (1, 0), (1, 0), (1, 1), (0, 1)]
    if counts != expected:
        raise AssertionError(f"Instruction delivery changed: {counts} vs {expected}")
    revised = observations[4]
    if revised["cue"][0] >= revised["changed"][0]:
        raise AssertionError("Expected the new instruction after the previous version")
    print("Synthetic responses only. No model compliance or compaction inference.")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="codex-resume-") as tmp:
        probe(Path(tmp).resolve())
