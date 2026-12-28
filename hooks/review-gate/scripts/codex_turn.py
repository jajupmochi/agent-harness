# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Review only Codex edits attributed to a tool call in the current session and turn."""
import hashlib
import json
import os
from pathlib import Path
import re
import stat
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


# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
def git(cwd, *args, timeout=2):
    """Bound hook latency, avoid optional index writes and never echo Git stderr."""
    return subprocess.run(["git", "--no-optional-locks", "-c", "core.fsmonitor=false", *args],
                          cwd=cwd, capture_output=True, timeout=timeout, check=True).stdout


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
    if path.suffix not in CODE or ".." in path.parts or not path.is_relative_to(root) or path.is_symlink():
        return None
    try:
        if path.resolve() != path:
            return None
    except RuntimeError:  # A symlink loop in a parent on Python < 3.13.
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


# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
def unlinked_parent(parent, known):
    """Validate each ancestor once per scan, starting at the canonical Git root."""
    pending = []
    while parent not in known:
        if parent == parent.parent:
            return False  # Never walk past the validated root.
        pending.append(parent)
        parent = parent.parent
    safe = known[parent]
    for directory in reversed(pending):
        safe = safe and not directory.is_symlink()
        known[directory] = safe
    return safe


def snapshot(cwd):
    """For Bash only, compare names and stat metadata. Do not copy or read unrelated file contents."""
    # Keep time for the state file and the host's eight-second event deadline.
    deadline = time.monotonic() + 6
    try:
        root = Path(os.fsdecode(git(cwd, "rev-parse", "--show-toplevel").removesuffix(b"\n"))).resolve()
    except subprocess.CalledProcessError:
        return {}
    raw = git(root, "status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all",
              "--ignore-submodules=all", timeout=4)
    result = {}
    parents = {root: True}
    for i, item in enumerate(raw.split(b"\0")):
        if i % 128 == 0 and time.monotonic() > deadline:
            raise TimeoutError("snapshot deadline")
        if not item:
            continue
        # Porcelain v1 -z names are relative to the worktree, even from a subdirectory.
        name = os.fsdecode(item[3:])
        if os.path.splitext(name)[1] not in CODE or os.path.isabs(name) or ".." in name.split(os.sep):
            continue
        path = root / name
        if "\n" in str(path) or "\r" in str(path) or not unlinked_parent(path.parent, parents):
            continue
        try:
            meta = path.lstat()
        except (FileNotFoundError, NotADirectoryError):
            result[str(path)] = ["deleted"]
        else:
            if stat.S_ISREG(meta.st_mode):
                result[str(path)] = [meta.st_ino, meta.st_size, meta.st_mtime_ns]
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
    except (OSError, subprocess.TimeoutExpired):
        return ["Git branch unavailable, check repository state manually"]
    warnings = []
    if branch in (b"main", b"master", b"production") or branch.startswith(b"release/"):
        warnings.append("protected branch")
    # AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
    try:
        if paths and git(cwd, "--literal-pathspecs", "status", "--porcelain", "--ignore-submodules=all",
                         "--", *paths, timeout=4):
            warnings.append("uncommitted changes in edited files")
    except (OSError, subprocess.SubprocessError):
        warnings.append("Git status unavailable, check the edited files manually")
    try:
        recent = git(cwd, "log", "-5", "--format=%s")
    except subprocess.CalledProcessError:
        return warnings  # Newly initialized repositories have no commits.
    except (OSError, subprocess.TimeoutExpired):
        return warnings + ["Git history unavailable, check recent commits manually"]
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
    scoped = [p for p in paths if code_path(root, p)]
    files = [p for p in scoped if Path(p).is_file()]
    if len(paths) != len(files):
        warnings.append("review removed or moved code in the diff")
    if files:
        if CORE.is_symlink() or not CORE.is_file():
            raise ValueError("missing review core")
        with tempfile.TemporaryDirectory(dir=folder) as tmp:
            (Path(tmp) / "current.changed").write_text("\n".join(files) + "\n")
            env = dict(os.environ, RG_STATE_DIR=tmp, RG_SID="current", RG_BRIEF_FILE="", BASH_ENV="")
            run = subprocess.run(["bash", str(CORE)], cwd=CORE.parent, capture_output=True,
                                 env=env, check=False, timeout=45)
            if run.returncode or not run.stdout or run.stderr:
                warnings.append("review incomplete, check locally")
            elif b"**Deterministic checks FAILED" in run.stdout:
                warnings.append("local lint failed, check edited files")
    warnings.extend(risks(root, scoped))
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
                # Finish serialization before creating the file to minimize partial baselines.
                encoded = json.dumps({digest(p): v for p, v in before.items()}, separators=(",", ":"))
                with baseline.open("x") as out:
                    out.write(encoded)
        elif baseline.is_file() and not baseline.is_symlink() and folder.resolve() == folder:
            before = json.loads(baseline.read_text())
            baseline.unlink()
            paths = [p for p, v in snapshot(root).items() if before.get(digest(p)) != v]
            record(paths, folder, prefix)


if __name__ == "__main__":
    try:
        main()
    except (subprocess.TimeoutExpired, TimeoutError):
        print(json.dumps({"systemMessage": "Review check timed out. Verify this turn's edits manually."}))
    except subprocess.CalledProcessError:
        print(json.dumps({"systemMessage": "Git status unavailable. Check the affected edits manually."}))
    except (OSError, ValueError, AttributeError, TypeError, RuntimeError, subprocess.SubprocessError):
        # Neither a raw filesystem diagnostic nor a user's diff belongs in an automatic prompt.
        print(json.dumps({"systemMessage": "Review hook unavailable. Review the changes manually."}))
