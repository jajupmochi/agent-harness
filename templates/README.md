<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Templates

For a new project, inspect the starter in an empty directory. Copy only the selected files and replace placeholders before use. For an existing project, compare the intended changes with tracked and untracked content. Merge individual settings and preserve project instructions, permissions and license decisions.

The [setup skill](../setup/init-agent-config/SKILL.md) helps select files. A template grants no authority to install dependencies, enable hooks, commit changes or deploy.

## Template index

3 templates, matching `inventory.templates` in [`adapters/manifest.source.json`](../adapters/manifest.source.json).

| Template | Project type | Includes |
|---|---|---|
| [research-package-py/](research-package-py/TEMPLATE_README.md) | Python research package (uv + ruff + pytest) | CLAUDE.template.md, pyproject.template.toml (with research extras), .gitignore, .claude/settings.template.json (ruff format hook), .claude/skills/verify/ |
| [personal-cite-static/](personal-cite-static/TEMPLATE_README.md) | Static personal academic site (HTML/CSS/JS, i18n) | CLAUDE.template.md (preview and locale checks), index.template.html (i18n-aware), locales/{en,zh}.template.json, .claude/settings.template.json (jq JSON validity hook), .claude/skills/{preview,verify-visual,i18n-sync}/ |
| [actions-frugal-ci/](actions-frugal-ci/TEMPLATE_README.md) | Any repo with GitHub Actions (add-on, not a project starter) | Four tier CI that keeps Actions minutes low: `git-hooks/{pre-commit,pre-push}.template.sh` (both refuse to run half-substituted), `lefthook.template.yml`, `.github/workflows/{ci,heavy,_checks.reusable}.template.yml`. Rationale: [`recommendations/github-actions-frugality.md`](../recommendations/github-actions-frugality.md) |

## Adding a new template

See [`docs/CONTRIBUTING.md`](../docs/CONTRIBUTING.md) under Adding a template. Each template should:

- Be **minimal-but-complete** — enough that a user can run `setup/init-agent-config` and get a working project
- Use `<PLACEHOLDER>` markers for project-specific bits (project name, package name, etc.)
- Reference `tooling/` and `rules/` rather than duplicating their content
- Include a `TEMPLATE_README.md` listing the placeholders and any required post-setup steps
