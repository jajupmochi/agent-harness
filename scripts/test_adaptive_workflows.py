#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Regression checks for optional workflow guidance and the tools it actually calls."""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SKILLS = Path(__file__).resolve().parents[1] / "skills"
PLIB = SKILLS / "prompt-library/scripts/plib.py"
MIGRATE = SKILLS / "claude-desktop-sessions/scripts/migrate.py"


def body(name):
    return (SKILLS / name / "SKILL.md").read_text(encoding="utf-8").split("\n---\n", 1)[1]


class WorkflowExamples(unittest.TestCase):
    """Protect against known false triggers, without measuring model behavior."""

    def test_optional_workflows(self):
        self.assertNotIn("Auto-selects", body("task-orchestrator"))
        self.assertNotIn("READ THE ENTRY FIRST", body("prompt-library"))
        self.assertNotIn("Re-check periodically", body("tui-installer"))
        self.assertNotRegex(body("general/long-running-tasks"),
                            r"→ background subagent|Use a cron|run it yourself|Costs no tokens")
        self.assertIn("scripts/scaffold.py", body("task-relationship-analysis"))
        self.assertIn("catalog", body("agent-harness-general"))
        self.assertIn("--fuzzy", body("memory-flywheel"))

    def test_research_templates_match_current_repository(self):
        fix = body(".task-orchestrator-templates/workflow-fix")
        self.assertNotRegex(fix, r"\d+\. Push|both main AND|needs NODE_OPTIONS")
        self.assertIn("authorization", fix.lower())
        audit = body(".task-orchestrator-templates/feature-audit")
        self.assertIn("manifest.source.json", audit)
        self.assertIn("OpenCode", audit)
        self.assertNotIn("ls skills/*/SKILL.md", audit)

    def test_operational_examples(self):
        self.assertNotIn("show the line", body("general/privacy-redact"))
        self.assertNotIn("grep -nE", body("general/privacy-redact"))
        for n in ("system-cleanup", "linux-freeze-triage"):
            folder = SKILLS / "general" / n
            for script in folder.glob("*.sh"):
                subprocess.run(["bash", "-n", script], check=True)
            text = body("general/" + n) + "\n".join(p.read_text() for p in folder.glob("*.sh"))
            self.assertNotRegex(text, r"100% safe|sudo ntfsfix|No entries.*never (slept|suspended)|"
                                      r"it is NOT sleep|pkill -f|\|\| rm -rf")
        self.assertIn("authorization", body("general/linux-freeze-triage"))

    def test_local_privacy_example_emits_only_line_numbers(self):
        # Pass the documented awk program as a single argument without evaluating the guide as a shell script.
        program, = [line.strip() for line in body("general/privacy-redact").splitlines()
                    if line.strip().startswith("awk '")]
        awk = program.split("'")[1]
        run = subprocess.run(["awk", awk], input="ordinary prose\ndummy@example.test\n/mnt/dummy\n",
                             check=True, text=True, capture_output=True)
        self.assertEqual(run.stdout, "2\n3\n")

    def test_cleanup_empty_input_never_refreshes_sudo(self):
        with tempfile.TemporaryDirectory() as home:
            # Empty, private search path. No install, cleanup or system privilege commands exist here.
            d = Path(home)
            for tool in ("df", "awk", "sudo"):
                p = d / tool
                p.write_text("#!/bin/sh\necho \"$0\" >> \"$HOME/calls\"\nexit 1\n")
                p.chmod(0o700)
            result = subprocess.run(["/bin/bash", str(SKILLS / "general/system-cleanup/cleanup.sh")],
                           env={"HOME": home, "PATH": home}, input="", capture_output=True,
                           text=True, timeout=5)
            self.assertEqual(result.returncode, 2)
            self.assertFalse((d / "calls").exists())

    def test_no_echo_and_no_unrequested_saved_copy(self):
        with tempfile.TemporaryDirectory() as home:
            root = Path(home) / "library"
            for command in (["scan"], ["add", "--root", str(root), "--title", "Demo"]):
                run = subprocess.run([sys.executable, "-I", "-B", PLIB, *command], env={"HOME": home},
                                     input="Contact dummy@example.test\n", text=True, capture_output=True)
                self.assertEqual(run.returncode, 1)
                self.assertIn("email address", run.stderr)
                self.assertNotIn("dummy@example.test", run.stderr + run.stdout)
                self.assertFalse(root.exists())

    def test_existing_prompt_and_linked_mining_location(self):
        with tempfile.TemporaryDirectory() as home:
            root = Path(home) / "library"
            base = [sys.executable, "-I", "-B", PLIB]

            def run(*args, data=""):
                return subprocess.run([*base, *args, "--root", root], env={"HOME": home},
                                      input=data, capture_output=True, text=True)

            self.assertEqual(run("add", "--title", "Check", data="first").returncode, 0)
            original = root / "prompts" / "check.md"
            self.assertNotEqual(run("add", "--title", "Check!", data="second").returncode, 0)
            self.assertIn("first", original.read_text())
            link = Path(home) / "alias"
            link.symlink_to(root, target_is_directory=True)
            self.assertNotEqual(run("mine", "--out", link / "scratch", "--source", "codex").returncode, 0)
            self.assertFalse((root / "scratch").exists())

    def test_desktop_registration(self):
        with tempfile.TemporaryDirectory() as home:
            reg = Path(home) / "registry"
            reg.mkdir()
            source = Path(home) / ".claude/projects/demo"
            source.mkdir(parents=True)

            def session(sid, day):
                (source / f"{sid}.jsonl").write_text(json.dumps({
                    "type": "user", "cwd": "/", "timestamp": f"2026-01-{day:02d}T05:01:00Z",
                    "message": {"content": "PrivateTestPhrase"},
                }) + "\n")

            def run(*args):
                p = subprocess.run([sys.executable, "-I", "-B", MIGRATE, "--registry", reg, *args],
                                   env={"HOME": home}, text=True, capture_output=True)
                self.assertNotIn("PrivateTestPhrase", p.stdout + p.stderr)
                return p

            session("item-1", 1)
            self.assertIn("item-1", run("--list").stdout)
            self.assertEqual(run("--pick", "1").returncode, 0)
            self.assertNotEqual(run("--session", "", "--apply").returncode, 0)
            self.assertNotEqual(run("--only", "", "--apply").returncode, 0)
            self.assertNotEqual(run("--pick", "", "--apply").returncode, 0)
            (source / "alias.jsonl").symlink_to(source / "item-1.jsonl")
            self.assertIn("would write 0", run("--session", "alias").stdout)
            session("item-2", 2)
            self.assertNotEqual(run("--pick", "1", "--expect-ids", "item-1", "--apply").returncode, 0)
            self.assertEqual(list(reg.iterdir()), [])
            self.assertEqual(run("--pick", "2", "--expect-ids", "item-1", "--apply").returncode, 0)
            record, = reg.glob("local_*.json")
            self.assertNotIn("PrivateTestPhrase", record.read_text())
            data = json.loads(record.read_text())
            self.assertEqual(data["cliSessionId"], "item-1")
            self.assertNotIn("permissionMode", data)
            self.assertEqual(record.stat().st_mode & 0o077, 0)
            self.assertIn("would write 0", run("--session", "item-1").stdout)


if __name__ == "__main__":
    unittest.main()
