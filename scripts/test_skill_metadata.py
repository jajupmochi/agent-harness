# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Check real distribution paths and reject malformed skill metadata using PyYAML."""
import json
import re
import unittest
from pathlib import Path

try:
    import yaml
except ImportError as exc:
    raise SystemExit("Skill checks require Python 3 with PyYAML (e.g. python3-yaml).") from exc

ROOT = Path(__file__).resolve().parents[1]
SOURCE = json.loads((ROOT / "adapters/manifest.source.json").read_text())
PLUGIN = json.loads((ROOT / ".codex-plugin/plugin.json").read_text())
EXPLICIT = {"autopilot", "verify-visual", "end-of-turn-marker"}


class SkillLoader(yaml.SafeLoader):
    """Reject conflicting keys instead of silently selecting the last policy."""

    def construct_mapping(self, node, deep=False):
        mapping = super().construct_mapping(node, deep=deep)
        if len(mapping) != len(node.value):
            raise ValueError("Duplicate YAML key")
        return mapping


def metadata(text, name):
    """Parse actual fenced YAML, including folded descriptions and quoted colons."""
    match = re.match(r"\A---\n(.*?)\n---(?:\n|$)", text, re.S)
    if not match:
        raise ValueError("Missing frontmatter")
    info = yaml.load(match[1], Loader=SkillLoader)
    if not isinstance(info, dict) or info.get("name") != name or len(name) > 64 or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", name):
        raise ValueError("Invalid skill name")
    description = info.get("description")
    if not isinstance(description, str) or not description.strip() or len(description) > 1024:
        raise ValueError("Invalid skill description")
    if "policy" in info:
        raise ValueError("Store Codex policy in agents/openai.yaml")
    return info


def implicit(text):
    """Quoted values and prose after true are strings, not policy booleans."""
    policy = yaml.load(text, Loader=SkillLoader)
    value = policy["policy"]["allow_implicit_invocation"]
    if type(value) is not bool:
        raise ValueError("allow_implicit_invocation must be a boolean")
    return value


class SkillMetadata(unittest.TestCase):
    def test_rejects_inexact_metadata(self):
        """The old line parser accepted a string in place of a boolean and invalid descriptions."""
        for raw in ["true Use for ML or scientific reasoning claims.", '"false"', "1", "null"]:
            with self.assertRaises(ValueError):
                implicit("policy:\n  allow_implicit_invocation: " + raw)
        with self.assertRaises(ValueError):
            implicit("policy:\n  allow_implicit_invocation: false\n  allow_implicit_invocation: true")
        for fields in ["name: other\ndescription: valid", "name: sample\ndescription: true",
                       "name: sample\ndescription: ''", "name: sample\ndescription: " + "x"*1025]:
            with self.assertRaises(ValueError):
                metadata("---\n" + fields + "\n---\n", "sample")

    def test_yaml_and_references(self):
        """Check canonical sources and wrapper bodies, including on-demand sibling files."""
        for root in ["skills", "setup"]:
            for file in (ROOT / root).rglob("SKILL.md"):
                if any(part.startswith(".") for part in file.relative_to(ROOT).parts):
                    continue
                with self.subTest(file=str(file.relative_to(ROOT))):
                    text = file.read_text()
                    info = metadata(text, file.parent.name)
                    if file.parent.name == "end-of-turn-marker":
                        self.assertIs(info.get("disable-model-invocation"), True)
                    sidecar = file.parent / "agents/openai.yaml"
                    allowed = implicit(sidecar.read_text()) if sidecar.exists() else True
                    self.assertEqual(allowed, file.parent.name not in EXPLICIT)
                    for rel in re.findall(r"`((?:\.\./|references/)[^\s`]+\.(?:md|py|sh|json))`", text):
                        target = (file.parent.resolve() / rel).resolve()
                        self.assertTrue(target.is_relative_to(ROOT) and target.is_file(), rel)

    # AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
    def test_claude_top_level(self):
        """Nested sources need direct, same-name Claude entries to be discoverable."""
        for path in SOURCE["inventory"]["skills"]:
            if path.startswith("skills/general/"):
                name = Path(path).name
                wrapper = ROOT / "skills" / name / "SKILL.md"
                self.assertTrue(wrapper.is_file(), name)
                if name != "verify-visual":
                    self.assertIn(f"../general/{name}/SKILL.md", wrapper.read_text())

    # AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
    def test_repository_maintenance_is_scoped(self):
        """The old disk backup had host-incompatible paths and registered publishing too broadly."""
        for name in ("new-rule","new-skill","new-hook","publish"):
            directory = ROOT / ".agents/skills" / name
            src = (directory / "SKILL.md").read_text()
            metadata(src, name)
            self.assertFalse(implicit((directory/"agents/openai.yaml").read_text()))
            self.assertNotIn(".Codex", src)
            self.assertNotIn(name, [Path(d).name for d in PLUGIN["skills"]])
        self.assertTrue((ROOT/"AGENTS.md").is_file())

    def test_projected_entries(self):
        """The recursive root exposed both wrappers and shared sources under the same name."""
        self.assertIsInstance(PLUGIN["skills"], list)
        entries = {}
        for rel in PLUGIN["skills"]:
            path = (ROOT / rel).resolve()
            self.assertTrue(rel.startswith("./") and path.is_relative_to(ROOT))
            self.assertEqual(list(path.rglob("SKILL.md")), [path / "SKILL.md"], rel)
            name = metadata((path / "SKILL.md").read_text(), path.name)["name"]
            self.assertNotIn(name, entries)
            entries[name] = path
        names = {Path(rel).name for rel in SOURCE["inventory"]["skills"]}
        self.assertEqual(entries.keys(), names - {"init-agent-config"} | {"agent-harness-general", "claude-desktop-sessions"})
        for name in ["doc-writing", "task-orchestrator", "end-of-turn-marker"]:
            self.assertEqual(entries[name], ROOT / "skills" / name)
        self.assertEqual(entries["linux-freeze-triage"], ROOT / "skills/general/linux-freeze-triage")
        for src in (ROOT / "skills/general").glob("*/SKILL.md"):
            name = src.parent.name
            if name == "linux-freeze-triage":
                continue
            wrapper = entries[name] / "SKILL.md"
            self.assertEqual(wrapper, ROOT / "skills" / name / "SKILL.md")
            if name != "verify-visual":  # Codex has a standalone visual workflow.
                self.assertIn(f"../general/{name}/SKILL.md", wrapper.read_text())


if __name__ == "__main__":
    unittest.main()
