#!/usr/bin/env -S python3 -I -B
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Check bilingual guides offline. As a Git pre-commit hook read the index, never project code."""
import json
import re
import subprocess
import sys

MANIFEST = "adapters/manifest.source.json"
PAGES = ("README.md", "README.zh.md", "USAGE.md", "USAGE.zh.md")
CATALOG = {
    "rules": ("Workflow rules", "工作流规则", "/RULE.md"),
    "skills": ("Reusable skills", "可复用技能", "/SKILL.md"),
    "hooks": ("Hooks", "钩子", "/README.md"),
    "recommendations": ("Recommendations", "推荐清单", ""),
    "tooling": ("Tooling", "工具链", "/README.md"),
    "templates": ("Project templates", "项目模板", "/TEMPLATE_README.md"),
}
SECTIONS = (
    ("Master TOC", "目录"), ("What this is", "这是什么"), ("Quick start", "快速开始"),
    ("Claude Code plugin", "Claude Code 插件安装"), ("What to expect", "默认行为"),
    ("Repository structure", "仓库结构"), ("Setup skills", "安装技能"),
    ("Multi-agent architecture", "多 Agent 架构"), ("Commit discipline", "提交规范"),
    ("For maintainers", "给维护者"), ("Build history", "构建历程"),
    ("Contributing", "贡献"), ("License", "许可"), ("More detail", "深入了解"),
)
PHASES = ["P1–P2"] + [f"P{i}" for i in range(3, 14)]


def parse(text):
    """Separate visible sections and fenced examples in the guides' Markdown dialect."""
    sections, examples = {"": []}, {"": []}
    current = fence = language = ""
    block = []
    for line in re.sub(r"<!--.*?(?:-->|\Z)", "", text, flags=re.S).splitlines():
        match = re.match(r"^ {0,3}(`{3,}|~{3,})\s*(.*)$", line)
        if fence:
            if match and match[1].startswith(fence) and not match[2]:
                examples[current].append((language, "\n".join(block)))
                fence = ""
            else:
                block.append(line)
        elif match:
            fence, language, block = match[1], match[2].strip(), []
        elif line.startswith("## "):
            current = line[3:].strip()
            sections.setdefault(current, [])
            examples.setdefault(current, [])
        elif line.strip():
            sections[current].append(line.strip())
    return sections, examples


def rows(lines):
    return [line for line in lines if line.startswith("| ") and line.endswith("|")]


def check_catalog(sections, lang, source):
    for group, titles in CATALOG.items():
        table = rows(sections.get(titles[lang], []))
        expected = [item + titles[2] for item in source["inventory"][group]]
        if group == "skills":
            codex = source["codex"]
            expected.extend(f"skills/{name}/SKILL.md" for name in codex["skillWrappers"])
            links = "\n".join(sections.get(titles[lang], []))
            for key in codex["pluginOnlySkills"]:
                if f"]({key}/SKILL.md)" not in links:
                    yield f"missing plugin entry {key}"
        for path in expected:
            matches = [line for line in table if f"]({path})" in line]
            if len(matches) != 1 or len(matches[0].split("|")[-2].strip()) < 5:
                yield f"expected one described row for {path}"


