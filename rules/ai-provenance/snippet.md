## AI provenance labels (22 November 2026, every agent, project and session)
<!-- AI-Provenance: tool=Claude Code 2.1.303; model=claude-opus-5-5; effort=xhigh; date=2026-11-22 -->

Label every AI generated code block and document block with the tool, model, model version and reasoning effort that produced it, so any line can be audited later.

- **Format.** `AI-Provenance: tool=<agent and version>; model=<model id>; effort=<level or none>; date=<YYYY-MM-DD>`, written in the file's own comment syntax (`#`, `//`, `/* */`, `<!-- -->`, `%`). Example: `# AI-Provenance: tool=Claude Code 2.1.303; model=claude-opus-5-5; effort=xhigh; date=2026-11-22`.
- **New files:** one label at the top, after any shebang, encoding line or required front matter.
- **Blocks added or substantially rewritten in an existing file** (a function, class, test, config section, document section): one label directly above the block, or directly under the section heading in a document. Trivial edits (a renamed symbol, a one token fix) are covered by the commit trailers.
- **Documents:** Markdown and HTML use a hidden `<!-- AI-Provenance: ... -->` comment; LaTeX uses `%`. Bilingual mirrors carry the same label.
- **Commits:** every commit with AI generated content adds trailers `AI-Tool:`, `AI-Model:` and `AI-Effort:`, in addition to any trailer the project already requires.
- **Formats without comments** (JSON, lock files, binary assets, generated data): rely on the commit trailers; a project may keep a `PROVENANCE.md` beside such files.
- **True values only.** Read the model id, version and effort from the running session (system prompt, CLI flags, config). Write `unknown` rather than guessing. Content produced by a subagent or another agent (Codex, opencode, Gemini, DeepSeek or others) carries that agent's tool and model, not the orchestrator's.
- **Never label** text the user wrote, quoted third party material, or content copied unchanged from a source; never remove or rewrite an existing label except to correct it.
