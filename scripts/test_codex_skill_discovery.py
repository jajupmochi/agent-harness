#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Optional, offline Codex CLI probe. No auth, external model or tool execution."""
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import threading

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = json.loads((ROOT / ".codex-plugin/plugin.json").read_text())
SOURCE = json.loads((ROOT / "adapters/manifest.source.json").read_text())


def discover(env, cwd):
    """Ask the real app server to enumerate paths, including collisions."""
    with subprocess.Popen(["codex", "app-server", "--stdio"], env=env, cwd=cwd, text=True,
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as proc:
        def request(method, params, number=None):
            message = {"method": method, "params": params}
            if number:
                message["id"] = number
            proc.stdin.write(json.dumps(message) + "\n")
            proc.stdin.flush()
            if number:
                for raw in proc.stdout:
                    response = json.loads(raw)
                    if response.get("id") == number:
                        return response["result"]
                raise RuntimeError("Codex exited before replying")
        timeout = threading.Timer(25, proc.kill)
        timeout.start()
        try:
            request("initialize", {"clientInfo": {"name": "offline_skills", "version": "1"}}, 1)
            request("initialized", {})
            data = request("skills/list", {"cwds": [str(cwd)], "forceReload": True}, 2)["data"][0]
            assert not data["errors"], data["errors"]
            return [s for s in data["skills"] if s["name"].startswith("agent-harness:")]
        finally:
            proc.stdin.close()
            proc.wait(timeout=27)
            timeout.cancel()


def invocation(env, cwd, config, items):
    """Inspect only the CLI's submitted context. The fixture makes no skill choice."""
    marker = next(item for item in items if item["name"].endswith(":end-of-turn-marker"))
    marker_heading = next(line for line in Path(marker["path"]).read_text().splitlines() if line.startswith("# "))
    observed = []
    errors = []

    class Fixture(BaseHTTPRequestHandler):
        def log_message(self, *args):
            return  # Never log request bodies.

        def do_POST(self):
            try:
                if self.path != "/v1/responses":
                    raise ValueError("Unexpected endpoint")
                payload = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                text = json.dumps(payload["input"], ensure_ascii=False)
                observed.append({
                    "allowed": "agent-harness:doc-writing" in text,
                    "restricted": "agent-harness:verify-visual" in text or "agent-harness:autopilot" in text,
                    "injected": "# verify-visual" in text,
                    "marker_visible": "agent-harness:end-of-turn-marker" in text,
                    "marker_injected": marker_heading in text,
                })
                item = {"type": "message", "role": "assistant", "id": "item_1",
                        "content": [{"type": "output_text", "text": "Fixture complete."}]}
                events = [
                    {"type": "response.created", "response": {"id": "resp_1"}},
                    {"type": "response.output_item.done", "output_index": 0, "item": item},
                    {"type": "response.completed", "response": {
                        "id": "resp_1", "status": "completed", "output": [item]}},
                ]
                data = "".join("data: " + json.dumps(e) + "\n\n" for e in events).encode()
                self.send_response(200)
                self.send_header("Content-Type", "text/event-stream")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
            except Exception as error:
                errors.append(type(error).__name__)
                raise

    catalog = subprocess.run(["codex", "debug", "models", "--bundled"], cwd=cwd, env=env,
                             text=True, capture_output=True, check=True, timeout=15)
    model = next(m["slug"] for m in json.loads(catalog.stdout)["models"]
                 if not m.get("tool_mode") and not m.get("use_responses_lite")
                 and m.get("shell_type") == "unified_exec")
    with ThreadingHTTPServer(("127.0.0.1", 0), Fixture) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        config.write_text(f'''model = "{model}"
model_provider = "fixture"
check_for_update_on_startup = false
[model_providers.fixture]
name = "Offline fixture"
base_url = "http://127.0.0.1:{server.server_port}/v1"
wire_api = "responses"
request_max_retries = 0
stream_max_retries = 0
''' + config.read_text())
        try:
            skill = next(item for item in items if item["name"].endswith(":verify-visual"))
            for prompt in ("Please check the UI.", "$" + skill["name"] + " Check this UI.",
                           "$" + marker["name"] + " Use this format."):
                subprocess.run(["codex", "exec", "--ephemeral", "--strict-config",
                                "--skip-git-repo-check", "--web-search", "disabled",
                                "--sandbox", "read-only", "--json", prompt],
                               cwd=cwd, env=env, capture_output=True, timeout=25, check=True)
        finally:
            server.shutdown()
    print("Prompt evidence (no model choice)", observed)
    assert not errors and len(observed) == 3
    assert observed[0] == {"allowed": True, "restricted": False, "injected": False,
                           "marker_visible": False, "marker_injected": False}
    assert observed[1]["injected"] and not observed[1]["marker_injected"]
    assert observed[2]["marker_injected"]


# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
def install_plugin(env, cwd, fixture):
    """Prove native registration and installation target this disposable CODEX_HOME."""
    source = fixture / "plugin-source"
    for directory in [".codex-plugin", "skills", "setup", "docs/autopilot", "scripts", "adapters"]:
        shutil.copytree(ROOT / directory, source / directory)
    subprocess.run(["node", str(source / "scripts/install-codex-local.js"), "--plugin-only"],
                   env=env, cwd=cwd, stdout=subprocess.DEVNULL, check=True, timeout=15)

    def plugin(*args):
        run = subprocess.run(["codex", "plugin", *args, "--json"], cwd=cwd, env=env,
                             text=True, capture_output=True, check=True, timeout=25)
        return json.loads(run.stdout)

    def status():
        listing = plugin("list", "--marketplace", "personal", "--available")
        return next(item for item in listing["installed"] + listing["available"]
                    if item["pluginId"] == "agent-harness@personal")

    entry = status()
    assert Path(entry["source"]["path"]).resolve() == source
    print("After registration, installed", entry["installed"], "enabled", entry["enabled"])
    if not entry["installed"]:
        result = plugin("add", "agent-harness@personal")
        assert Path(result["installedPath"]).resolve().is_relative_to(Path(env["CODEX_HOME"]))
    active = status()
    assert active["installed"] and active["enabled"]
    assert not (Path(env["HOME"]) / ".codex" / "plugins").exists()


def probe(mode):
    """Stage a local plugin cache or direct user links without modifying a real account."""
    with tempfile.TemporaryDirectory(prefix="codex-skills-") as tmp:
        fixture = Path(tmp).resolve()
        env = {k: str(fixture / k) for k in (
            "HOME", "CODEX_HOME", "TMPDIR", "XDG_CONFIG_HOME", "XDG_CACHE_HOME",
            "XDG_STATE_HOME", "XDG_DATA_HOME")}
        for directory in env.values():
            Path(directory).mkdir(mode=0o700)
        env.update(PATH=os.environ["PATH"], LANG="C.UTF-8", AGENT_HARNESS_HOME=env["HOME"],
                   HTTP_PROXY="http://127.0.0.1:1", HTTPS_PROXY="http://127.0.0.1:1",
                   NO_PROXY="127.0.0.1", CODEX_DISABLE_UPDATE_CHECK="1")
        cwd = fixture / "empty-project"
        cwd.mkdir()
        (cwd / ".git").mkdir()
        config = Path(env["CODEX_HOME"]) / "config.toml"
        config.write_text("")
        expected = Counter()
        if mode != "plugin":
            subprocess.run(["node", str(ROOT / "scripts/install-codex-local.js"), "--links-only"],
                           env=env, cwd=cwd, stdout=subprocess.DEVNULL, check=True)
            expected.update(Path(path).name for path in SOURCE["inventory"]["skills"])
        if mode != "links":
            install_plugin(env, cwd, fixture)
            expected.update(Path(path).name for path in MANIFEST["skills"])
        items = discover(env, cwd)
        counts = Counter(s["name"].split(":")[-1] for s in items)
        print(mode, "discovered", len(items), "repeated names", sum(n > 1 for n in counts.values()))
        assert counts == expected, (counts - expected, expected - counts)
        assert all(s["enabled"] and Path(s["path"]).is_file() for s in items)
        if mode != "both":
            invocation(env, cwd, config, items)


if __name__ == "__main__":
    for channel in ["both", "links", "plugin"]:
        probe(channel)
