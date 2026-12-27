# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Review only Codex edits attributed to a tool call in the current session and turn."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time

CORE = Path(__file__).resolve().with_name("core.sh")
CODE = set(".py .js .mjs .cjs .jsx .ts .tsx .sh .bash .go .rs .java .rb .c .cc .cpp .h .hpp .lua .php".split())
REMINDER = (
    "Before finishing, review this turn's code edits for logic, edge cases, security, scope, "
    "modularity, naming, docs and side effects. Run applicable lint and tests, add regression "
    "coverage for bug fixes and verify claims with evidence. Preserve the user's exact output."
)


def digest(*parts):
    return hashlib.sha256(json.dumps(parts).encode()).hexdigest()[:32]


def git(cwd, *args):
    """Bound hook latency, avoid optional index writes and never echo Git stderr."""
    return subprocess.run(["git", "--no-optional-locks", "-c", "core.fsmonitor=false", *args],
                          cwd=cwd, capture_output=True, timeout=2, check=True).stdout


def read_only(cmd):
    """Skip common inspections. Redirections and shell composition require observation."""
    if not isinstance(cmd, str) or re.search(r"[<>;&|$\x60()\n]", cmd):
        return False
    parts = cmd.split()
    if not parts:
        return True
    if parts[0] == "git":
        return len(parts) > 1 and parts[1] in {"status", "diff", "log", "show", "branch", "rev-parse",
                                              "ls-files", "blame"} and "--output" not in cmd
    return parts[0] in {"cat", "ls", "pwd", "rg", "grep", "wc", "head", "tail", "stat", "which",
                        "echo", "printf", "whoami", "date", "uname"} and "--pre" not in cmd


def code_path(root, name):
    """Reject links, out-of-tree targets and paths the line-oriented shared core cannot represent."""
    if not isinstance(name, str) or not name or any(c in name for c in "\r\n\0"):
        return None
    path = root / name
    if path.suffix not in CODE or not path.is_relative_to(root) or path.resolve() != path:
        return None
    if "\n" in str(path) or "\r" in str(path):
        return None
    return path


def explicit_edits(root, tool, data):
    if tool == "apply_patch":
        patch = data.get("command", data.get("patch", ""))
        if not isinstance(patch, str):
            return
        candidates = re.findall(r"^\*\*\* (Add File|Update File|Move to|Delete File): (.+)$", patch, re.M)
    else:
        candidates = [(tool, data.get("file_path", data.get("filePath", data.get("path"))))]
    for kind, name in candidates:
        path = code_path(root, name)
        if path and (path.is_file() or kind == "Delete File"):
            yield str(path)


def snapshot(cwd):
    """For Bash only, compare names and stat metadata. Do not copy or read unrelated file contents."""
    try:
        root = Path(os.fsdecode(git(cwd, "rev-parse", "--show-toplevel").removesuffix(b"\n")))
    except subprocess.CalledProcessError:
        return {}
    raw = git(root, "status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all",
              "--ignore-submodules=all")
    result = {}
    for item in raw.split(b"\0"):
        if not item:
            continue
        path = code_path(root, os.fsdecode(item[3:]))
        if not path:
            continue
        try:
            stat = path.stat()
            result[str(path)] = [stat.st_ino, stat.st_size, stat.st_mtime_ns]
        except FileNotFoundError:
            result[str(path)] = ["deleted"]
    return result


def prepare(folder):
    """Write only under a private, unlinked directory. Evict abandoned turn records."""
    if not folder.is_absolute() or folder.resolve() != folder:
        raise ValueError("unsafe review directory")
    folder.mkdir(parents=True, mode=0o700, exist_ok=True)
    if folder.stat().st_uid != os.getuid() or folder.stat().st_mode & 0o077:
        raise ValueError("unsafe review permissions")
    for record in folder.glob("turn-v2-*"):
        if re.fullmatch(r"turn-v2-[0-9a-f]{32}-(?:pre-[0-9a-f]{32}|files|reminded)", record.name):
            try:
                if not record.is_symlink() and time.time() - record.stat().st_mtime > 86400:
                    record.unlink()
            except FileNotFoundError:
                continue  # A parallel Stop already consumed its own entry.


def record(paths, folder, prefix):
    """Concurrent edits append separate JSON lines. Exactly one writer emits the reminder."""
    if not paths:
        return
    prepare(folder)
    path = folder / (prefix + "files")
    flags = os.O_WRONLY | os.O_CREAT | os.O_APPEND | os.O_NOFOLLOW
    with os.fdopen(os.open(path, flags, 0o600), "a") as stream:
        if os.fstat(stream.fileno()).st_nlink != 1:
            raise ValueError("linked record")
        stream.write(json.dumps(paths) + "\n")
    try:
        (folder / (prefix + "reminded")).touch(mode=0o600, exist_ok=False)
    except FileExistsError:
        return
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PostToolUse",
                                               "additionalContext": REMINDER}}))


