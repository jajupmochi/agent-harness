# Documentation Tools
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

> The examples are options for an authorized change. Reuse installed project dependencies. A local documentation build does not authorize publishing, changing system packages or scaffolding another project.

> Documentation generators and toolchains. **Context:** `docs-site`.

## Master TOC

- [MkDocs (canonical for the author)](#mkdocs-canonical-for-the-author)
- [Sphinx (Python alternative)](#sphinx-python-alternative)
- [VitePress / Docusaurus (JS alternatives)](#vitepress--docusaurus-js-alternatives)
- [LaTeX](#latex)

## MkDocs (canonical for the author)

| Tool | Purpose | Install |
|---|---|---|
| `mkdocs` | Markdown → HTML site generator | `uv pip install mkdocs` (project-local) |
| `mkdocs-material` | Material-themed extension (canonical theme) | `uv pip install mkdocs-material` |
| `ghp-import` | Publication to a Pages branch | Confirm the destination and authorization before publishing. |

Inspect the project configuration and plugins before building. Use `mkdocs build` for local output and `mkdocs serve` for a local preview when requested. Check the configured output directory first. `mkdocs gh-deploy` can push changes to a remote repository.

## Sphinx (Python alternative)

Sphinx supports reStructuredText and API documentation generated from Python source. Review imported modules before running a documentation build.

```bash
uv pip install sphinx furo  # furo is a popular theme
```

**Use case**: scientific Python packages with heavy `autodoc` use. MkDocs is preferred for general docs.

## VitePress / Docusaurus (JS alternatives)

Reuse a project’s existing VitePress or Docusaurus setup. For a new site, check language and versioning needs before choosing a generator. Review the exact generator version, destination and files it would create.

## LaTeX

Check for `texlive`, `latexmk` and any required converters such as `pstoedit`. Select only the components the project needs. See the [system package list](reference/apt-packages.md).

See the [research skill examples](orchestra-ml-skills.md) for manuscript work. Verify the venue’s own templates before submission.
