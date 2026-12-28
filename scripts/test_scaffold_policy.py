# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Check guidance that affects an existing checkout or a linked skill."""
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class ScaffoldPolicy(unittest.TestCase):
    def test_keep_existing_project(self):
        """Do not write a whole template over tracked or untracked content."""
        text = (ROOT / "setup/init-agent-config/SKILL.md").read_text()
        self.assertNotIn("Ask the user 6 questions", text)
        self.assertNotIn("@https://", text)
        self.assertNotIn("cp -r ", text)
        self.assertIn("existing", text)
        self.assertIn("conflicts", text)

    def test_codex_references(self):
        """A detached wrapper cannot reach the skill body through ../general."""
        text = (ROOT / "skills/init-codex-config/SKILL.md").read_text()
        self.assertNotIn("copy the relevant top-level Codex wrapper", text)
        self.assertIn("references", text)
        self.assertIn("dry-run", text)

    # AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
    def test_package_includes_validation_inputs(self):
        """The package's metadata check opens these files even outside a Git checkout."""
        import json
        listed = json.loads((ROOT / "package.json").read_text())["files"]
        for item in ["AGENTS.md", "commands/"] + [
            ".agents/skills/" + s + "/" for s in ("new-rule","new-hook","new-skill","publish")
        ]:
            self.assertIn(item, listed)

    # AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
    def test_starter_defaults(self):
        import json
        for name in ["personal-cite-static", "research-package-py"]:
            template = ROOT / "templates" / name
            guidance = (template / "CLAUDE.template.md").read_text()
            self.assertNotIn("@https://", guidance)
            self.assertNotIn("auto-loaded via the plugin", guidance)
            self.assertNotIn("Three rounds", guidance)
            self.assertNotIn("git add .", (template / "TEMPLATE_README.md").read_text())
        example = ROOT / "tooling/permissions-allowlist/settings.local.snippet.json"
        for command in json.loads(example.read_text())["permissions"]["allow"]:
            self.assertRegex(command, r"^Bash\([a-z]+ --version\)$")

    # AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
    def test_distributable_keeps_private_files_out(self):
        """Assert the actual pack list in an isolated project with synthetic local artifacts."""
        import json
        import os
        import shutil
        import subprocess
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            shutil.copyfile(ROOT / "package.json", root / "package.json")
            for name in ["docs/harness-feedback/QUEUE.md", "docs/DISCOVERY.zh.md",
                         "rules/harness-first/snippet.md", "skills/demo/.remember/now.md",
                         ".claude/settings.local.json", "docs/published.md", "skills/demo/SKILL.md"]:
                file = root / name
                file.parent.mkdir(parents=True, exist_ok=True)
                file.write_text("fixture")
            env = dict(PATH=os.environ["PATH"], HOME=tmp, npm_config_offline="true",
                       npm_config_update_notifier="false")
            data = subprocess.check_output(["npm", "pack", "--dry-run", "--ignore-scripts", "--json"],
                                           cwd=tmp, env=env, text=True)
            self.assertEqual({x["path"] for x in json.loads(data)[0]["files"]},
                             {"package.json", "docs/published.md", "skills/demo/SKILL.md"})

    def test_version(self):
        """Users should see the same base version in package and host manifests."""
        import json
        def data(path):
            return json.loads((ROOT / path).read_text())
        version = data("package.json")["version"]
        self.assertEqual(version, data(".claude-plugin/marketplace.json")["plugins"][0]["version"])
        for path in (".codex-plugin/plugin.json", ".claude-plugin/plugin.json"):
            self.assertEqual(version, data(path)["version"].split("+")[0])


if __name__ == "__main__":
    unittest.main()
