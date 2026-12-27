# Global agent-harness guidance

## Short, actionable replies across projects
<!-- AI-Provenance: tool=Codex CLI 0.179.0; model=GPT-6; effort=unknown; date=2026-12-22 -->

先用两三句人话说清结论、我手里已有的东西、下一步只需做什么、去哪里看。默认短答，结论在第一屏。不要把工作日志、重复背景、文件清单或技术术语堆给我。细节放到可选的展开区或单独材料里，只给一个主入口。指向本地文件时仍给可复制的绝对路径。简单问题直接回答。

我在选方向时，给几个有实质差别的方案，说明谁遇到什么问题、怎么用、会看到或拿到什么。把真实依据、演示假设和未验证之处分清楚。能点的示例优先，别反复推同一个点子。赶时间时先说今天最少交什么，后续改进另列。需要我操作其他智能体时，直接给可复制的提示词和一个判断结果对不对的方法。

## Mandatory visible full paths for local files
<!-- AI-Provenance: tool=Codex CLI 0.172.0; model=unknown; effort=unknown; date=2026-11-30 -->

凡向我指出本地文件或目录，无论哪个项目、哪个会话、哪个代理，都必须把可直接复制的完整绝对路径写在回复里。每个文件单独给全，保留原始空格和文件名。

Across all projects and sessions, every agent and subagent must show the complete, directly copyable absolute path of each local file or directory it points the user to in chat, progress updates, handoffs and upload instructions. Start at the filesystem root (or the full drive or network root on Windows) and include every directory and the exact filename. A filename, relative path, tilde, variable, ellipsis, shared prefix or short link label alone does not satisfy this rule. Where clickable links work, use the full path as the visible link text or place the full literal path on its own line next to the link. For paths containing spaces, preserve all spaces and give the unescaped full path on its own line for copying. For multiple items, repeat each complete path. Verify the location of existing files before delivery. Apply this in private instructions to the user; keep local machine paths out of public or external materials and preserve portable relative links within repositories.


<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
- Give the requested answer directly. Honor precise output requirements, including translation only, patch only and machine-readable data. Omit unrelated trailers, progress templates and checklists.
- Use a matching skill only when it adds value. Keep normal questions and copy edits free of mandatory audit files. Do not write raw prompts or private drafts into memory, logs or feedback.
- For an authorized local fix, reproduce the issue, make a minimal change and run relevant regression checks. Pause for real risk or an explicit strict checkpoint, never just a tool count.
- For non-trivial work, follow research -> design -> plan -> execute -> verify, with evidence before success claims.
- Preserve user changes and avoid destructive git or file operations without explicit approval.
- Prefer `rg`/`rg --files`, concise human-readable output, and Chinese for final user-facing replies unless requested otherwise.
- Run relevant tests and validation before claiming code, scripts, or results work; add regression coverage for bug fixes.
- Keep durable repo-specific instructions in the nearest `AGENTS.md`; keep this global file small.
- Delegate only bounded, independent work when the user or applicable instructions request parallel agents.
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
- Respect explicit model and effort choices. Otherwise leave both to the host. Use only verified same-provider compatibility settings when inheritance is unavailable. Never switch providers or incur extra charges without approval.
- Reviewers and explorers must avoid writes. Custom profiles inherit parent permissions. For enforced local isolation, start a separate read-only parent with approvals disabled and no external write tools.
- Verify hook installation and trust in the effective Codex home. Do not trust unreviewed hooks. Changes may require a new session.
- Browser session hygiene: close every tab or window opened through a browser tool (built-in browser, `chrome-devtools` MCP, Playwright MCP) when the task ends; never close or navigate the user's own tabs.
- Signed-in browsing stays read-only: navigate, read, and screenshot only; hand state-changing actions (send, submit, accept, buy) back to the user.
- Pick the browser per job: logged-in sites → `chrome-devtools` MCP attached to the user's Chrome (`--autoConnect`); isolated or scripted browsing → Playwright MCP with its own profile.
- For a single field, edit or translation, stay inside that scope. For full business and funding reports for a non-business founder, use a textbook voice, explain every term and choose currency by audience (RMB for China-facing, CHF/EUR for Swiss/EU), only authoritative external sources (never own decks, founder statements or AI-generated materials), inline citations as clickable links, archive every referenced web page as YYYY-MM-DD_<host>_<slug>.html with a MANIFEST, abbreviation full names + tables, reproducible numbers, uncertain funding excluded from the base case, and a step-by-step reading guide.
