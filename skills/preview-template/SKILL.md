---
name: preview-template
description: "Find and start the project's local preview when the user needs a running application."
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
Resolve this skill directory to its real path before opening sibling files.

# preview-template

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use the existing app or preview mechanism if it serves the intended version. For self-contained
HTML, open the file directly. If modules, fetch requests or server rendering require HTTP, use
the project's documented command and bind to loopback. Check scripts before running them.

If the preview fails, confirm the entry path, working directory, dependencies, port and actual
response before changing anything. Pick a free port if supported. Leave other processes alone.
Run a needed server in a managed background session and stop your own when done unless the
user still needs it. Share the verified local URL only while it is reachable.

For framework examples or a missing start command, consult `../general/preview-template/SKILL.md`
as needed. Starting a preview grants no permission to install, publish or expose private files.
