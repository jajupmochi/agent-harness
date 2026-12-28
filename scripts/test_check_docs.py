# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
import copy
import importlib.util
import json
import os
import re
import shutil
import subprocess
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
            errors = docs.check_guides(root, "0.2.1", "0.2.1+codex.1")
            self.assertTrue(any("README.zh.md" in problem for problem in errors))
            self.assertTrue(any("USAGE.md" in problem for problem in errors))
            (root / "README.zh.md").write_text("0.2.0")
            (root / "USAGE.md").unlink()
            errors = docs.check_guides(root, "0.2.1", "0.2.1+codex.1")
            self.assertIn("missing USAGE.md", errors)
            self.assertIn("stale versions in README.zh.md", errors)


# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
class Coverage(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pages = {name: (docs.ROOT / name).read_text(encoding="utf8") for name in docs.readme.PAGES}
        cls.source = json.loads((docs.ROOT / docs.readme.MANIFEST).read_text(encoding="utf8"))

    def check_loss(self, name, changed, message, against_previous=False):
        self.assertNotEqual(self.pages[name], changed)
        old = self.pages[name] if against_previous else None
        issues = docs.readme.check_page(name, changed, self.source, old)
        self.assertTrue(any(message in issue for issue in issues), issues[:4])

    def test_current_guides(self):
        for name, text in self.pages.items():
            self.assertEqual(docs.readme.check_page(name, text, self.source, text), [])

    def test_each_language_missing_graph_tree_badge_or_history(self):
        for name in ("README.md", "README.zh.md"):
            text = self.pages[name]
            with self.subTest(name=name):
                self.check_loss(name, re.sub(r"```mermaid.*?```", "", text, count=1, flags=re.S), "diagram")
                self.check_loss(name, text.replace("![Privacy Scan]", "Privacy Scan"), "badge")
                self.check_loss(name, text.replace("├", " "), "tree")
                self.check_loss(name, re.sub(r"^\| P8 .*", "", text, flags=re.M), "history")
                self.check_loss(name, text.replace("| P9 | 2026-04-29", "| P9 | 2030-04-29"),
                                "historical entry", True)
                self.check_loss(name, text.replace("/commit/ea2d6d3", "/commit/incorrect"), "history")

    def test_hidden_or_fenced_content_cannot_fill_gaps(self):
        name = "README.zh.md"
        text = self.pages[name]
        for fmt in ("<!--\n{}\n-->", "~~~md\n{}\n~~~"):
            match = next(line for line in text.splitlines() if "](rules/autorun-mode/RULE.md)" in line)
            self.check_loss(name, text.replace(match, fmt.format(match)), "autorun-mode")
        self.check_loss(name, text.replace("## 钩子", "## 临时"), "missing or empty section 钩子")

    def test_each_category_uses_manifest_and_wrappers(self):
        name = "README.md"
        for group in docs.readme.CATALOG:
            path = self.source["inventory"][group][0]
            with self.subTest(group=group):
                self.check_loss(name, self.pages[name].replace(f"]({path}", "](missing"), path)
        self.check_loss(name, self.pages[name].replace("](skills/verify-visual/", "](gone/"), "skills/verify-visual/")
        source = copy.deepcopy(self.source)
        source["inventory"]["rules"].append("rules/new-entry")
        issues = docs.readme.check_page(name, self.pages[name], source)
        self.assertTrue(any("rules/new-entry/" in issue for issue in issues))

    def test_usage_keeps_worked_examples_in_both_languages(self):
        for name in ("USAGE.md", "USAGE.zh.md"):
            page = self.pages[name]
            self.check_loss(name, re.sub(r"(?ms)^## 1\..*?(?=^## 2\.)", "", page), "example 1")
            self.check_loss(name, re.sub(r"```mermaid.*?```", "", page, flags=re.S), "diagram")
            self.check_loss(name, re.sub(r"```python.*?```", "", page, count=1, flags=re.S),
                            "python example lost", True)

    def test_new_sections_survive_later_edits(self):
        name = "README.md"
        current = self.pages[name]
        extended = current + "\n## Portable recipes\n\nA detailed recipe\n"
        issues = docs.readme.check_page(name, current, self.source, extended)
        self.assertTrue(any("Portable recipes" in issue for issue in issues))
        self.assertFalse(docs.readme.check_page(name, extended, self.source, current))

    def test_real_commit_reads_index_and_protects_prior_rows(self):
        with tempfile.TemporaryDirectory(prefix="guide tests ") as temp:
            root = Path(temp)
            env = {key: value for key, value in os.environ.items() if not key.startswith("GIT_")}
            env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull, LC_ALL="C")

            def git(*args, ok=True):
                proc = subprocess.run(["git", "-c", "user.name=Test", "-c", "user.email=test@example.invalid",
                                       *args], cwd=root, env=env, capture_output=True, encoding="utf8")
                self.assertEqual(proc.returncode == 0, ok, proc.stderr)
                return proc.stderr

            git("init", "--quiet")
            for name in (*self.pages, docs.readme.MANIFEST):
                (root / name).parent.mkdir(exist_ok=True)
                shutil.copyfile(docs.ROOT / name, root / name)
            hook = root / ".git/hooks/pre-commit"
            hook.parent.mkdir(exist_ok=True)
            shutil.copyfile(docs.ROOT / "scripts/check_readme.py", hook)
            hook.chmod(0o755)
            git("add", ".")
            git("commit", "-qm", "base")
            page = root / "README.zh.md"
            valid = self.pages[page.name]
            page.write_text(valid.replace("| P9 | 2026-04-29", "| P9 | 2030-04-29"), encoding="utf8")
            git("add", page.name)
            page.write_text(valid, encoding="utf8")
            self.assertIn("historical entry", git("commit", "-qm", "loss", ok=False))
            git("add", page.name)
            git("rm", "-q", "--cached", "USAGE.md")
            self.assertIn("missing regular file", git("commit", "-qm", "loss", ok=False))
            git("add", "USAGE.md")
            page.write_text(valid + "\nAdditional context.\n", encoding="utf8")
            git("add", page.name)
            git("commit", "-qm", "addition")


if __name__ == "__main__":
    unittest.main()
