#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Run the actual jq executable against temporary data, including valid false/null documents.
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

HOOK = Path.cwd() / "codex_jq_validate_json.sh"


class JsonHook(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.tmp = Path(temporary.name).resolve()
        self.root = self.tmp / "工程 目录"
        self.data = self.root / "data" / "private.json"
        self.data.parent.mkdir(parents=True)
        self.data.write_text('{"private":')
        self.locale = self.root / "locales" / "中文 文件.json"
        self.locale.parent.mkdir()
        self.locale.write_text("false")
        self.env = {"PATH": os.environ["PATH"], "HOME": str(self.tmp), "LANG": "C.UTF-8"}

    def call(self, name=None, tool="Write", data=None, phase="PostToolUse", **extras):
        event = dict(cwd=str(self.root), hook_event_name=phase, tool_name=tool,
                     tool_input=data or {"file_path": name or str(self.data)}, **extras)
        proc = subprocess.run([str(HOOK)], cwd=self.tmp, env=self.env, check=True, text=True,
                              input=json.dumps(event), capture_output=True)
        self.assertEqual(proc.stderr, "")
        if proc.stdout.strip():
            self.assertEqual(set(json.loads(proc.stdout)), {"systemMessage"})
            for token in ("private", "parse error", str(self.tmp), "reason", "decision", "continue"):
                self.assertNotIn(token, proc.stdout)
        return proc.stdout

    def test_invalid(self):
        """Empty, concatenated and malformed JSON each yield one stable nonblocking warning."""
        outputs = []
        for content in ('{"private":', "", "{} {}", "NaN", "[1,]"):
            self.data.write_text(content)
            outputs.append(self.call("data/private.json"))
            self.assertEqual(self.data.read_text(), content)
        self.assertEqual(len(set(outputs)), 1)
        self.assertIn("systemMessage", outputs[0])

    def test_valid(self):
        """False and null are single valid JSON documents. Do not rely on their truth value."""
        for content in ('{"message":"你好"}', 'false', 'null', '[]', '0'):
            self.locale.write_text(content)
            self.assertEqual(self.call(str(self.locale)), "")

    @unittest.skipUnless(shutil.which("jq"), "system jq not installed")
    def test_real_jq(self):
        """Observe the selected binary and delegate directly to the actual installed jq."""
        self.env["REAL_JQ"] = shutil.which("jq")
        self.env["PATH"] = str(self.tmp) + ":" + self.env["PATH"]
        wrapper = self.tmp / "jq"
        wrapper.write_text('#!/bin/sh\necho "$@" > "$HOME/seen"\nexec "$REAL_JQ" "$@"\n')
        wrapper.chmod(0o700)
        self.assertEqual(self.call(str(self.locale)), "")
        self.assertEqual((self.tmp / "seen").read_text().strip(), "empty")

    def test_patch(self):
        """Preserve full relative file names across command, legacy patch and rename headers."""
        self.locale.write_text('{"bad":]')
        for field in ("command", "patch"):
            for header in ("Add File", "Update File", "Move to"):
                patch = f"*** Begin Patch\n*** {header}: locales/{self.locale.name}\n*** End Patch"
                self.assertIn("systemMessage", self.call(tool="apply_patch", data={field: patch}))

    def test_scope(self):
        """Ignore sibling paths, links, unrelated JSON, data-like directory names and foreign tools."""
        outside = self.tmp / "data" / "outside.json"
        outside.parent.mkdir()
        outside.write_text("invalid")
        (self.root / "data" / "linked.json").symlink_to(outside)
        (self.root / "data" / "linked").symlink_to(outside.parent)
        for filename in ("package.json", "notdata/example.json", "data/message.txt"):
            path = self.root / filename
            path.parent.mkdir(exist_ok=True)
            path.write_text("invalid")
            self.assertEqual(self.call(str(path)), "")
        for name in (str(outside), "../data/outside.json", "data/linked.json",
                     "data/linked/outside.json", "data/private.json\n"):
            self.assertEqual(self.call(name), "")
        self.assertEqual(self.call(tool="Read"), "")
        self.assertEqual(self.call(phase="PreToolUse"), "")
        self.assertEqual(self.call(data={"ignored": True}, tool_response={"file_path": str(self.data)}), "")


unittest.main(verbosity=2)
PY
