#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Independent package checks, not a simulation of either client's catalog or model."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import unittest

import yaml  # Test only. The exporter and the generated skill have no third-party dependencies.

CLI = Path(__file__).with_name("export-skill-sample.py").resolve()


def inspect_bundle(root):
    """Check exactly the subset exported here, using real YAML and a single directory level."""
    files = list(root.glob("*/SKILL.md"))
    if len(files) != 1:
        raise ValueError("expected exactly one direct bundle")
    file = files[0]
    parts = file.read_text(encoding="utf-8").split("---\n", 2)
    if len(parts) != 3 or parts[0] or not parts[2].strip():
        raise ValueError("missing header or body")
    fields = yaml.safe_load(parts[1])
    if not isinstance(fields, dict) or set(fields) != {"name", "description"}:
        raise ValueError("expected minimal metadata")
    name, description = fields["name"], fields["description"]
    if not isinstance(name, str) or name != file.parent.name or len(name) > 64 or not re.fullmatch(
            r"[a-z0-9]+(?:-[a-z0-9]+)*", name):
        raise ValueError("invalid name")
    if not isinstance(description, str) or not 1 <= len(description.strip()) <= 1024:
        raise ValueError("invalid description")
    return file


class Portability(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix="skill sample ")
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.home = self.base / "home"
        self.dest = self.base / "temp"
        self.home.mkdir()
        self.dest.mkdir()

    def export(self, *args):
        return subprocess.run([sys.executable, "-I", "-S", str(CLI), *args], cwd=self.home,
                              env={**os.environ, "HOME": str(self.home), "TMPDIR": str(self.dest)},
                              text=True, capture_output=True)

    def test_bundles_have_identical_content_in_documented_project_roots(self):
        """A shared body must not drift or ship sidecars, scripts or links to local resources."""
        proc = self.export()
        self.assertEqual(proc.returncode, 0, proc.stderr)
        project = Path(json.loads(proc.stdout)["project"])
        self.assertEqual(project.parent, self.dest.resolve())
        workbuddy = inspect_bundle(project / ".codebuddy/skills")
        dsh = inspect_bundle(project / ".dsh/skills")
        self.assertEqual(workbuddy.parent.name, "sentence-polish")
        self.assertEqual(dsh.read_bytes(), workbuddy.read_bytes())
        self.assertEqual({p for p in project.rglob("*") if p.is_file()}, {workbuddy, dsh})
        self.assertFalse(any(p.is_symlink() for p in project.rglob("*")))
        self.assertEqual(list(self.home.iterdir()), [])

    def test_repeated_exports_are_new_and_cannot_target_a_live_project(self):
        """Re-exporting must preserve a user's prior sample, even when given a destination flag."""
        first = self.export()
        self.assertEqual(first.returncode, 0, first.stderr)
        old = Path(json.loads(first.stdout)["project"])
        original = inspect_bundle(old / ".dsh/skills")
        original.write_text("local edit", encoding="utf-8")
        second = self.export()
        self.assertEqual(second.returncode, 0, second.stderr)
        self.assertNotEqual(old, Path(json.loads(second.stdout)["project"]))
        refused = self.export("--output", str(self.home))
        self.assertNotEqual(refused.returncode, 0)
        self.assertEqual(original.read_text(), "local edit")
        self.assertEqual(len(list(self.dest.iterdir())), 2)
        self.assertEqual(list(self.home.iterdir()), [])

    def test_negative_controls(self):
        """Reject a nested bundle, mismatched name, YAML boolean description and missing body."""
        for i, (directory, name, description, body) in enumerate([
            ("extra/demo", "demo", "Example", "Text"),
            ("demo", "other", "Example", "Text"),
            ("demo", "demo", "false", "Text"),
            ("demo", "demo", "Example", ""),
        ]):
            with self.subTest(case=i):
                root = self.base / str(i)
                folder = root / directory
                folder.mkdir(parents=True)
                (folder / "SKILL.md").write_text(
                    f"---\nname: {name}\ndescription: {description}\n---\n{body}", encoding="utf-8")
                with self.assertRaises(ValueError):
                    inspect_bundle(root)


if __name__ == "__main__":
    unittest.main()
