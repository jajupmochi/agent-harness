#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Safe entry points for a single foreground invocation and local status tools."""
from datetime import date, timedelta
import fcntl
import json
import math
import os
from pathlib import Path
import re
import shutil
import signal
import subprocess
import sys
from tempfile import NamedTemporaryFile
import time

HERE = Path(__file__).resolve().parent
BASE = Path.home() / ".claude/autopilot"
ID = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}")


def project_dir(name, root=None):
    root = Path(root) if root else BASE
    if not ID.fullmatch(name) or ".." in name or name == "bin":
        raise ValueError("invalid project identifier")
    directory = root / name
    if root.is_symlink() or directory.is_symlink():
        raise ValueError("linked state directory refused")
    return directory


def checked(path):
    if path.is_symlink() or (path.exists() and not path.is_file()):
        raise ValueError("expected a regular state file")
    return path


def save(path, data):
    checked(path)
    with NamedTemporaryFile(mode="w", encoding="utf8", dir=path.parent, delete=False) as tmp:
        json.dump(data, tmp, ensure_ascii=False, indent=2)
        tmp.write("\n")
    try:
        os.replace(tmp.name, path)
    finally:
        Path(tmp.name).unlink(missing_ok=True)


def unique_pairs(items):
    mapping = dict(items)
    if len(mapping) != len(items):
        raise ValueError("duplicate keys")
    return mapping


def config(directory):
    raw = checked(directory / "config.yaml").read_text(encoding="utf8")
    try:
        data = json.loads(raw, object_pairs_hook=unique_pairs)
    except json.JSONDecodeError:
        try:
            import yaml
        except ImportError:
            raise ValueError("use JSON in config.yaml or supply a trusted PyYAML installation")
        try:
            class StrictLoader(yaml.SafeLoader):
                def construct_mapping(self, node, deep=False):
                    value = super().construct_mapping(node, deep=deep)
                    if len(value) != len(node.value):
                        raise ValueError("duplicate keys")
                    return value
            data = yaml.load(raw, Loader=StrictLoader)
        except yaml.YAMLError:
            raise ValueError("invalid YAML")
    if not isinstance(data, dict):
        raise ValueError("invalid project configuration")
    return data


def cron(directory, optional=False):
    path = checked(directory / "cron_state.json")
    if optional and not path.exists():
        return {}
    data = json.loads(path.read_text(encoding="utf8"), object_pairs_hook=unique_pairs)
    if not isinstance(data, dict):
        raise ValueError("invalid schedule state")
    return data


def pause_date(data):
    if "paused_until" not in data:
        return None
    value = data["paused_until"]
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d\d-\d\d", value):
        raise ValueError("invalid pause date")
    return date.fromisoformat(value)


def skip(name, action, *args):
    directory = project_dir(name)
    data = cron(directory)
    if action == "status":
        until = pause_date(data)
        print(f"paused_until={until}" if until and until > date.today() else "not paused")
        return 0
    if action in {"resume", "clear"}:
        data.pop("paused_until", None)
    elif action == "today":
        data["paused_until"] = (date.today() + timedelta(days=1)).isoformat()
    elif action == "until" and args:
        data["paused_until"] = args[0]
        pause_date(data)
    else:
        raise ValueError("expected today, until YYYY-MM-DD, resume or status")
    # Never retain unstructured reasons or turn text in schedule state.
    data.pop("paused_reason", None)
    save(directory / "cron_state.json", data)
    print(f"paused_until={data['paused_until']}" if "paused_until" in data else "resumed")
    return 0


def positive(value, maximum):
    if type(value) is not int or not 1 <= value <= maximum:
        raise ValueError("invalid positive integer")
    return value


