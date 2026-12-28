<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Template: personal-cite-static

> Static personal academic site starter. Based on the patterns in `<personal-site>` (HTML/CSS/JS, no build, i18n via JSON, GitHub Pages deploy, bilingual docs, chrome-devtools MCP visual verification).

## What you get

| File | Purpose |
|---|---|
| `CLAUDE.template.md` | Project's `CLAUDE.md` with preview, translation and layout checks |
| `README.template.md` | Project README skeleton |
| `index.template.html` | Minimal HTML5 starter with i18n placeholders (`data-i18n` attributes) |
| `locales/en.template.json` + `locales/zh.template.json` | i18n translation skeletons |
| `.gitignore` | Standard ignores + .claude local state |
| `.claude/settings.template.json` | PostToolUse:Write\|Edit hook running `jq empty` on locales/data JSON files |
| `.claude/skills/preview/SKILL.md` | `/preview` — start `python3 -m http.server` |
| `.claude/skills/verify-visual/SKILL.md` | `/verify-visual` — compare the rendered page with a reference |
| `.claude/skills/i18n-sync/SKILL.md` | `/i18n-sync` — check key parity across `locales/*.json`, add missing keys |

## Placeholders to replace

After copying:

| Placeholder | Replace with |
|---|---|
| `<SITE_NAME>` | Site title (e.g., "Linlin Jia") |
| `<DESCRIPTION>` | Site description / tagline |
| `<AUTHOR_NAME>` | Your name |
| `<AUTHOR_GITHUB>` | Your GitHub handle |
| `<DEPLOY_URL>` | Deployed URL (e.g., `https://<handle>.github.io`) |

## Try the starter

Work in an empty staging directory. Remove the `.template` component from selected file names. Replace only the intended fields, check for unresolved placeholders and review all links. Retain the project's license. Keep hook examples inactive until the exact commands and paths have been reviewed. A project with existing settings requires a per-entry merge.

Serve only public files on loopback using `python3 -m http.server 8000 --bind 127.0.0.1`. Check the locale requests in a browser, run the key comparison and inspect narrow and wide layouts. Treat deployment as a separate action.
