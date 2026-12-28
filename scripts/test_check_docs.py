# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
import importlib.util
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("docs", Path(__file__).with_name("check_docs.py"))
docs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(docs)


class Links(unittest.TestCase):
    def test_repository_boundaries_and_fragments(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            page = root / "a b.md"
            page.write_text("# One, two\n# One, two\n## 中文\n", encoding="utf8")
            guide = root / "entry.md"
            guide.write_text(
                "[ok](a%20b.md#one-two-1) [ok](<a b.md#中文>) [src](https://example.org)\n"
                "~~~\n[bad](not-here)\n~~~\n`[eg](dummy)`\n"
                "[miss](a%20b.md#odd) [gone](no-file.md) [up](../README.md)\n"
                "[ref]: gone.md\n", encoding="utf8")
            self.assertEqual(len(docs.check_links(root, [guide])), 4)

    def test_language_and_versions(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            for name in ["README", "INVENTORY", "USAGE", "PUBLISHING", "docs/HOST_AUDIT"]:
                (root / name).parent.mkdir(parents=True, exist_ok=True)
                for lang in ["", ".zh"]:
                    (root / (name + lang + ".md")).write_text("0.2.1 0.2.1+codex.1")
            self.assertFalse(docs.check_guides(root, "0.2.1", "0.2.1+codex.1"))
            (root / "README.zh.md").write_text("0.2.0")
            (root / "USAGE.md").unlink()
            self.assertEqual(len(docs.check_guides(root, "0.2.1", "0.2.1+codex.1")), 2)


if __name__ == "__main__":
    unittest.main()
