#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Optional offline Codex CLI test. Only a disposable profile talks to the loopback fixture."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import shlex
import subprocess
import tempfile
import threading

ROOT = Path(__file__).resolve().parents[3]
ENTRY = "./scripts/codex_review_gate.sh"
EVENTS = {"preToolUse", "postToolUse", "stop"}


def inspect(env, project):
    """Obtain the real installed hook identities from the CLI. Ignore unrelated environment data."""
    with subprocess.Popen(["codex", "app-server", "--stdio"], cwd=project, env=env, text=True,
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as proc:
        def request(method, params, sequence=None):
            message = dict(method=method, params=params)
            if sequence:
                message["id"] = sequence
            proc.stdin.write(json.dumps(message) + "\n")
            proc.stdin.flush()
            if sequence:
                for line in proc.stdout:
                    reply = json.loads(line)
                    if reply.get("id") == sequence:
                        return reply["result"]
                raise RuntimeError("Codex did not answer a hook query")

        timer = threading.Timer(20, proc.kill)
        timer.start()
        try:
            request("initialize", {"clientInfo": {"name": "hook_fixture", "version": "1"}}, 1)
            request("initialized", {})
            data = request("hooks/list", {"cwds": [str(project)]}, 2)["data"][0]
            assert not data["errors"]
            return data["hooks"]
        finally:
            proc.stdin.close()
            proc.wait(timeout=22)
            timer.cancel()


def configure(env, project, port):
    """Test just the shipped review registrations. Never touch an existing profile or trust other hooks."""
    profile = Path(env["CODEX_HOME"])
    assert profile.parent == project.parent and not any(profile.iterdir())
    source = json.loads((ROOT / "hooks.json").read_text())["hooks"]
    target = profile / "hooks.json"
    command = shlex.quote(str(ROOT / ENTRY))
    groups = {}
    for event, entries in source.items():
        for group in entries:
            for handler in group["hooks"]:
                if handler.get("command") == ENTRY:
                    groups.setdefault(event, []).append({**group, "hooks": [{**handler, "command": command}]})
    target.write_text(json.dumps({"hooks": groups}))
    records = inspect(env, project)
    assert len(records) == 3 and {r["eventName"] for r in records} == EVENTS
    settings = []
    for record in records:
        assert (record["sourcePath"] == str(target) and record["source"] == "user" and
                record["command"] == command and record["trustStatus"] == "untrusted")
        settings.append(f'[hooks.state.{json.dumps(record["key"])}]\n'
                        f'trusted_hash = {json.dumps(record["currentHash"])}\n')
    catalog = subprocess.check_output(["codex", "debug", "models", "--bundled"], cwd=project, env=env)
    model = next(m["slug"] for m in json.loads(catalog)["models"] if not m.get("tool_mode")
                 and not m.get("use_responses_lite") and m.get("shell_type") == "unified_exec")
    (profile / "config.toml").write_text(f'''
model = "{model}"
model_provider = "fixture"
approval_policy = "never"
check_for_update_on_startup = false
[model_providers.fixture]
name = "Offline fixture"
base_url = "http://127.0.0.1:{port}/v1"
wire_api = "responses"
request_max_retries = 0
stream_max_retries = 0
''' + "\n".join(settings))
    updated = inspect(env, project)
    assert len(updated) == 3 and all(r["trustStatus"] == "trusted" for r in updated)


def exercise(base):
    """Measure real tool effects, reminder injection and consumption without a paid model call."""
    env = {k: str(base / k) for k in (
        "HOME", "CODEX_HOME", "TMPDIR", "AGENT_HARNESS_HOME", "CLAUDE_CONFIG_DIR",
        "XDG_CONFIG_HOME", "XDG_DATA_HOME", "XDG_CACHE_HOME", "XDG_STATE_HOME")}
    for path in env.values():
        Path(path).mkdir(mode=0o700)
    env.update(PATH=os.environ["PATH"], LANG="C.UTF-8", HTTP_PROXY="http://127.0.0.1:1",
               HTTPS_PROXY="http://127.0.0.1:1", NO_PROXY="127.0.0.1",
               GIT_CEILING_DIRECTORIES=str(base), CODEX_DISABLE_UPDATE_CHECK="1",
               GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL="/dev/null")
    project = base / "repo"
    project.mkdir()
    subprocess.run(["git", "init", "-b", "main", "-q"], cwd=project, env=env, check=True)
    (project / "existing.py").write_text("PRIVATE-CANARY")
    state = Path(env["CODEX_HOME"]) / "harness-review-v2"
    observed = []

    class Fixture(BaseHTTPRequestHandler):
        def log_message(self, *args):
            return  # Keep all bodies and identifiers out of test logs.

        def do_POST(self):
            if self.path != "/v1/responses" or len(observed) >= 3:
                self.send_error(400)
                return
            payload = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            inputs = json.dumps(payload["input"])
            observed.append(("Before finishing, review this turn" in inputs,
                             "PRIVATE-CANARY" in inputs, any(state.glob("turn-v2-*-files"))))
            if len(observed) == 1 and mode == "Bash":
                item = {"id": "tool", "call_id": "edit", "type": "function_call", "name": "exec_command",
                        "arguments": json.dumps({"cmd": "printf 'package p\\nfunc F() {}\\n' > changed.go",
                                                 "login": False})}
            elif len(observed) == 1 and mode == "apply_patch":
                item = {"id": "tool", "call_id": "edit", "type": "custom_tool_call", "name": "apply_patch",
                        "input": "*** Begin Patch\n*** Add File: changed.go\n+package p\n+func F() {}\n*** End Patch"}
            else:
                item = {"type": "message", "role": "assistant", "id": "msg",
                        "content": [{"type": "output_text", "text": "Fixture complete."}]}
            response = {"id": f"r{len(observed)}", "status": "completed", "output": [item]}
            events = [{"type": "response.created", "response": {"id": response["id"]}},
                      {"type": "response.output_item.done", "output_index": 0, "item": item},
                      {"type": "response.completed", "response": response}]
            body = "".join("event: " + e["type"] + "\ndata: " + json.dumps(e) + "\n\n" for e in events).encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

    with ThreadingHTTPServer(("127.0.0.1", 0), Fixture) as server:
        configure(env, project, server.server_port)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            for mode in ("Q&A", "Bash", "apply_patch"):
                observed.clear()
                run = subprocess.run(["codex", "exec", "--ephemeral", "--strict-config", "--skip-git-repo-check",
                                      "--web-search", "disabled", "--sandbox", "workspace-write", "--json",
                                      "Use only this disposable fixture."], stdin=subprocess.DEVNULL,
                                     cwd=project, env=env, text=True, capture_output=True, timeout=35)
                assert run.returncode == 0, (mode, run.returncode)
                changed = project / "changed.go"
                expected = [(False, False, False)]
                if mode != "Q&A":
                    expected.append((True, False, True))
                    assert "func F()" in changed.read_text()
                    changed.unlink()
                else:
                    assert not changed.exists()
                assert observed == expected, (mode, observed)
                assert not any(state.glob("turn-v2-*")), "Stop did not consume the edit"
                print(mode, "requests", len(observed), "review reminders", sum(x[0] for x in observed),
                      "no private canary or residual records")
        finally:
            server.shutdown()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="codex-review-") as temp:
        exercise(Path(temp).resolve())
