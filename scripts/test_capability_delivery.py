#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Regression checks for direct skill entries and the shared guidance they load.

These checks exercise reference resolution and the instructions supplied to a host.
They do not predict how a model will respond or launch external services.
"""
from pathlib import Path
import re
import tempfile
import unittest

SKILLS = Path(__file__).resolve().parents[1] / "skills"


def instructions(name):
    return (SKILLS / name / "SKILL.md").read_text(encoding="utf-8").split("\n---\n", 1)[1]


class CapabilityDelivery(unittest.TestCase):
    def test_figma_partial_queries_stay_read_only(self):
        text = instructions("figma-design-fetch")
        intro = text.split("## Master TOC", 1)[0].lower()
        for signal in ("read-only", "asset", "implement", "spacing"):
            self.assertIn(signal, intro)
        self.assertNotRegex(text, r"(?i)each step is mandatory|call \*\*in order|mandatory gate|warn / stop|loop until aligned|only design-system components")
        self.assertNotRegex(text, r"(?i)--figma-api-key|pastes the \*\*full\*\*|curl.`* it now|wire these agent-harness hooks")
        self.assertIn("get_motion_context", text)
        self.assertIn("get_shader", text)
        self.assertIn("same pixel dimensions and DPR", text)
        self.assertIn("scripts/visual-diff.mjs", text)
        self.assertTrue((SKILLS / "figma-design-fetch/scripts/visual-diff.mjs").is_file())
        self.assertEqual(len(re.findall(r"(?m)^### \d\. ", text)), 5)

    def test_design_reference_allows_deliberate_overlays(self):
        text = instructions("figma-authoring-constraints")
        self.assertNotRegex(text, r"(?i)no absolute positioning|enforces .* as a gate|never a bare literal|never hand the agent")
        self.assertIn("overlay", text.lower())
        self.assertIn("resize", text.lower())
        self.assertEqual([int(n) for n in re.findall(r"(?m)^(\d+)\. ", text)], list(range(1, 21)))

    def test_doc_edit_does_not_invent_readers_or_remove_content(self):
        text = instructions("doc-writing")
        self.assertIn("existing sections, diagrams, tables, worked examples and history", text)
        self.assertIn("every requested language", text)
        self.assertNotIn("Run [doccheck]", text)
        ref = (SKILLS / "doc-writing/references/project-docs.md").read_text(encoding="utf-8")
        self.assertNotRegex(ref, r"One row per role|organization runs more than one|The README opens with per audience")
        self.assertIn("existing content", ref)
        self.assertIn("CEO", ref)  # retained as an example
        self.assertIn("doccheck.config.json", ref)

    def test_preview_is_private_and_optional(self):
        for entry in ("preview-template", "general/preview-template"):
            with self.subTest(entry=entry):
                text = instructions(entry)
                self.assertIn("loopback", text)
                self.assertNotRegex(text, r"(?im)^uv pip install|always use the server|delete the rest|^start the local dev server|end with the actual local URL")
        shared = instructions("general/preview-template")
        self.assertRegex(shared, r"python3 -m http\.server \d+ --bind 127\.0\.0\.1")
        self.assertIn("--directory", shared)
        self.assertIn("file://", shared)

    def test_verification_does_not_require_a_dirty_checkout_or_repair(self):
        for entry in ("verify-template", "general/verify-template"):
            with self.subTest(entry=entry):
                text = instructions(entry)
                self.assertIn("clean checkout", text)
                self.assertIn("independent", text)
                self.assertNotRegex(text, r"(?i)stop on (the )?first failure|skip if working tree is clean|run `ruff format` to fix|(?m:^npx )")

    def test_examples_remain_optional_through_installed_links(self):
        with tempfile.TemporaryDirectory() as tmp:
            for name in ("preview-template", "verify-template", "verify-visual"):
                with self.subTest(name=name):
                    entry = Path(tmp) / name
                    entry.symlink_to(SKILLS / name, target_is_directory=True)
                    text = (entry / "SKILL.md").read_text(encoding="utf-8")
                    reference, = re.findall(r"`(\.\./general/[-a-z]+/SKILL\.md)`", text)
                    self.assertEqual((entry.resolve() / reference).resolve(strict=True), SKILLS / "general" / name / "SKILL.md")
                    self.assertNotIn("Read `../general/", text)
        for entry in ("verify-visual", "general/verify-visual"):
            self.assertIn("motion", instructions(entry))
        self.assertIn("```mermaid", instructions("verify-visual"))


if __name__ == "__main__":
    unittest.main()
