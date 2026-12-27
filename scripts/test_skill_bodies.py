#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Static instruction regressions and real local resource checks. No model behavior is inferred."""
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SKILLS = Path(__file__).resolve().parents[1] / "skills"


def body(directory):
    """Strip routing metadata so a corrected description cannot hide a contradictory workflow."""
    text = (directory / "SKILL.md").read_text(encoding="utf-8")
    instructions = text.split("\n---\n", 1)[1]
    # Attribution identifies the author, never a routing decision.
    return re.sub(r"(?m)^<!-- AI-Provenance: [^\n]* -->$", "", instructions)


def resources(directory):
    """Resolve file references from the physical skill, including a user-level directory link."""
    names = re.findall(r"`((?:\.\./|references/|scripts/)[^\s`]+\.(?:md|py|sh))`", body(directory))
    return [(directory.resolve() / name).resolve(strict=True) for name in names]


class SkillBodies(unittest.TestCase):
    def test_no_task_count_gate(self):
        """Three independent edits must not force the former all-pairs prerequisite."""
        text = body(SKILLS / "task-relationship-analysis")
        self.assertNotRegex(text, r"(?i)3\+ tasks|only then execute|makes .* a required first step")

    def test_optional_matrix_script_is_reachable_and_lists_each_pair_once(self):
        """Exercise the documented script through a skill link, including spaces and stdin."""
        with tempfile.TemporaryDirectory(prefix="linked skill ") as tmp:
            alias = Path(tmp) / "relationships"
            alias.symlink_to(SKILLS / "task-relationship-analysis", target_is_directory=True)
            script = SKILLS / "task-relationship-analysis/scripts/scaffold.py"
            self.assertIn(script, resources(alias))
            run = subprocess.run([sys.executable, "-I", "-B", str(script)], text=True, check=True,
                                 cwd=tmp, input="schema\nreader\nwriter\n", capture_output=True)
            pairs = re.findall(r"\((\d+)\) × \((\d+)\)", run.stdout)
            self.assertCountEqual(pairs, [("1", "2"), ("1", "3"), ("2", "3")])
            self.assertEqual(list(Path(tmp).iterdir()), [alias])

    def test_visual_has_no_model_table_install_or_guess_score(self):
        """Both surfaces used to prescribe one vendor or an unmeasured visual percentage."""
        for name in ["verify-visual", "general/verify-visual"]:
            with self.subTest(name=name):
                text = body(SKILLS / name)
                self.assertNotRegex(text, r"(?i)GPT-\d|DeepSeek V|DeepSeek R\d|Claude Opus|always available")
                self.assertNotRegex(text, r"(?i)chrome-devtools MCP|npx |VISUAL_VERIFY_URL|\d+% match|8-iteration")
        # Explicit Codex skill injection is detected using this actual heading.
        self.assertIn("\n# verify-visual\n", body(SKILLS / "verify-visual"))

    def test_detailed_verification_is_optional_and_reachable(self):
        """The linked wrapper must resolve the shared resource without importing a second plugin."""
        with tempfile.TemporaryDirectory(prefix="two entry points ") as tmp:
            wrapper = Path(tmp) / "code-verifier"
            wrapper.symlink_to(SKILLS / "code-verifier", target_is_directory=True)
            canonical = SKILLS / "general/code-verifier"
            self.assertIn(canonical / "SKILL.md", resources(wrapper))
            self.assertIn(canonical / "references/evidence-checks.md", resources(canonical))
            for directory in [wrapper, canonical]:
                text = body(directory)
                self.assertNotRegex(text, r"(?i)completely before using|superpowers:|about to write a paper number")
                self.assertNotIn("except: pass", text)

    def test_shared_instructions_resolve_from_installed_links(self):
        """Opening a linked entry via a host must not strand references outside the skill tree."""
        with tempfile.TemporaryDirectory(prefix="host links ") as tmp:
            for name in ("code-verifier", "verify-visual", "task-relationship-analysis"):
                alias = Path(tmp) / name
                alias.symlink_to(SKILLS / name, target_is_directory=True)
                with self.subTest(name=name):
                    files = resources(alias)
                    self.assertTrue(files)
                    for file in files:
                        self.assertTrue(file.is_relative_to(SKILLS) and file.is_file())
                        self.assertTrue(file.read_text(encoding="utf-8").strip())


if __name__ == "__main__":
    unittest.main()
