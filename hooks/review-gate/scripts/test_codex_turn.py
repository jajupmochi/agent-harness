# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Regression coverage for phase-specific Codex review without starting a model."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

SCRIPTS = Path(__file__).resolve().parent
ENTRY = SCRIPTS.parents[2] / "scripts/codex_review_gate.sh"


class TurnReview(unittest.TestCase):
    def setUp(self):
        """Each test owns its HOME, Git data and executable search path."""
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.base = Path(temporary.name).resolve()
        self.root = self.base / "工作 目录"
        self.home = self.base / "home"
        self.profile = self.base / "custom home"
        for path in self.root, self.home, self.profile:
            path.mkdir()
        self.env = dict(PATH=os.environ["PATH"], HOME=str(self.home), CODEX_HOME=str(self.profile),
                        GIT_CEILING_DIRECTORIES=str(self.base), GIT_CONFIG_GLOBAL="/dev/null",
                        GIT_CONFIG_NOSYSTEM="1", LC_ALL="C.UTF-8", TMPDIR=str(self.base))
        self.state = self.profile / "harness-review-v2"

    def git(self, *args):
        subprocess.run(["git", *args], env=self.env, cwd=self.root, check=True, capture_output=True)

    def repo(self):
        """Pre-existing work and a nonconventional subject must not trigger an unrelated Stop."""
        self.git("init", "-q", "-b", "main")
        (self.root / "old.go").write_text("package old\n")
        self.git("add", "old.go")
        self.git("-c", "user.name=Fixture", "-c", "user.email=t@t", "commit",
                 "-m", "PRIVATE-COMMIT delete FROM test")
        (self.root / "old.go").write_text("package old\n// pre-existing edit\n")
        (self.root / "private.go").write_text("package private\n")

    def event(self, phase="Stop", tool=None, data=None, turn="turn-private", sid="id-private",
              call="tool-private", **extra):
        payload = dict(hook_event_name=phase, session_id=sid, turn_id=turn,
                       cwd=str(self.root), stop_hook_active=False, **extra)
        if tool:
            payload.update(tool_name=tool, tool_input=data or {}, tool_use_id=call)
        output = subprocess.run(["bash", str(ENTRY)], env=self.env, cwd=self.root, check=True,
                                input=json.dumps(payload), capture_output=True, text=True)
        self.assertEqual(output.stderr, "")
        response = json.loads(output.stdout) if output.stdout.strip() else {}
        # A continuation replaces a user request. A forced stop suppresses other checks.
        self.assertFalse({"continue", "decision", "reason", "stopReason"} & response.keys())
        for secret in ["PRIVATE-COMMIT", "private.go", "id-private", "PRIVATE-LINT", "secret-file"]:
            self.assertNotIn(secret, output.stdout)
        return response

    def edit(self, name=" 中文 文件.go", **kwargs):
        """Real apply_patch hook payloads use tool_input.command."""
        (self.root / name).write_text("package p\nfunc Example() {}\n")
        return self.event("PostToolUse", "apply_patch",
                          {"command": f"*** Begin Patch\n*** Add File: {name}\n+PRIVATE\n*** End Patch"},
                          **kwargs)

    def reminder(self, result):
        self.assertEqual(set(result), {"hookSpecificOutput"})
        self.assertEqual(result["hookSpecificOutput"]["hookEventName"], "PostToolUse")
        text = result["hookSpecificOutput"]["additionalContext"]
        for concept in ("security", "regression", "evidence", "exact output"):
            self.assertIn(concept, text)
        self.assertNotIn("PRIVATE", text)
        self.assertNotIn("TABLE", text)

    def test_no_edit_no_state(self):
        """Even protected branches, old bad subjects and unrelated user changes are quiet."""
        self.repo()
        self.assertEqual(self.event(), {})
        self.assertFalse(self.state.exists())

    def test_clean_tree(self):
        """Clean Git sessions stay silent instead of printing a report on every answer."""
        self.git("init", "-q", "-b", "main")
        self.assertEqual(self.event(), {})

    def test_explicit_paths_and_stop(self):
        """Use only the event's paths, retain real Git risk warnings and consume them once."""
        self.repo()
        rogue = self.root / "hooks/review-gate/scripts/core.sh"
        rogue.parent.mkdir(parents=True)
        rogue.write_text('echo wrong > "$HOME/wrong"\n')
        self.reminder(self.edit())
        self.assertEqual(self.edit("another.go", call="another"), {})
        records = [p for p in self.state.rglob("*") if p.is_file()]
        self.assertTrue(records)
        for record in records:
            self.assertNotIn("private", record.name)
            self.assertNotIn("private.go", record.read_text())
            self.assertNotIn("PRIVATE", record.read_text())
            self.assertEqual(record.stat().st_mode & 0o077, 0)
        self.assertEqual(self.event(turn="independent"), {})
        self.assertEqual(self.event(sid="different"), {})
        message = self.event()["systemMessage"]
        for hint in ("protected branch", "uncommitted", "conventional", "destructive"):
            self.assertIn(hint, message)
        self.assertEqual(self.event(), {})
        self.assertFalse((self.home / "wrong").exists())
        self.assertFalse((self.home / ".codex").exists())
        self.assertFalse(any(self.state.rglob("*")))

    def test_unknown_tool_readonly_and_docs(self):
        """Read-only shell calls do not scan Git or leave files. Tool aliases must be exact."""
        self.repo()
        trap = self.base / "git"
        trap.write_text('#!/bin/sh\ntouch "$HOME/git-ran"\nexit 1\n')
        trap.chmod(0o700)
        self.env["PATH"] = str(self.base) + ":" + self.env["PATH"]
        for phase in ("PreToolUse", "PostToolUse"):
            for command in ("git status --short", "cat private.go", "rg name src", "ls -la"):
                self.assertEqual(self.event(phase, "Bash", {"command": command}), {})
        for tool in ("BashExtra", "mcp__server__Write", "Read", "NotEdit"):
            self.assertEqual(self.event("PostToolUse", tool, {"file_path": "old.go"}), {})
        self.assertEqual(self.edit("readme.md"), {})
        self.assertEqual(self.event(), {})
        self.assertFalse((self.home / "git-ran").exists())
        self.assertFalse(self.state.exists())

    def test_shell_changes(self):
        """Real edits of already-dirty files count. A staged file owned by the user does not."""
        self.repo()
        self.git("add", "private.go")
        cmd = {"command": "printf changed > old.go"}
        self.assertEqual(self.event("PreToolUse", "Bash", cmd), {})
        self.assertEqual(self.event("PostToolUse", "Bash", cmd), {})
        self.assertEqual(self.event(), {})
        self.event("PreToolUse", "Bash", cmd)
        (self.root / "old.go").write_text("package changed\n")
        self.reminder(self.event("PostToolUse", "Bash", cmd))
        self.assertIn("protected branch", self.event()["systemMessage"])

    # AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
    def install_git_wrapper(self, script):
        """Alter only Git status in this disposable profile."""
        self.env["REAL_GIT"] = shutil.which("git")
        wrapper = self.base / "git"
        wrapper.write_text('#!/bin/sh\ncase " $* " in\n  *" status "*) ' + script +
                           ' ;;\nesac\nexec "$REAL_GIT" "$@"\n')
        wrapper.chmod(0o700)
        self.env["PATH"] = str(self.base) + ":" + self.env["PATH"]

    def test_slow_status_still_attributes_edit(self):
        """A slow first scan must not lose the matching PostToolUse event."""
        self.repo()
        self.install_git_wrapper('if [ ! -e "$HOME/warm" ]; then touch "$HOME/warm"; sleep 2.2; fi')
        cmd = {"command": "printf changed > old.go"}
        self.assertEqual(self.event("PreToolUse", "Bash", cmd), {})
        (self.root / "old.go").write_text("package changed\n")
        self.reminder(self.event("PostToolUse", "Bash", cmd))
        self.assertIn("uncommitted", self.event()["systemMessage"])

    def test_shell_snapshot_with_cyclic_links(self):
        """A cyclic untracked link must not break review of regular files beside it."""
        self.repo()
        nested = self.root / "cache" / "many"
        nested.mkdir(parents=True)
        for number in range(100):
            (nested / f"{number}.py").write_text("pass\n")
        (nested / "cycle.py").symlink_to("cycle.py")
        cmd = {"command": "fixture edit"}
        self.assertEqual(self.event("PreToolUse", "Bash", cmd), {})
        (nested / "2.py").write_text("if True:\n")
        self.reminder(self.event("PostToolUse", "Bash", cmd))
        records = list(self.state.glob("*-files"))
        self.assertEqual(len(records), 1)
        self.assertEqual(json.loads(records[0].read_text()), [str(nested / "2.py")])
        self.assertIn("lint failed", self.event()["systemMessage"])

    def test_git_status_failure_preserves_review(self):
        """A Git problem must not discard a local lint failure or print Git stderr."""
        self.repo()
        self.install_git_wrapper('echo PRIVATE-LINT >&2; exit 128')
        self.reminder(self.edit("bad.py"))
        (self.root / "bad.py").write_text("if True:\n")
        message = self.event()["systemMessage"]
        for warning in ("lint failed", "protected branch", "Git status unavailable"):
            self.assertIn(warning, message)
        self.assertEqual(self.event(), {})

    def test_stop_in_other_repository_does_not_send_foreign_paths_to_git(self):
        self.repo()
        self.reminder(self.edit())
        self.root = self.base / "other"
        self.root.mkdir()
        self.repo()
        self.assertEqual(self.edit("second.go"), {})
        message = self.event()["systemMessage"]
        self.assertIn("uncommitted changes", message)
        self.assertIn("review removed or moved code", message)
        self.assertNotIn("unavailable", message)

    def test_shell_snapshot_rechecks_parent_links_each_time(self):
        self.repo()
        subdir = self.root / "src"
        subdir.mkdir()
        (subdir / "old.py").write_text("pass\n")
        self.git("add", "src/old.py")
        cmd = {"command": "fixture replace"}
        self.assertEqual(self.event("PreToolUse", "Bash", cmd), {})
        subdir.rename(self.home / "elsewhere")
        subdir.symlink_to(self.home / "elsewhere")
        (subdir / "old.py").write_text("not valid python\n")
        self.assertEqual(self.event("PostToolUse", "Bash", cmd), {})
        self.assertEqual(self.event(), {})

    def test_snapshot_failure_is_specific_and_never_creates_an_empty_baseline(self):
        self.repo()
        self.install_git_wrapper('echo PRIVATE-LINT >&2; exit 128')
        cmd = {"command": "fixture edit"}
        message = self.event("PreToolUse", "Bash", cmd)["systemMessage"]
        self.assertIn("Git status unavailable", message)
        self.assertNotIn("Review hook unavailable", message)
        self.assertEqual(self.event("PostToolUse", "Bash", cmd), {})
        self.assertFalse(list(self.state.glob("turn-v2-*")))

    def test_old_directory_is_untouched(self):
        """An older shared profile may be group writable. Leave all old ownership and content alone."""
        old = self.profile / "review-state"
        old.mkdir()
        old.chmod(0o775)
        marker = old / "old.changed"
        marker.write_text("legacy")
        self.reminder(self.edit())
        self.assertEqual(self.state.stat().st_mode & 0o777, 0o700)
        self.assertEqual(self.event(), {})
        self.assertEqual(old.stat().st_mode & 0o777, 0o775)
        self.assertEqual(list(old.iterdir()), [marker])
        self.assertEqual(marker.read_text(), "legacy")

    def test_without_git_and_deleted_path(self):
        """Explicit edits in unversioned folders and deleted code still need reasoning."""
        self.reminder(self.edit())
        self.assertEqual(self.event(), {})
        self.reminder(self.event("PostToolUse", "apply_patch",
                                 {"command": "*** Begin Patch\n*** Delete File: deleted.go\n*** End Patch"}))

    def test_replaced_symlinks_and_untrusted_paths(self):
        """Never follow project symlinks, a redirected state directory or embedded newlines."""
        external = self.home / "secret-file.go"
        external.write_text("package p\n")
        (self.root / "linked.go").symlink_to(external)
        for name in ("linked.go", str(external), "a\nb.go", "../home/secret-file.go"):
            self.assertEqual(self.event("PostToolUse", "Write", {"file_path": name}), {})
        self.assertFalse(self.state.exists())
        self.state.symlink_to(self.home)
        self.assertIn("systemMessage", self.edit(sid="../../bad"))
        self.assertEqual(list(self.home.iterdir()), [external])

    def test_lint_is_local_and_scoped(self):
        """A deterministic failure survives without exposing the output or prompting another turn."""
        self.repo()
        (self.root / "unrelated.py").write_text("pass\n")
        linter = self.base / "ruff"
        linter.write_text('#!/bin/sh\nprintf "%s\\n" "$@" >> "$HOME/paths"\necho PRIVATE-LINT\nexit 1\n')
        linter.chmod(0o700)
        self.env["PATH"] = str(self.base) + ":" + self.env["PATH"]
        self.reminder(self.edit("secret-file.py"))
        self.assertIn("failed", self.event()["systemMessage"])
        paths = (self.home / "paths").read_text()
        self.assertIn("secret-file.py", paths)
        self.assertNotIn("unrelated.py", paths)
        self.assertEqual(self.event(), {})


if __name__ == "__main__":
    unittest.main(verbosity=2)
