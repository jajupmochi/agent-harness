# JS Build + Test + Styling
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

> Reuse the project’s package manager and lockfile. These examples identify candidate dependencies. Only install or generate files within the authorized scope, after checking compatible versions and scripts.

> Build tools, testing frameworks, styling pipelines for frontend projects. **Context:** `ui-project`.

## Master TOC

- [Build tools / scaffolds](#build-tools--scaffolds)
- [Testing frameworks](#testing-frameworks)
- [Styling pipeline](#styling-pipeline)
- [Formatting](#formatting)

## Build tools / scaffolds

| Tool | When to use | Install / scaffold |
|---|---|---|
| `vite` | Fast dev server + build for Vue / React / Svelte | Check `create-vite` for a new project. |
| `next` (Next.js) | React app framework (SSR, RSC, file routing) | Review the `create-next-app` template before scaffolding. |
| `electron` + `electron-builder` | Desktop app shell + packaging | `npm i -D electron electron-builder` |
| `bun` | Fast JS runtime / bundler / pkg-mgr (Node alternative) | Use the existing runtime unless a change is requested. |
| `@vitejs/plugin-vue` | Vite + Vue integration | `npm i -D @vitejs/plugin-vue` |
| `@vitejs/plugin-react` | Vite + React integration | `npm i -D @vitejs/plugin-react` |
| `puppeteer` | Headless Chrome via Node — useful for one-off screenshot scripts | Use the project version. Review any browser download first. |

Keep the existing build system. For a new application, choose a scaffold compatible with its framework and deployment target.

## Testing frameworks

| Tool | When to use | Install |
|---|---|---|
| `vitest` | Vite-native test runner — replaces Jest for Vite projects | `npm i -D vitest jsdom` |
| `@playwright/test` + `playwright` | End to end browser testing | Reuse approved browser binaries. Installing system dependencies is a separate change. |
| `@testing-library/react` + `dom` + `user-event` + `jest-dom` | React component testing (DOM-level assertions) | `npm i -D @testing-library/react @testing-library/dom @testing-library/user-event @testing-library/jest-dom` |
| `@vue/test-utils` | Vue component testing | `npm i -D @vue/test-utils` |
| `storybook` | Component dev environment + visual testing | Review the initialization diff in a disposable directory first. |
| `@vitest/coverage-v8` | Vitest coverage with v8 | `npm i -D @vitest/coverage-v8` |

**Decision**:

- Unit / component → vitest + testing-library
- Integration and browser flows → Playwright
- Visual regression / design review → storybook + chromatic (optional)

See [web auditing](web-auditing.md) for browser checks. External visual testing can upload screenshots. Confirm scope before using it.

## Styling pipeline

| Tool | When to use | Install |
|---|---|---|
| `tailwindcss` (v4) | Utility-first CSS framework | `npm i -D tailwindcss@4` |
| `@tailwindcss/postcss` | Tailwind v4 PostCSS plugin (for Vite v4 + or any PostCSS pipeline) | `npm i -D @tailwindcss/postcss@4` |
| `@tailwindcss/vite` | Tailwind v4 Vite plugin (preferred for Vite projects) | `npm i @tailwindcss/vite@4` |
| `autoprefixer` | Auto vendor-prefix CSS | `npm i -D autoprefixer` |
| `postcss` | CSS post-processing (transitive in most cases) | `npm i -D postcss` |
| `tailwindcss-animate` | Animation utilities aligned with Tailwind | `npm i tailwindcss-animate` |

For Tailwind v4 with Vite, match the major versions of `tailwindcss` and `@tailwindcss/vite`. Review both the Vite and CSS entry changes.

## Formatting
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use the project’s installed formatter. For a read-only check on a known file, use `prettier --check src/example.js` or [Ruff](cli-tools.md) with `ruff format --check src/example.py`. Substitute the intended path. Keep edits limited to the authorized files and preserve unrelated changes.
