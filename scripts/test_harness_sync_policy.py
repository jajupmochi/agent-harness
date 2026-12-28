#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Check the command's local preview and optional diagnostics. No live agent or remote is used."""
import os
from pathlib import Path
import re
import shlex
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
COMMAND = (ROOT / "commands/harness-sync.md").read_text(encoding="utf-8")


class HarnessSync(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix="sync checks ")
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.repo = self.home / "fixture repo"
        self.repo.mkdir()
        self.env = {"PATH": os.environ["PATH"], "HOME": str(self.home), "GIT_CONFIG_NOSYSTEM": "1",
                    "GIT_CONFIG_GLOBAL": os.devnull, "GIT_TERMINAL_PROMPT": "0",
                    "GIT_AUTHOR_NAME": "Fixture", "GIT_AUTHOR_EMAIL": "test@example.org",
                    "GIT_COMMITTER_NAME": "Fixture", "GIT_COMMITTER_EMAIL": "test@example.org"}

    def run_local(self, *args, stdin=""):
        return subprocess.run(args, cwd=self.repo, env=self.env, input=stdin, check=True,
                              capture_output=True, text=True).stdout

    def test_preview_is_local_and_preserves_unsaved_edits(self):
        """Run only reviewed Git reads from the example, never arbitrary Markdown as a shell script."""
        examples = re.findall(r"```bash\n(.*?)\n```", COMMAND, re.S)
        self.assertEqual(len(examples), 1, "provide one copyable, read-only preview")
        allowed = {
            ("rev-parse", "--show-toplevel"), ("status", "--short", "--branch"),
            ("rev-parse", "--verify", "HEAD"), ("rev-parse", "--symbolic-full-name", "@{upstream}"),
            ("rev-list", "--left-right", "--count", "HEAD...@{upstream}"),
            ("diff", "--no-ext-diff", "--no-textconv", "--name-status", "HEAD...@{upstream}", "--"),
        }
        parsed = [shlex.split(line) for line in examples[0].splitlines() if line.strip()]
        for args in parsed:
            self.assertEqual(args[:4], ["git", "--no-optional-locks", "-C", "$repo"])
            self.assertIn(tuple(args[4:]), allowed)

        # Build only disposable fixture refs. The configured remote is an absent local directory.
        self.run_local("git", "init", "--quiet", "-b", "main")
        tree = self.run_local("git", "mktree").strip()
        head = self.run_local("git", "commit-tree", tree, "-m", "test(sync): fixture baseline").strip()
        blob = self.run_local("git", "hash-object", "-w", "--stdin", stdin="new content").strip()
        other = self.run_local("git", "mktree", stdin=f"100644 blob {blob}\tupdated.md\n").strip()
        tip = self.run_local("git", "commit-tree", other, "-p", head, "-m", "test(sync): fixture change").strip()
        self.run_local("git", "update-ref", "refs/heads/main", head)
        self.run_local("git", "remote", "add", "origin", str(self.home / "absent"))
        self.run_local("git", "update-ref", "refs/remotes/origin/main", tip)
        self.run_local("git", "branch", "--set-upstream-to=origin/main", "main")
        (self.repo / "draft.txt").write_text("local draft", encoding="utf-8")

        def snapshot():
            return {p: p.read_bytes() for p in self.repo.rglob("*") if p.is_file()}

        before = snapshot()
        output = [self.run_local("git", "--no-optional-locks", "-C", str(self.repo), *args[4:]).strip()
                  for args in parsed]
        self.assertIn(str(self.repo.resolve()), output)
        self.assertTrue(any("?? draft.txt" in text for text in output))
        self.assertIn(head, output)
        self.assertIn("refs/remotes/origin/main", output)
        self.assertIn("0\t1", output)
        self.assertIn("A\tupdated.md", output)
        self.assertEqual(snapshot(), before, "preview must not mutate any file or Git ref")

    def test_no_legacy_session_override_or_automatic_mutations(self):
        """Guard against the prior unconditional pull, full deployment and per-session trigger list."""
        self.assertNotRegex(COMMAND, r"(?i)git (?:clone|[^\n]*pull\b)|--apply --agent claude|3\+ tasks")
        self.assertNotRegex(COMMAND, r"(?i)for the rest of this session|resolved model tier|active NOW|/clear\b")
        self.assertNotRegex(COMMAND, r"(?m)^allowed-tools:.*Bash|^!\s*`")

    def test_optional_diagnostics_do_not_deploy_or_file_feedback(self):
        """The documented dry run and feedback listing must resolve and leave the fixture untouched."""
        commands = ["node bin/deploy-skills.mjs --agent claude", "node bin/harness-feedback.mjs --list"]
        for command in commands:
            self.assertIn(f"`{command}`", COMMAND)
        for rel in ("bin/harness-feedback.mjs", "bin/deploy-skills.mjs", "bin/native-paths.cjs", "adapters/manifest.source.json"):
            dest = self.repo / rel
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / rel, dest)
        skill = self.repo / "skills/task-relationship-analysis/SKILL.md"
        skill.parent.mkdir(parents=True)
        skill.write_text("# Fixture\n", encoding="utf-8")
        before = set(self.home.rglob("*"))
        preview, queue = [self.run_local(*shlex.split(cmd)) for cmd in commands]
        self.assertIn("dry-run", preview)
        self.assertIn("claude/task-relationship-analysis", preview)
        self.assertIn("no open entries", queue)
        self.assertEqual(set(self.home.rglob("*")), before)


if __name__ == "__main__":
    unittest.main()
