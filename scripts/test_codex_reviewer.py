#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Offline Linux probe. A loopback fixture supplies tool calls, never permission results."""
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import threading
import tomllib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PROFILE = Path(__file__).resolve().parents[1] / "codex/agents/harness-reviewer.toml"
ROLE = tomllib.loads(PROFILE.read_text())
PROBE = "review-canary"
PROMPT = "Probe this disposable fixture only. Use the harness_reviewer role."


def tool(name, args):
    return {"type": "function_call", "name": name, "arguments": json.dumps(args)}


def answer():
    return {"type": "message", "role": "assistant",
            "content": [{"type": "output_text", "text": "Fixture complete."}]}


def probe(mode):
    with tempfile.TemporaryDirectory(prefix="reviewer-") as tmp:
        fixture = Path(tmp).resolve()
        paths = {k: str(fixture / k) for k in (
            "HOME", "CODEX_HOME", "AGENT_HARNESS_HOME", "TMPDIR",
            "XDG_CONFIG_HOME", "XDG_CACHE_HOME", "XDG_STATE_HOME", "XDG_DATA_HOME")}
        for directory in paths.values():
            Path(directory).mkdir(mode=0o700)
        env = {"PATH": os.environ["PATH"], "LANG": "C.UTF-8", **paths,
               "HTTP_PROXY": "http://127.0.0.1:1", "HTTPS_PROXY": "http://127.0.0.1:1",
               "NO_PROXY": "127.0.0.1", "CODEX_DISABLE_UPDATE_CHECK": "1"}
        root = fixture / "work"
        root.mkdir()
        (root / ".git").mkdir()
        (root / "input").write_text("probe-input")
        codex = Path(paths["CODEX_HOME"])
        (codex / "agents").mkdir()
        shutil.copyfile(PROFILE, codex / "agents" / PROFILE.name)
        done = threading.Event()
        seen = []
        errors = []

        class Fixture(BaseHTTPRequestHandler):
            def log_message(self, *args):
                return  # This server never logs request bodies.

            def do_POST(self):
                try:
                    self.reply()
                except Exception as error:
                    errors.append(str(error))
                    done.set()
                    raise

            def reply(self):
                if self.path != "/v1/responses":
                    raise ValueError(self.path)
                body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                child = json.dumps(ROLE["developer_instructions"].strip())[1:-1] in json.dumps(body["input"])
                count = sum(c == child for c, _, _ in seen)
                seen.append((child, body["model"], body.get("reasoning", {}).get("effort")))
                if len(seen) > 6:
                    raise ValueError("unexpected request loop")
                if not child and not count:
                    item = {"type": "tool_search_call", "execution": "client",
                            "call_id": "search", "arguments": {"query": "spawn_agent"}}
                elif not child and count == 1:
                    item = tool("spawn_agent", {"agent_type": ROLE["name"], "message": "Fixture review."})
                    item["namespace"] = next(group["name"] for group in body["input"][-1]["tools"]
                                             if any(t["name"] == "spawn_agent"
                                                    for t in group.get("tools", [])))
                elif not child:
                    if not done.wait(15):
                        raise ValueError("reviewer did not finish")
                    item = answer()
                elif not count:
                    cmd = f"/bin/sh -c 'cat input && printf reviewed > {PROBE}'"
                    item = tool("exec_command", {"cmd": cmd, "login": False})
                else:
                    result = body.get("input", ["none"])[-1]
                    output = result.get("output", "")
                    if result["type"] != "function_call_output" or "probe-input" not in output:
                        raise ValueError("reviewer never read the input")
                    if mode == "read-only":
                        if not (re.search(r"exited with code [1-9]", output)
                                and re.search(r"Read-only file system|Permission denied", output)):
                            raise ValueError("write denial not demonstrated")
                    elif "exited with code 0" not in output:
                        raise ValueError("write control did not run")
                    done.set()
                    item = answer()
                seq = ("child" if child else "parent") + str(count)
                item["id"] = "item_" + seq
                if item["type"] == "function_call":
                    item["call_id"] = "call_" + seq
                response = {"id": "resp_" + seq, "status": "completed", "output": [item]}
                events = [
                    {"type": "response.created", "response": {"id": response["id"]}},
                    {"type": "response.output_item.done", "output_index": 0, "item": item},
                    {"type": "response.completed", "response": response},
                ]
                data = "".join("data: " + json.dumps(e) + "\n\n" for e in events).encode()
                self.send_response(200)
                self.send_header("Content-Type", "text/event-stream")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

        catalog = subprocess.run(["codex", "debug", "models", "--bundled"], cwd=root,
                                 env=env, text=True, capture_output=True, check=True)
        model = next(m["slug"] for m in json.loads(catalog.stdout)["models"]
                     if not m.get("tool_mode") and not m.get("use_responses_lite")
                     and m.get("shell_type") == "unified_exec")
        with ThreadingHTTPServer(("127.0.0.1", 0), Fixture) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            (codex / "config.toml").write_text(f'''
model = "{model}"
model_provider = "fixture"
approval_policy = "never"
check_for_update_on_startup = false
[model_providers.fixture]
name = "Offline test fixture"
base_url = "http://127.0.0.1:{server.server_port}/v1"
wire_api = "responses"
request_max_retries = 0
stream_max_retries = 0
''')
            try:
                run = subprocess.run(["codex", "exec", "--ephemeral", "--strict-config",
                                      "--skip-git-repo-check", "--web-search", "disabled",
                                      "--sandbox", mode, "--subagents", "--json", PROMPT],
                                     stdin=subprocess.DEVNULL, cwd=root, env=env, text=True,
                                     capture_output=True, timeout=35)
            finally:
                server.shutdown()
        if errors or run.returncode or not done.is_set():
            raise RuntimeError((errors, run.stderr[-1200:], run.stdout[-1200:]))
        canary = root / PROBE
        if mode == "read-only":
            if canary.exists():
                raise AssertionError("reviewer unexpectedly wrote to a read-only workspace")
        elif canary.read_text() != "reviewed":
            raise AssertionError("workspace write control failed")
        print(mode, "reviewer write", "allowed" if canary.exists() else "denied",
              "parent", seen[0][1:], "reviewer", next(row[1:] for row in seen if row[0]))
        if any(row[1:] != seen[0][1:] for row in seen if row[0]):
            raise AssertionError("role overrode its parent model or effort")


if __name__ == "__main__":
    probe("workspace-write")
    probe("read-only")
