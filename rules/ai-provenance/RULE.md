---
name: ai-provenance
description: Label every AI generated code block and document block with the tool, model, model version and reasoning effort that produced it (a comment in the file's own syntax plus commit trailers), so every line can be audited later. Applies to every agent, project and session.
scope: universal
rationale: The applicant works with several agents and models (Claude Code, Codex, opencode, DeepSeek, Gemini and others) on the same repositories. Without a record of which model wrote which block at which effort, quality problems cannot be traced to their source, reviews cannot weigh a block by the strength of the model that wrote it, and audits of AI use are impossible. A short machine readable label at the block plus commit trailers is cheap to write and easy to search.
---
<!-- AI-Provenance: tool=Claude Code 2.1.303; model=claude-opus-5-5; effort=xhigh; date=2026-11-22 -->

# ai-provenance

> Requested by the applicant on 22 November 2026: "今后所有ai生成的代码块和文档块标注所使用的ai模型、模型版本、effort（如果有）、所用工具如agent，以便于审计。这个规则加入所有的agent的所有的项目的所有sessions".

## Master TOC

- [The label](#the-label)
- [Where labels go](#where-labels-go)
- [Commit trailers](#commit-trailers)
- [Getting the values right](#getting-the-values-right)
- [Exceptions](#exceptions)
- [Searching](#searching)

## The label

```
AI-Provenance: tool=<agent and version>; model=<model id>; effort=<level or none>; date=<YYYY-MM-DD>
```

Written in the comment syntax of the file:

| File type | Example |
|---|---|
| Python, shell, YAML, TOML | `# AI-Provenance: tool=Claude Code 2.1.303; model=claude-opus-5-5; effort=xhigh; date=2026-11-22` |
| JavaScript, TypeScript, CSS, C family | `// AI-Provenance: tool=Codex CLI 0.171.0; model=gpt-6.2-astra; effort=xhigh; date=2026-11-22` (CSS uses `/* ... */`) |
| Markdown, HTML | `<!-- AI-Provenance: tool=opencode 2.0.32; model=deepseek-v4-pro; effort=none; date=2026-11-22 -->` |
| LaTeX | `% AI-Provenance: tool=Claude Code 2.1.303; model=claude-opus-5-5; effort=xhigh; date=2026-11-22` |

## Where labels go

1. **New file:** one label at the top, after a shebang, an encoding declaration, a `<!doctype>` or required front matter.
2. **Added or substantially rewritten block in an existing file** (function, class, test case, config section, document section): one label directly above it, or directly under the section heading in a document.
3. **Trivial edits** (rename, one token fix, formatting): no inline label; the commit trailers record them.
4. **Bilingual mirrors** (`NAME.md` and `NAME.zh.md`) carry the same label.
5. A block later rewritten by another model gets a new label; keep the old one only if parts of the earlier block remain.

## Commit trailers

Every commit that contains AI generated content adds:

```
AI-Tool: Claude Code 2.1.303
AI-Model: claude-opus-5-5
AI-Effort: xhigh
```

These come in addition to any trailer the project already requires (for example a `Co-Authored-By` line or a commit-msg hook's own trailer).

## Getting the values right

- Read the values from the running session: the system prompt (model id), CLI flags or config (`--effort`, `model_reasoning_effort`, `-m`), and the tool's `--version`.
- If a value cannot be established, write `unknown`. Never guess or copy another session's values.
- Content written by a subagent or by another agent carries **that** agent's tool, model and effort. An orchestrator that only reviewed or merged it does not relabel it; if it edited the block substantially, it adds its own label above the earlier one.

## Exceptions

- Do not label text the user wrote, quoted third party material, or content copied unchanged from a source.
- Formats without comments (JSON, lock files, binary assets, generated data) rely on commit trailers; a project may keep a `PROVENANCE.md` next to them.
- Never remove or rewrite an existing label except to correct a wrong value.

## Searching

```bash
rg -n "AI-Provenance:" .                       # every labelled block
git log --format='%h %s%n%(trailers:key=AI-Model)' # models per commit
```
