<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Master TOC

- [Project](#project)
- [Main files](#main-files)
- [Iteration](#iteration)
- [Checks](#checks)
- [Preview](#preview)
- [Git / deploy](#git--deploy)
- [Workflow](#workflow)

## Project

`<SITE_NAME>` — `<DESCRIPTION>`. Hosted on GitHub Pages (`<AUTHOR_GITHUB>/<REPO>`). Pure static HTML/CSS/JS — no build system, no bundler. Deployed at `<DEPLOY_URL>`.

## Main files

- `index.html` — the deployed site
- `locales/{en,zh,...}.json` — i18n translations loaded by `index.html`
- `data/*.json` — site data (citations, projects, etc.) loaded at runtime
- `css/main.css` — main stylesheet
- `js/main.js` — main script (i18n loader, theme switcher, etc.)
- `docs/` — project docs (PLAN.md, UPDATES.md if used; setup guides)

## Iteration

Keep pre-existing drafts. Make small changes directly and compare larger revisions against the requested design. Iterate on observed issues.

## Checks

Validate locale JSON and key parity. Preview relevant layouts in an available browser. Report anything unverified. A hook can help only when installed and enabled.

## Preview

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open `http://localhost:8000/index.html`. **Do not use `file://`** — it breaks `fetch()` calls (CORS-loaded JSON fails). Use the dev server.

## Git / deploy

- Remote: `<DEPLOY_URL>` (verify deployment settings before publishing)
- Before committing: run `git status` and `git diff` so the user can review. Do not commit unless explicitly asked.
- Commit messages: `feat:`, `fix:`, `style:`, `docs:`, `chore:` (Conventional Commits).

## Workflow

Prefer existing project conventions. Keep optional local imports explicit and check their resolved content in a fresh session. A plugin installation alone does not import these workflow rules. Distinguish source changes from permission changes and publication.
