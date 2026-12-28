#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Offline Markdown checks for the repository and unpacked distribution."""
import importlib.util
import json
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("readme", ROOT / "scripts" / "check_readme.py")
readme = importlib.util.module_from_spec(spec)
spec.loader.exec_module(readme)

SKIP = {".git", "node_modules", ".venv", "__pycache__", ".remember", ".agent", ".task-orchestrator"}
GUIDES = ("README", "USAGE", "INVENTORY", "PUBLISHING", "docs/HOST_AUDIT")
LINK = re.compile(r'(?:\]\(\s*|^\s{0,3}\[[^\]]+\]:\s+)(?:<([^>]+)>|((?:[^()<>\s]|\([^()\n]*\))+))')


def visible_lines(page):
    fence = None
    for i, line in enumerate(page.read_text(encoding="utf8").splitlines(), 1):
        mark = re.match(r"^ {0,3}(\x60{3,}|~{3,})", line)
        if fence:
            if mark and mark[1].startswith(fence) and not line[mark.end():].strip():
                fence = None
        elif mark:
            fence = mark[1]
        else:
            yield i, line


def anchors(page):
    ids = set()
    for _, line in visible_lines(page):
        ids.update(re.findall(r'<a\s+(?:id|name)=["\x27]([^"\x27]+)', line))
        m = re.match(r"^\s{0,3}#{1,6}\s+(.+)", line)
        if m:
            label = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", m[1]).strip().lower()
            slug = re.sub(r"[^\w\- ]", "", label).replace(" ", "-")
            candidate = slug
            n = 0
            while candidate in ids:
                n += 1
                candidate = f"{slug}-{n}"
            ids.add(candidate)
    return ids


def check_links(root, pages):
    problems = []
    cache = {}
    for page in pages:
        for i, line in visible_lines(page):
            line = re.sub(r"(\x60+).*?\1", "", line)
            for link in LINK.finditer(line):
                ref = link[1] or link[2]
                if ref.startswith(("//", "mailto:", "https:", "http:", "data:")):
                    continue
                url = urlsplit(ref)
                dest = (page.parent / unquote(url.path)).resolve() if url.path else page
                error = None
                if url.scheme or not dest.is_relative_to(root) or not dest.exists():
                    error = "missing or external path"
                elif url.fragment and dest.suffix == ".md" and dest.is_file():
                    if dest not in cache:
                        cache[dest] = anchors(dest)
                    if unquote(url.fragment) not in cache[dest]:
                        error = "unknown heading"
                if error:
                    problems.append(f"{page.relative_to(root)}:{i} {error} {ref}")
    return problems


def check_guides(root, version, codex, source=None):
    errors = []
    for name in GUIDES:
        for suffix in (".md", ".zh.md"):
            guide = root / (name + suffix)
            if not guide.is_file():
                errors.append("missing " + name + suffix)
            elif name in ("README", "USAGE"):
                text = guide.read_text(encoding="utf8")
                errors.extend(readme.check_page(guide.name, text, source))
                if name == "README" and (codex not in text or version not in text.replace(codex, "")):
                    errors.append("stale versions in " + name + suffix)
    return errors


def main():
    package = json.loads((ROOT / "package.json").read_text())
    source = json.loads((ROOT / "adapters/manifest.source.json").read_text())
    paths = [ROOT]
    pages = []
    while paths:
        for p in paths.pop().iterdir():
            if p.is_symlink() or p.name in SKIP:
                continue
            if p.is_dir():
                paths.append(p)
            elif p.suffix == ".md":
                pages.append(p)
    issues = check_links(ROOT, pages)
    issues.extend(check_guides(ROOT, package["version"], source["codex"]["version"], source))
    market = json.loads((ROOT / ".claude-plugin/marketplace.json").read_text())["plugins"]
    if source["shared"]["version"] != package["version"] or market[0]["version"] != package["version"]:
        issues.append("source, marketplace and package versions differ")
    for issue in sorted(issues):
        print(issue)
    print(f"{len(pages)} Markdown files checked, {len(issues)} issues")
    return int(bool(issues))


if __name__ == "__main__":
    raise SystemExit(main())
