#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# The local spy records the Ruff CLI contract. Actual syntax checking runs with no Ruff installed.
set -eu
cd "$(dirname "$0")"
exec python3 -I - <<'PY'
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

HOOK = Path.cwd() / "codex_ruff_format_on_edit.sh"


class PythonHook(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.tmp = Path(directory.name).resolve()
        self.root, self.bin = self.tmp / "工程 目录", self.tmp / "bin"
        self.root.mkdir()
        self.bin.mkdir()
        self.env = dict(PATH=str(self.bin) + ":/usr/bin:/bin", HOME=str(self.tmp), LANG="C.UTF-8")
        self.py = self.root / " 中文 private.py"
        self.py.write_text("items=[1,2,3]\n")
        self.log = self.tmp / "calls"
        for name in ("uv", "uvx"):
            path = self.bin / name
            path.write_text('#!/bin/sh\necho downloader >> "$HOME/calls"\nexit 127\n')
            path.chmod(0o700)
        self.ruff = self.bin / "ruff"
        self.ruff.write_text("""#!/bin/bash
echo "$*" >> "$HOME/calls"
file="\x24{!#}"
if [[ $1 == format && " $* " != *" --check "* ]]; then echo '# formatted' >> "$file"; fi
if [[ " $* " == *" --fix "* ]]; then echo '# fixed' >> "$file"; fi
if [[ -f "$HOME/fail" ]]; then echo private-lint-fragment >&2; exit 1; fi
""")
        self.ruff.chmod(0o700)

    def call(self, *args, tool="Edit", data=None, phase="PostToolUse", **extras):
        payload = dict(hook_event_name=phase, cwd=str(self.root), tool_name=tool,
                       tool_input=data or {"file_path": str(self.py)}, **extras)
        proc = subprocess.run([str(HOOK), *args], input=json.dumps(payload), env=self.env, cwd=self.tmp,
                              text=True, capture_output=True, check=True)
        self.assertEqual(proc.stderr, "")
        if proc.stdout.strip():
            self.assertEqual(set(json.loads(proc.stdout)), {"systemMessage"})
            self.assertNotIn("private", proc.stdout)
            self.assertNotIn(str(self.tmp), proc.stdout)
        return proc.stdout

    def calls(self):
        return self.log.read_text().splitlines() if self.log.exists() else []

    def test_readonly_default(self):
        """Do not apply configuration-based fixes, write caches or trust payload flags."""
        original = self.py.read_bytes()
        self.assertEqual(self.call(fix=True, format=True), "")
        self.assertEqual(self.py.read_bytes(), original)
        calls = self.calls()
        self.assertEqual(len(calls), 2)
        self.assertIn("--check", next(x for x in calls if x.startswith("format ")))
        self.assertIn("--no-fix", next(x for x in calls if x.startswith("check ")))
        for line in calls:
            self.assertIn("--isolated", line)
            self.assertIn("--no-cache", line)

    def test_opt_in(self):
        """Formatting and lint fixes have independent trusted-command switches."""
        self.call("--format")
        self.assertEqual(self.py.read_text(), "items=[1,2,3]\n# formatted\n")
        self.call("--fix")
        self.assertEqual(self.py.read_text(), "items=[1,2,3]\n# formatted\n# fixed\n")
        self.assertIn("--no-unsafe-fixes", next(x for x in self.calls() if " --fix " in x))

    def test_patch_and_error(self):
        """Real Codex patch headers use command. Return only a fixed warning and ignore response paths."""
        (self.tmp / "fail").touch()
        patch = f"*** Begin Patch\n*** Add File: {self.py.name}\n+print(1)\n*** End Patch"
        msg = self.call(tool="apply_patch", data={"command": patch},
                        tool_response={"file_path": str(self.py)})
        self.assertIn("systemMessage", msg)
        self.assertEqual(len(self.calls()), 2)
        self.assertTrue(all(x.endswith(str(self.py)) for x in self.calls()))

    def test_missing_ruff_and_real_syntax_check(self):
        """No uv, uvx or executable imports. A syntax error must still be detected locally."""
        self.ruff.unlink()
        # Hide any system Ruff while keeping the actual Bash and Python binaries.
        for name in ("bash", "python3", "dirname"):
            (self.bin / name).symlink_to(shutil.which(name))
        self.env["PATH"] = str(self.bin)
        self.py.write_text('raise RuntimeError("private")\n')
        self.assertEqual(self.call(), "")
        self.py.write_text("def private(:\n")
        self.assertIn("systemMessage", self.call())
        self.assertIn("systemMessage", self.call("--format"))
        self.assertFalse(list(self.root.glob("__pycache__")))
        self.assertEqual(self.calls(), [])

    def test_failed_edit_never_grants_mutation(self):
        """No implicit repair of a file whose edit failed or a non-patch containing header text."""
        self.call("--format", tool_response={"success": False})
        self.call("--fix", tool_response={"error": "failed"})
        self.call("--format", tool="apply_patch", data={"command": f"*** Update File: {self.py.name}\n"})
        self.assertEqual(self.calls(), [])

    def test_scope(self):
        """Reject arbitrary event values, reparse tricks, links, sibling paths and response-only paths."""
        outside = self.tmp / "private.py"
        outside.write_text("untouched\n")
        (self.root / "link.py").symlink_to(outside)
        (self.root / "alias").symlink_to(self.tmp)
        os.link(outside, self.root / "hard.py")
        for name in [str(outside), "../private.py", "link.py", "alias/private.py", "hard.py",
                     "bad\nprivate.py", "a.txt", "missing.py"]:
            self.assertEqual(self.call("--format", data={"file_path": name}), "")
        self.call("--format", tool="MCPWrite")
        self.call("--format", phase="PreToolUse")
        self.call("--format", data={"ignored": True}, tool_response={"filePath": str(self.py)})
        self.assertEqual(self.calls(), [])
        self.assertEqual(outside.read_text(), "untouched\n")


unittest.main(verbosity=2)
PY
