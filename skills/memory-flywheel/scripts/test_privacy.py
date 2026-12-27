#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Run both real CLIs in synthetic projects. No real transcript or user config is needed."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
MARK = "synthetic_draft_canary"
TOKEN = "ghp_" + "syntheticOnly0000"


def exchange(tool="Edit", failed=False, call_id="edit-1"):
    return [
        {"type": "user", "message": {"content": MARK + " " + TOKEN}},
        {"type": "assistant", "message": {"content": [
            {"type": "thinking", "thinking": MARK},
            {"type": "text", "text": "Draft " + MARK},
            {"type": "tool_use", "id": call_id, "name": tool,
             "input": {"file_path": MARK + ".tex", "new_string": TOKEN}},
        ]}},
        {"type": "user", "message": {"content": [
            {"type": "tool_result", "tool_use_id": call_id, "content": MARK, "is_error": failed},
        ]}},
        {"type": "assistant", "message": {"content": "Reply " + MARK}},
    ]


class Privacy(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.project = self.root / "example"
        self.project.mkdir()
        self.tp = self.root / "session.jsonl"

    def hook(self, messages, enabled="1"):
        self.tp.write_text("".join(json.dumps(m) + "\n" for m in messages), encoding="utf-8")
        payload = {"session_id": MARK, "transcript_path": str(self.tp), "cwd": str(self.project),
                   "last_assistant_message": MARK}
        proc = subprocess.run([sys.executable, str(HERE / "supervise.py")], cwd=self.project,
                              env={**os.environ, "AGENT_HARNESS_MEM_SUPERVISE": enabled},
                              input=json.dumps(payload), text=True, capture_output=True, check=True)
        self.assertEqual(proc.stdout, "")
        self.assertNotIn(MARK, proc.stderr)
        return proc

    def test_quiet_when_disabled_or_no_successful_edit(self):
        """Empty, read-only, failed, pending and previously completed turns must write nothing."""
        for messages, enabled in [(exchange(), "0"), ([], "1"), (exchange("Read"), "1"),
                                  (exchange(failed=True), "1"), (exchange()[:2], "1"),
                                  (exchange() + exchange("Bash"), "1")]:
            with self.subTest(enabled=enabled, count=len(messages)):
                self.hook(messages, enabled)
                self.assertEqual(list(self.project.iterdir()), [])

    def test_enabled_only_records_counts_without_identifiers(self):
        """Even an opted-in Stop must never copy text to files, index, paths, state or errors."""
        self.hook(exchange())
        self.hook(exchange() + [{"type": "system", "text": MARK}])
        rounds = list(self.project.rglob("*-round.md"))
        self.assertEqual(len(rounds), 1)
        self.assertIn("Change: Edit=1", rounds[0].read_text())
        self.assertEqual(len(list(self.project.rglob("INDEX.md"))), 1)
        for f in self.project.rglob("*"):
            if f.is_file():
                for private in (MARK, TOKEN, "## User", "## Assistant", "## Tools"):
                    self.assertNotIn(private, f.name + f.read_text())
        original = rounds[0].read_bytes()
        self.hook(exchange() + exchange("Write", call_id="edit-2"))
        self.assertEqual(rounds[0].read_bytes(), original)
        self.assertEqual(len(list(self.project.rglob("*-round.md"))), 2)

    def test_latest_turn_after_long_history(self):
        """The previous 4000-line prefix limit must not replay an old edit at a later Stop."""
        self.hook(exchange() + [{"type": "system"}] * 4100 + exchange("Read"))
        self.assertEqual(list(self.project.iterdir()), [])

    def test_legacy_round_kept_searchable_without_republishing_its_title(self):
        """Reindexing must leave old rounds intact and avoid copying their prompt-derived fields."""
        folder = self.project / ".agent" / "memory" / "example"
        rounds = folder / "rounds"
        rounds.mkdir(parents=True)
        old = rounds / "0001-round.md"
        raw = f"---\nid: 0001\nkind: round\ntitle: {MARK}\nkeywords: [{TOKEN}]\n---\n## User\n{MARK}"
        old.write_text(raw, encoding="utf-8")
        self.hook(exchange())
        self.assertEqual(old.read_text(), raw)
        idx = (folder / "INDEX.md").read_text()
        self.assertNotIn(MARK, idx)
        self.assertNotIn(TOKEN, idx)
        self.assertIn("0001", idx)
        self.assertIn("0002", idx)
        recall = subprocess.run([sys.executable, str(HERE / "mem.py"), "recall", "--root", ".agent/memory",
                                 "--project", "example", "--query", MARK], cwd=self.project,
                                capture_output=True, text=True, check=True)
        self.assertIn(old.name, recall.stdout)
        self.assertNotIn(MARK, recall.stdout)

    def test_bad_stop_is_nonfatal_without_persistent_error_logs(self):
        """An invalid transcript may contain sensitive data even in an exception message."""
        self.tp.write_text(MARK)
        payload = {"session_id": MARK, "transcript_path": str(self.tp), "cwd": str(self.project)}
        proc = subprocess.run([sys.executable, str(HERE / "supervise.py")], cwd=self.project,
                              env={**os.environ, "AGENT_HARNESS_MEM_SUPERVISE": "1"},
                              input=json.dumps(payload), text=True, capture_output=True, check=True)
        self.assertIn("JSONDecodeError", proc.stderr)
        self.assertNotIn(MARK, proc.stderr + proc.stdout)
        self.assertEqual(list(self.project.iterdir()), [])

    def test_never_follows_linked_memory_folder(self):
        """A checkout containing a redirected memory directory must not write outside the project."""
        outside = self.root / "outside"
        outside.mkdir()
        (self.project / ".agent").symlink_to(outside, target_is_directory=True)
        self.hook(exchange())
        self.assertEqual(list(outside.iterdir()), [])

    def record(self, body, *args):
        return subprocess.run([sys.executable, str(HERE / "mem.py"), "record", "--project", "example",
                               "--kind", "decision", "--title", "Release", *args],
                              cwd=self.project, input=body, text=True, capture_output=True)

    def test_manual_refuses_transcripts_and_secrets_before_writing(self):
        """Reject accidental pastes in content and searchable metadata without echoing them."""
        for body, args in [
            ("## User\n" + MARK + "\n## Assistant\n" + MARK, []),
            ("Reasoning: " + MARK, []), (MARK, []),
            ("Decision: " + TOKEN, []), ("Evidence: password=" + MARK, []),
            ("Change: " + MARK * 30, []), ("Next: check", ["--keywords", TOKEN]),
            ("Change: fix", ["--title", "ok\n" + MARK]),
            ("Change: fix", ["--project", "../outside"]),
        ]:
            with self.subTest(length=len(body), option=args[:1]):
                proc = self.record(body, *args)
                self.assertNotEqual(proc.returncode, 0)
                for private in (MARK, TOKEN):
                    self.assertNotIn(private, proc.stderr + proc.stdout)
                self.assertEqual(list(self.project.iterdir()), [])

    def test_explicit_summary_is_recallable(self):
        """An approved concise handoff remains indexed and searchable."""
        body = "Decision: pin version\nEvidence: tests/result.txt\nChange: update widget\nNext: retest\n"
        proc = self.record(body)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        note = self.project / proc.stdout.strip()
        self.assertIn(body, note.read_text())
        self.assertIn("Release", (note.parents[1] / "INDEX.md").read_text())
        recall = subprocess.run([sys.executable, str(HERE / "mem.py"), "recall", "--project", "example",
                                 "--query", "widget"], cwd=self.project, capture_output=True, text=True,
                                check=True)
        self.assertIn(note.name, recall.stdout)


if __name__ == "__main__":
    unittest.main()
