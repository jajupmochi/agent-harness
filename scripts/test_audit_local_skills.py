# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Exercise the read-only CLI with fake homes. No personal settings or plugins are loaded."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

PROGRAM = Path(__file__).with_name("audit_local_skills.py").resolve()
PRIVATE_MARKER = "private-placeholder-637"


class LocalAudit(unittest.TestCase):
    def setUp(self):
        self.box = tempfile.TemporaryDirectory()
        self.addCleanup(self.box.cleanup)
        self.home = Path(self.box.name)
        self.env = {"HOME": str(self.home), "PATH": os.defpath}
        self.agents = self.home / ".agents/skills"
        self.codex = self.home / ".codex"
        self.claude = self.home / ".claude"

    def write(self, file, value):
        """Put data only in the disposable tree, never under the invoking user's home."""
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(value, encoding="utf-8")
        return file

    def skill(self, directory, name=PRIVATE_MARKER, body=PRIVATE_MARKER):
        return self.write(directory / "SKILL.md", f"---\nname: {name}\ndescription: >\n  {PRIVATE_MARKER}\n---\n{body}\n")

    def snapshot(self):
        """Check both new files and changes to existing files or links, including timestamps."""
        return {p.relative_to(self.home): (p.lstat().st_mode, p.lstat().st_size, p.lstat().st_mtime_ns)
                for p in self.home.rglob("*")}

    def audit(self):
        before = self.snapshot()
        child = subprocess.run([sys.executable, "-I", "-B", str(PROGRAM)], cwd=self.home, env=self.env,
                               capture_output=True, text=True, timeout=10)
        self.assertEqual(child.returncode, 0, child.stderr)
        self.assertEqual(child.stderr, "")
        self.assertNotIn(PRIVATE_MARKER, child.stdout)
        self.assertNotIn(str(self.home), child.stdout)
        self.assertEqual(before, self.snapshot(), "audit must never materialize profile or cache data")
        return json.loads(child.stdout)

    def test_empty_home_and_cache_only(self):
        """A cached plugin is no evidence of registration. Absent roots stay absent."""
        self.skill(self.claude / "plugins/cache/test/1/skills/stale")
        self.skill(self.codex / "plugins/cache/test/1/skills/stale")
        report = self.audit()
        self.assertTrue(all(r["status"] == "missing" for r in report["roots"].values()))
        self.assertEqual(report["summary"]["skill_files"], 0)
        for row in report["plugins"].values():
            self.assertEqual(row["enabled"] + row["disabled"] + row["unknown"], 0)

    def test_custom_roots_nested_skills_aliases_and_content_conflicts(self):
        """Identical headers can hide different bodies. Alias paths must remain distinguishable."""
        codex, claude, xdg = (self.home / p for p in ("configured codex", "configured claude", "xdg"))
        self.env.update(CODEX_HOME=str(codex), CLAUDE_CONFIG_DIR=str(claude), XDG_CONFIG_HOME=str(xdg))
        self.skill(self.codex / "skills/ignored")
        self.skill(self.claude / "skills/ignored")
        self.skill(self.home / ".config/opencode/skills/ignored")
        self.skill(self.agents / "group")
        target = self.skill(self.home / "shared", "shared-name")
        (self.agents / "group/nested").symlink_to(target.parent, target_is_directory=True)
        self.skill(codex / "skills/a", body="different")
        self.skill(claude / "skills/team/b")
        self.skill(xdg / "opencode/skills/team/c", "shared-name")
        alias = xdg / "opencode/skills/team/extra"
        alias.mkdir()
        (alias / "SKILL.md").symlink_to(target)
        report = self.audit()
        self.assertEqual({k:r["skill_files"] for k,r in report["roots"].items()},
                         {"codex_agents":2, "codex_home":1, "claude":1, "opencode":2})
        summary = report["summary"]
        self.assertEqual(summary["skill_files"], 6)
        self.assertEqual(summary["shared_targets"], 1)
        self.assertEqual(summary["duplicate_names"], 2)
        self.assertEqual(summary["conflicting_names"], 1)
        self.assertEqual(summary["identical_names"], 1)
        self.assertEqual(summary["unresolved_names"], 0)

    def test_invalid_content_empty_directories_cycles_and_unsafe_links(self):
        """Do not read arbitrary files through SKILL.md links, open FIFOs, or recurse into cycles."""
        (self.agents / "empty").mkdir(parents=True)
        self.write(self.agents / "blank/SKILL.md", "")
        self.write(self.agents / "invalid/SKILL.md", "---\nname: [" + PRIVATE_MARKER + "\n---\n")
        self.write(self.agents / "invalid-name/SKILL.md", "---\nname: []\n---\n")
        self.write(self.agents / "duplicate/SKILL.md", "---\nname: dup\nname: dup\n---\n")
        self.write(self.agents / "untrusted/SKILL.md", "---\nname: example\ndescription: !!python/object:fake {}\n---\n")
        (self.agents / "cycle").symlink_to(self.agents, target_is_directory=True)
        (self.agents / "bad-link").symlink_to(self.home / "gone")
        wrong = self.write(self.home / "unrelated", PRIVATE_MARKER)
        (self.agents / "wrong").mkdir()
        (self.agents / "wrong/SKILL.md").symlink_to(wrong)
        (self.agents / "special").mkdir()
        os.mkfifo(self.agents / "special/SKILL.md")
        self.skill(self.agents / ".trash/removed")
        self.skill(self.claude / "skills/synced/private")
        report = self.audit()
        row = report["roots"]["codex_agents"]
        self.assertEqual(row["empty_directories"], 1)
        self.assertEqual(row["empty_files"], 1)
        self.assertEqual(row["malformed"], 4)
        self.assertEqual(row["cycles"], 1)
        self.assertEqual(row["broken_links"], 1)
        self.assertEqual(row["skipped_targets"], 2)
        self.assertEqual(report["roots"]["claude"]["skill_files"], 0)

    def test_bounded_traversal_and_comparison(self):
        """Limits must be visible. Never classify truncated contents as identical."""
        self.skill(self.agents.joinpath(*(["nested"] * 32)))
        self.skill(self.agents / "large", body="x" * (3 * 1024**2))
        self.skill(self.agents / "small")
        result = self.audit()
        self.assertGreater(result["roots"]["codex_agents"]["limits"], 0)
        self.assertEqual(result["summary"]["unresolved_names"], 1)
        self.assertEqual(result["summary"]["identical_names"], 0)

    def test_reserved_directories_and_indirect_links(self):
        """Exclude account copies and built-ins while still scanning personal nested skills."""
        account = self.claude / "skills/synced/group/entry"
        self.skill(account)
        self.skill(self.codex / "skills/.system/builtin")
        self.skill(self.codex / "skills/group")
        self.skill(self.codex / "skills/group/child", "another")
        self.agents.mkdir(parents=True)
        (self.agents / "alias").symlink_to(account)
        (self.agents / "loop").symlink_to(self.agents / "loop")
        report = self.audit()
        self.assertEqual(report["summary"]["skill_files"], 2)
        self.assertEqual(report["roots"]["codex_agents"]["cycles"], 1)
        self.assertEqual(report["roots"]["codex_home"]["system_excluded"], 1)
        self.assertEqual(report["roots"]["claude"]["synced_excluded"], 1)

    def test_claude_directory_aliases_without_declared_names(self):
        """One underlying file can supply two distinct directory-derived names."""
        source = self.write(self.home / "example/SKILL.md", "---\ndescription: test\n---\n")
        base = self.claude / "skills"
        base.mkdir(parents=True)
        for label in ["one", "two"]:
            (base / label).symlink_to(source.parent)
        summary = self.audit()["summary"]
        self.assertEqual(summary["shared_targets"], 1)
        self.assertEqual(summary["duplicate_names"], 0)

    def test_plugin_scopes_and_duplicate_registry_records(self):
        """Count each plugin id once across settings and installation rows. Unknown stays unknown."""
        self.env.update(CODEX_HOME=str(self.home / "C"), CLAUDE_CONFIG_DIR=str(self.home / "A"))
        self.write(self.home / "C/config.toml",
                   f'[plugins."{PRIVATE_MARKER}@market"]\nenabled=true\n[plugins.off]\nenabled=false\n[plugins.pending]\n')
        self.write(self.home / "A/settings.json", json.dumps({
            "enabledPlugins": {PRIVATE_MARKER: True, "off": False, "broken": "true"}, "unrelated": PRIVATE_MARKER}))
        self.write(self.home / "A/plugins/installed_plugins.json", json.dumps({
            "version": 2, "plugins": {PRIVATE_MARKER: [{"scope":"user"}, {"scope":"project"}], "installed-only":[{}]}}))
        plugins = self.audit()["plugins"]
        self.assertEqual([plugins["codex"][key] for key in ("enabled","disabled","unknown")], [1,1,1])
        self.assertEqual([plugins["claude"][key] for key in ("enabled","disabled","unknown")], [1,1,2])
        self.assertEqual(plugins["claude"]["duplicate_registrations"], 1)

    def test_malformed_sources_and_non_absolute_config(self):
        """Malformed settings never leak a parser excerpt or cause fallback to another profile."""
        self.write(self.codex / "config.toml", "invalid=" + PRIVATE_MARKER)
        self.write(self.claude / "settings.json", '{"' + PRIVATE_MARKER)
        self.write(self.claude / "plugins/installed_plugins.json", '{"plugins":[]}')
        plugins = self.audit()["plugins"]
        self.assertEqual(plugins["codex"]["source_errors"], 1)
        self.assertEqual(plugins["claude"]["source_errors"], 2)
        self.env.update(CODEX_HOME="relative", CLAUDE_CONFIG_DIR="", XDG_CONFIG_HOME="also-relative")
        self.skill(self.codex / "skills/ignored")
        self.assertEqual(self.audit()["summary"]["skill_files"], 0)


if __name__ == "__main__":
    unittest.main()
