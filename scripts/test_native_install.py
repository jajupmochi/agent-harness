# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Exercise both JS entry points through the CLI. Git only sees a local fixture."""
import json
import os
import shutil
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
UPSTREAM = "https://github.com/jajupmochi/agent-harness.git"


class NativeInstall(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="native skills ")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.home = self.root / "home"
        self.home.mkdir()
        self.claude = self.root / "Claude ${literal} $(false)"
        self.xdg = self.root / "custom config"
        self.clone = self.claude / "agent-harness"
        self.link = self.claude / "skills/init-agent-config"
        origin = self.root / "origin"
        source = origin / "setup/init-agent-config/SKILL.md"
        source.parent.mkdir(parents=True)
        source.write_text("fixture")
        self.env = dict(PATH=os.environ["PATH"], HOME=str(self.home), CLAUDE_CONFIG_DIR=str(self.claude),
                        XDG_CONFIG_HOME=str(self.xdg), GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1",
                        GIT_ALLOW_PROTOCOL="file", GIT_CONFIG_COUNT="1", GIT_TERMINAL_PROMPT="0",
                        GIT_CONFIG_KEY_0=f"url.{origin.as_uri()}.insteadOf", GIT_CONFIG_VALUE_0=UPSTREAM)
        self.git(origin, "init", "-q")
        self.git(origin, "add", "setup")
        self.git(origin, "-c", "user.name=fixture", "-c", "user.email=test@example.org", "commit", "-qm", "test")

    def git(self, cwd, *args):
        subprocess.run(["git", "-C", cwd, *args], env=self.env, check=True, capture_output=True)

    def invoke(self, *args, entry="install.js", ok=True):
        p = subprocess.run(["node", ROOT / "bin" / entry, *args], cwd=self.root, env=self.env,
                           capture_output=True, timeout=20, text=True)
        self.assertEqual(p.returncode == 0, ok, p.stdout + p.stderr)
        return p.stdout + p.stderr

    def deploy(self, *args, **kwargs):
        return self.invoke(*args, entry="deploy-skills.mjs", **kwargs)

    def test_preview_no_side_effects(self):
        self.invoke("--dry-run")
        self.invoke("--unknown", ok=False)
        self.deploy("--dry-run")
        for args in [("--agent",), ("--agent", "typo"), ("--apply", "--dry-run"),
                     ("--agent", "claude", "--agent", "all"), ("--foo",)]:
            self.deploy(*args, ok=False)
        self.assertFalse(self.claude.exists() or self.xdg.exists() or list(self.home.iterdir()))

    def test_ambiguous_roots_rejected_before_writes(self):
        outer = self.root / "redirect"
        outer.symlink_to(self.home, target_is_directory=True)
        for invalid in ("", str(self.root.anchor), str(outer / "profiles"), str(self.root / ".." / "elsewhere")):
            with self.subTest(root=invalid):
                self.env["CLAUDE_CONFIG_DIR"] = invalid
                self.invoke("--dry-run", ok=False)
                self.deploy("--dry-run", ok=False)
        self.env["CLAUDE_CONFIG_DIR"] = str(self.xdg / "opencode")
        self.deploy("--apply", ok=False)
        self.assertFalse(self.xdg.exists())

    def test_install_alias_and_origin(self):
        self.invoke()
        self.assertTrue(self.link.is_symlink())
        self.assertEqual((self.link / "SKILL.md").read_text(), "fixture")
        real = self.root / "checkout"
        self.clone.rename(real)
        self.clone.symlink_to(real)
        self.invoke()
        self.git(real, "remote", "set-url", "origin", "https://secret@example.invalid/unrelated")
        self.assertNotIn("secret", self.invoke(ok=False))
        self.assertFalse(list(self.home.iterdir()))

    def test_missing_and_escaped_skill(self):
        self.invoke()
        self.link.unlink()
        doc = self.clone / "setup/init-agent-config/SKILL.md"
        doc.unlink()
        self.invoke(ok=False)
        doc.symlink_to(self.root / "origin/setup/init-agent-config/SKILL.md")
        self.invoke(ok=False)
        self.assertFalse(self.link.is_symlink())

    def test_collisions_precede_writes(self):
        self.link.parent.mkdir(parents=True)
        self.link.symlink_to("../absent")
        self.invoke(ok=False)
        self.deploy("--apply", ok=False)
        self.assertFalse(self.clone.exists() or self.xdg.exists())
        self.assertEqual(os.readlink(self.link), "../absent")
        self.assertEqual(list(self.link.parent.iterdir()), [self.link])
        self.link.unlink()
        self.link.mkdir()
        self.invoke(ok=False)
        self.assertFalse(self.clone.exists())

    def test_custom_paths_and_idempotence(self):
        self.deploy("--agent", "claude", "--apply")
        self.assertTrue(self.link.samefile(ROOT / "setup/init-agent-config"))
        self.assertFalse(self.xdg.exists())
        self.deploy("--apply")
        self.deploy("--apply")
        expected = json.loads((ROOT / "adapters/manifest.source.json").read_text())["inventory"]["skills"]
        for base in (self.claude, self.xdg / "opencode"):
            self.assertEqual(len(list((base / "skills").iterdir())), len(expected))
        self.assertFalse(list(self.home.iterdir()))

    # AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
    # Counterexample from Claude Code 2.1.358, claude-fable-5-2, max, 2026-12-28.
    def test_relative_and_sibling_links_survive_from_repository_cwd(self):
        checkout = self.root / "agent-harness"
        for name in ["bin", "adapters", "skills", "setup"]:
            shutil.copytree(ROOT / name, checkout / name, symlinks=True)
        standard = self.home / ".claude"
        self.env["CLAUDE_CONFIG_DIR"] = str(standard)
        link = standard / "skills/init-agent-config"
        link.parent.mkdir(parents=True)
        for target in ["mine/skill", str(self.root / "agent-harness-fork/skill"),
                       str(checkout / "skills/other-choice")]:
            with self.subTest(target=target):
                (link.parent / target).mkdir(parents=True, exist_ok=True)
                link.symlink_to(target, target_is_directory=True)
                p = subprocess.run(["node", "bin/deploy-skills.mjs", "--agent", "claude", "--apply"],
                                   cwd=checkout, env=self.env, capture_output=True, timeout=20, text=True)
                actual = os.readlink(link)
                link.unlink()
                self.assertEqual(actual, target)
                self.assertNotEqual(p.returncode, 0)
                self.assertIn("kept", p.stdout)

    def test_foreign_link_and_redirected_parent(self):
        self.link.parent.mkdir(parents=True)
        self.link.symlink_to(str(ROOT) + "-other")
        self.deploy("--apply", ok=False)
        self.assertEqual(os.readlink(self.link), str(ROOT) + "-other")
        self.link.unlink()
        self.link.parent.rmdir()
        self.link.parent.symlink_to(self.home)
        self.deploy("--apply", ok=False)
        self.invoke(ok=False)
        self.assertFalse(list(self.home.iterdir()) or self.clone.exists())


if __name__ == "__main__":
    unittest.main()