def check_readme(sections, examples, lang, source):
    for pair in (*SECTIONS, *CATALOG.values()):
        title = pair[lang]
        if not sections.get(title) and not examples.get(title):
            yield f"missing or empty section {title}"
        if pair != SECTIONS[0]:
            slug = title.lower().replace(" ", "-")
            if not any(f"](#{slug})" in line for line in sections.get(SECTIONS[0][lang], [])):
                yield f"missing contents entry for {title}"
    intro = "\n".join(sections[""])
    for badge in ("License: MIT", "GitHub", "Privacy Scan", "Install Matrix"):
        if f"![{badge}](" not in intro:
            yield f"missing badge {badge}"
    tree = examples.get(("Repository structure", "仓库结构")[lang], [])
    if not any(kind == "text" and all(s in code for s in ("├", "rules/", "skills/", "hooks/", "adapters/"))
               for kind, code in tree):
        yield "missing repository tree"
    diagrams = examples.get(("Multi-agent architecture", "多 Agent 架构")[lang], [])
    graphs = [code for kind, code in diagrams if kind == "mermaid" and code.count("-->") >= 4]
    if len(set(graphs)) < 2 or not any(all(host in graph for host in ("Claude Code", "Codex", "OpenCode"))
                                      for graph in graphs):
        yield "missing architecture or verification diagram"
    history = rows(sections.get(("Build history", "构建历程")[lang], []))
    phases = [line.split("|")[1].strip() for line in history if re.match(r"^\| P\d", line)]
    if phases[:len(PHASES)] != PHASES or any(
        not any(f"/commit/{commit}" in line for line in history) for commit in ("79fb217", "ea2d6d3")
    ):
        yield "missing or reordered phase or release history"
    for name in ("new-rule", "new-skill", "new-hook", "publish"):
        for host in (".agents", ".claude"):
            target = f"{host}/skills/{name}/SKILL.md"
            if not any(f"]({target})" in row for row in rows(sections.get(("For maintainers", "给维护者")[lang], []))):
                yield f"missing maintainer entry {target}"
    if source:
        yield from check_catalog(sections, lang, source)


def check_usage(sections, examples):
    for number in range(8):
        title = next((h for h in sections if h.startswith(f"{number}. ")), None)
        if not title or not sections[title] or not any(code.strip() for _, code in examples[title]):
            yield f"missing walkthrough or example {number}"
    if not any(lang == "mermaid" and "-->" in code for section in examples.values() for lang, code in section):
        yield "missing installation diagram"


def losses(previous, sections, examples):
    """Protect additions that postdate the fixed coverage checks."""
    previous_sections, previous_examples = parse(previous)
    for title, lines in previous_sections.items():
        current = sections.get(title, [])
        if title and title not in sections:
            yield f"section removed: {title}"
        elif title in ("Build history", "构建历程"):
            if any(row not in current for row in rows(lines)):
                yield "historical entry removed or rewritten"
        elif len(rows(current)) < len(rows(lines)):
            yield f"table rows lost in {title or 'introduction'}"
        elif len("".join(current)) * 2 < len("".join(lines)):
            yield f"more than half the text removed from {title or 'introduction'}"
        for kind in {kind for kind, _ in previous_examples[title]}:
            before = sum(k == kind and bool(code.strip()) for k, code in previous_examples[title])
            after = sum(k == kind and bool(code.strip()) for k, code in examples.get(title, []))
            if after < before:
                yield f"{kind} example lost in {title or 'introduction'}"


def check_page(name, text, source=None, previous=None):
    sections, examples = parse(text)
    lang = int(name.endswith(".zh.md"))
    issues = check_readme(sections, examples, lang, source) if name.startswith("README") else check_usage(sections, examples)
    errors = list(issues)
    # Apply relative checks once the previous guide has the current structure.
    # This lets older guides adopt the new section names and numbered walkthroughs.
    if previous and not check_page(name, previous):
        errors.extend(losses(previous, sections, examples))
    return [f"{name}: {error}" for error in errors]


def git(*args):
    return subprocess.check_output(["git", *args]).decode("utf-8")


def staged():
    # --no-renames also catches moving an entire guide out of the checked paths.
    changed = set(git("diff", "--cached", "--no-renames", "--name-only", "-z", "--", *PAGES, MANIFEST).split("\0"))
    if not changed.intersection((*PAGES, MANIFEST)):
        return 0
    source = json.loads(git("show", f":{MANIFEST}"))
    errors = []
    for name in PAGES:
        if name not in changed and not (MANIFEST in changed and name.startswith("README")):
            continue
        if not git("ls-files", "--stage", "--", name).startswith("100"):
            errors.append(f"missing regular file {name} in the index")
            continue
        exists = subprocess.run(["git", "cat-file", "-e", f"HEAD:{name}"], stderr=subprocess.DEVNULL).returncode == 0
        previous = git("show", f"HEAD:{name}") if exists else None
        errors.extend(check_page(name, git("show", f":{name}"), source, previous))
    if errors:
        print("Review staged documentation losses before committing.", file=sys.stderr)
        for message in errors[:12]:
            print(message, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(staged())