def once(name, *flags):
    if flags != ("--approve-claude-once",):
        print("Requires explicit approval for one Claude invocation and its cost.", file=sys.stderr)
        return 2
    directory = project_dir(name)
    until = pause_date(cron(directory, optional=True))
    if until and date.today() < until:
        print("Paused. No client started.")
        return 0
    cfg = config(directory)
    repo, scope = cfg.get("repo"), cfg.get("role_scope")
    if not isinstance(repo, str) or not Path(repo).is_absolute() or not Path(repo).is_dir():
        raise ValueError("a reviewed absolute project directory is required")
    if not isinstance(scope, str) or not scope.strip():
        raise ValueError("an explicit role_scope is required")
    timeout = positive(cfg.get("timeout_seconds", 900), 86400)
    command = [shutil.which("claude"), "-p", "--no-session-persistence"]
    if not command[0] or not Path(command[0]).is_absolute():
        raise ValueError("Claude CLI unavailable on a trusted absolute PATH")
    for key in ("model", "effort"):
        if key in cfg:
            value = cfg[key]
            if not isinstance(value, str) or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.:/+\[\]-]*", value):
                raise ValueError("invalid client option")
            command.extend(["--" + key, value])
    if "max_turns" in cfg:
        command.extend(["--max-turns", str(positive(cfg["max_turns"], 10000))])
    if "max_budget_usd" in cfg:
        cap = cfg["max_budget_usd"]
        if type(cap) not in (int, float) or not math.isfinite(cap) or cap <= 0:
            raise ValueError("invalid client budget")
        command.extend(["--max-budget-usd", str(cap)])
    prompt = (HERE.parent / "PROMPT.md").read_text(encoding="utf8")
    status = checked(directory / "last-once.json")
    with checked(directory / "once.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        start = time.monotonic()
        proc = None
        cancelled = None

        def stop(signum, frame):
            nonlocal cancelled
            if cancelled is None:
                cancelled = signum
                if proc is not None:
                    raise KeyboardInterrupt

        signals = (signal.SIGTERM, signal.SIGINT, signal.SIGHUP)
        originals = {sig: signal.signal(sig, stop) for sig in signals}
        try:
            proc = subprocess.Popen(command, cwd=repo, stdin=subprocess.PIPE, text=True,
                                    env={**os.environ, "AUTOPILOT_HEADLESS":"1"}, start_new_session=True)
            if cancelled is not None:
                raise KeyboardInterrupt
            proc.communicate(input=prompt + "\n\nApproved task\n" + scope, timeout=timeout)
            code = proc.returncode if proc.returncode >= 0 else 128 - proc.returncode
        except subprocess.TimeoutExpired:
            code = 124
        except KeyboardInterrupt:
            code = 128 + (cancelled or signal.SIGINT)
        finally:
            if proc is not None and proc.poll() is None:
                try:
                    os.killpg(proc.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
                proc.wait()
            for sig, handler in originals.items():
                signal.signal(sig, handler)
        # Exit status is execution evidence only. It never completes a scheduled cycle.
        save(status, {"exit_code": code, "elapsed_seconds": round(time.monotonic() - start, 2)})
        return code


def install(name, *flags):
    if flags not in [(), ("--enable-monitor",)]:
        raise ValueError("unexpected monitor option")
    directory = project_dir(name)
    cfg = config(directory)
    interval = positive(cfg.get("watch_min", 10), 1440)
    clock = cfg.get("run_time", "03:00")
    if not isinstance(clock, str) or not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", clock):
        raise ValueError("invalid run_time")
    print(f"{name} local monitor every {interval} min, local summary at {clock}.")
    if not flags:
        print("Preview only. Use --enable-monitor after approval of both timers.")
        return 0
    # One isolated per-project copy, no shell string or repository path in ExecStart.
    units = Path.home()/".config/systemd/user"
    target = directory/"monitor"
    files = {target/f: (HERE/f).read_bytes() for f in ("control.py","cycle_status.py","watch.py","summary.py")}
    timers = []
    py = sys.executable
    if not re.fullmatch(r"/[a-zA-Z0-9_./-]+", py):
        raise ValueError("unsupported Python path for systemd")
    for task, timing in (("watch", f"OnBootSec=5min\nOnUnitActiveSec={interval}min"),
                         ("summary", f"OnCalendar=*-*-* {clock}:00")):
        stem = f"autopilot-{task}-{name}"
        timers.append(stem + ".timer")
        script = f"%h/.claude/autopilot/{name}/monitor/{task}.py"
        args = name + (" emit" if task == "summary" else "")
        unit = f"[Unit]\nDescription=Autopilot {task} ({name})\n"
        files[units/(stem+".service")] = (
            unit + f'[Service]\nType=oneshot\nUMask=0077\nExecStart={py} -B -E -s "{script}" {args}\n'
        ).encode()
        files[units/(stem+".timer")] = (
            unit + f"[Timer]\n{timing}\n[Install]\nWantedBy=timers.target\n"
        ).encode()
    if target.is_symlink() or units.is_symlink() or units.parent.is_symlink():
        raise ValueError("linked monitor target refused")
    for path, content in files.items():
        if checked(path).exists() and path.read_bytes() != content:
            raise ValueError("review existing monitor or unit before replacement")
    for path, content in files.items():
        path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        if not path.exists():
            with path.open("xb") as destination:
                destination.write(content)
    subprocess.run(["systemctl", "--user", "daemon-reload"], check=True)
    for timer in timers:
        subprocess.run(["systemctl", "--user", "enable", "--now", timer], check=True)
    return 0


def session():
    """Report metadata only in a known, matching session. Never emit instructions from state."""
    incoming = json.load(sys.stdin)
    sid = incoming.get("session_id") if isinstance(incoming, dict) else None
    if not isinstance(sid, str) or not sid or not BASE.is_dir():
        return 0
    today = date.today()
    version_path = Path.home() / ".claude/skills/autopilot/VERSION"
    version = version_path.read_text().strip() if version_path.is_file() else ""
    for entry in BASE.iterdir():
        try:
            directory = project_dir(entry.name)
            if not checked(directory / "config.yaml").is_file():
                continue
            data = cron(directory)
            if data.get("home_session_id") != sid:
                continue
            until = pause_date(data)
            if until and today < until:
                print(f"NOTE (autopilot '{entry.name}'): PAUSED until {until}.")
                continue
            try:
                age = (today - date.fromisoformat(str(data.get("last_armed"))[:10])).days
                renewal = "renew" if age >= 6 else "ok"
            except ValueError:
                renewal = "unknown"
            stale = "yes" if version and version != data.get("configured_with_version") else "no"
            print(f"ACTION (autopilot '{entry.name}'): status only, renew={renewal}, verstale={stale}. "
                  "Schedule changes require explicit approval.")
            err, done = checked(directory/"last-error"), checked(directory/"last-done")
            if err.exists() and (not done.exists() or err.stat().st_mtime > done.stat().st_mtime):
                print("NOTE: last run did NOT finish.")
            if checked(directory/"pending-summary.md").is_file():
                print("NOTE: pending-summary.md available for private review.")
        except (OSError, ValueError):
            continue
    return 0


if __name__ == "__main__":
    os.umask(0o077)
    try:
        commands = {"run":once, "install":install, "skip":skip, "session":session}
        if len(sys.argv) < 2 or sys.argv[1] not in commands:
            sys.exit(2)
        sys.exit(commands[sys.argv[1]](*sys.argv[2:]))
    except (OSError, ValueError, TypeError, OverflowError, subprocess.CalledProcessError) as error:
        # Parsing failures may contain a private task. Never print the exception text.
        print(f"Autopilot stopped ({type(error).__name__}). Check arguments, state and local tools.", file=sys.stderr)
        sys.exit(2)