def risks(cwd, paths):
    """Only surface applicable Git warnings. Commit subjects and branch names are untrusted data."""
    try:
        branch = git(cwd, "branch", "--show-current").strip()
    except subprocess.CalledProcessError:
        return []
    warnings = []
    if branch in (b"main", b"master", b"production") or branch.startswith(b"release/"):
        warnings.append("protected branch")
    if git(cwd, "--literal-pathspecs", "status", "--porcelain", "--ignore-submodules=all", "--", *paths):
        warnings.append("uncommitted changes in edited files")
    try:
        recent = git(cwd, "log", "-5", "--format=%s")
    except subprocess.CalledProcessError:
        return warnings  # Newly initialized repositories have no commits.
    if not re.match(rb"^(feat|fix|docs|style|refactor|perf|test|chore|ci|build|revert)(\([^)]+\))?!?: .", recent):
        warnings.append("last commit subject is nonconventional")
    if re.search(rb"rm -rf|git reset --hard|force push|DROP TABLE|DELETE FROM", recent, re.I):
        warnings.append("recent commit subjects mention destructive operations")
    return warnings


def stop(root, folder, prefix):
    log = folder / (prefix + "files")
    if not log.is_file():
        return
    if folder.resolve() != folder or log.is_symlink() or log.stat().st_nlink != 1:
        raise ValueError("unsafe review record")
    paths = sorted({name for line in log.read_text().splitlines() for name in json.loads(line)})
    log.unlink()
    (folder / (prefix + "reminded")).unlink(missing_ok=True)
    warnings = []
    files = [p for p in paths if code_path(root, p) and Path(p).is_file()]
    if len(paths) != len(files):
        warnings.append("review removed or moved code in the diff")
    if files:
        if CORE.is_symlink() or not CORE.is_file():
            raise ValueError("missing review core")
        with tempfile.TemporaryDirectory(dir=folder) as tmp:
            (Path(tmp) / "current.changed").write_text("\n".join(files) + "\n")
            env = dict(os.environ, RG_STATE_DIR=tmp, RG_SID="current", RG_BRIEF_FILE="", BASH_ENV="")
            run = subprocess.run(["bash", str(CORE)], cwd=CORE.parent, capture_output=True,
                                 env=env, check=True, timeout=45)
            if not run.stdout or run.stderr:
                warnings.append("review incomplete, check locally")
            elif b"**Deterministic checks FAILED" in run.stdout:
                warnings.append("local lint failed, check edited files")
    warnings.extend(risks(root, paths))
    if warnings:
        print(json.dumps({"systemMessage": "Review before publishing: " + ", ".join(warnings) + "."}))


def main():
    event = json.load(sys.stdin)
    phase, tool = event.get("hook_event_name"), event.get("tool_name")
    sid, turn = event.get("session_id"), event.get("turn_id")
    if not all(isinstance(s, str) and s for s in (sid, turn)):
        return
    root = Path(event.get("cwd") or os.getcwd()).resolve()
    folder = Path(os.environ.get("CODEX_HOME") or Path.home() / ".codex") / "harness-review-v2"
    prefix = "turn-v2-" + digest(sid, turn) + "-"
    if phase == "Stop":
        stop(root, folder, prefix)
        return
    data = event.get("tool_input")
    if phase not in {"PreToolUse", "PostToolUse"} or not isinstance(data, dict):
        return
    if tool in {"apply_patch", "Edit", "Write"} and phase == "PostToolUse":
        record(list(explicit_edits(root, tool, data)), folder, prefix)
    elif tool == "Bash" and event.get("tool_use_id") and not read_only(data.get("command")):
        baseline = folder / (prefix + "pre-" + digest(event["tool_use_id"]))
        if phase == "PreToolUse":
            before = snapshot(root)
            if before is not None and (before or any((p / ".git").exists() for p in (root, *root.parents))):
                prepare(folder)
                with baseline.open("x") as out:
                    json.dump({digest(p): v for p, v in before.items()}, out)
        elif baseline.is_file() and not baseline.is_symlink() and folder.resolve() == folder:
            before = json.loads(baseline.read_text())
            baseline.unlink()
            paths = [p for p, v in snapshot(root).items() if before.get(digest(p)) != v]
            record(paths, folder, prefix)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, AttributeError, TypeError, RuntimeError, subprocess.SubprocessError):
        # Neither a raw filesystem diagnostic nor a user's diff belongs in an automatic prompt.
        print(json.dumps({"systemMessage": "Review hook unavailable. Review the changes manually."}))
