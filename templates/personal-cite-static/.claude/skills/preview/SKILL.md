---
name: preview
description: Preview this site's local HTML, scripts and locale requests over HTTP.
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Preview

Reuse a verified preview for this project when available. Otherwise serve only the public site files from a directory without credentials or private material.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/index.html` and check locale requests. If the port belongs to another process, choose an unused port. Stop only the server you started when the preview is no longer needed.
