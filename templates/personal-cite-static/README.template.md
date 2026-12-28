<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# <SITE_NAME>

> <DESCRIPTION>

## Master TOC

- [Live site](#live-site)
- [Local development](#local-development)
- [Structure](#structure)
- [License](#license)

## Live site

`<DEPLOY_URL>`

## Local development

```bash
python3 -m http.server 8000 --bind 127.0.0.1
# Open http://localhost:8000/index.html
```

## Structure

- `index.html` — main page
- `locales/{en,zh}.json` — i18n translations
- `data/*.json` — site data (citations, projects, ...)
- `css/`, `js/`, `images/`, `res/` — assets

## License

<PROJECT_LICENSE_AND_TERMS>
