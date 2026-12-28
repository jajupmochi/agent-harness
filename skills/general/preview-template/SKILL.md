---
name: preview-template
description: "Find and start the project's local preview when the user needs a running application."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# /preview

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Prefer a verified running instance of the intended revision, a direct file or the project's
documented preview. Check which one the task needs. Use loopback for local HTTP. Inspect the
script and serving directory first, including symlinks and sensitive files. Do not expose
the repository root, contact live services or install packages as a side effect.

Use the applicable example below if the project has no clear instructions. Adjust the working
directory, bind address and entry point to the target. Keep shared examples intact.

## Static site (HTML / CSS / JS, no build)

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory ./public
# Example entry http://127.0.0.1:8000/<entry-page>.html
```

Use `file://` for self-contained pages. If `fetch()` or module loading fails there, use a reviewed
public directory such as `./public` over HTTP. Check that it contains only the intended assets.

## Vite (Vue / React / Svelte)

```bash
npm run dev -- --host 127.0.0.1
# Example http://127.0.0.1:5173/
```

## Next.js

```bash
npm run dev -- --hostname 127.0.0.1
# Example http://127.0.0.1:3000/
```

## MkDocs (docs site)

```bash
# Requires an existing project environment with mkdocs and any configured theme, e.g. mkdocs-material
mkdocs serve --dev-addr 127.0.0.1:8000
# Example http://127.0.0.1:8000/
```

## Storybook

```bash
npm run storybook -- --host 127.0.0.1 --no-open
# Example http://127.0.0.1:6006/
```

## Notes for the agent

- For a long-lived process, retain a handle in a managed background session where supported.
- Verify the route, expected content and failed assets. Report a URL only if it remains available.
- On a port collision, identify the listener and use another free port such as `8001` when supported.
  Preserve other services. Stop only the server you started once the user and checks no longer need it.
- If a dependency is missing, check the documented environment or a prebuilt output. Report what
  remains unverified when the available options cannot reproduce the target.

## Customization checklist

- [ ] Select the relevant example when preparing a separate project-specific template
- [ ] Add the project's actual entry URL / port
- [ ] Add any project-specific env vars or pre-commands (e.g., `WANDB_MODE=disabled npm run dev`)
- [ ] If `npm run dev` is wrapped (e.g., `npm run dev:full`), use the wrapped command
