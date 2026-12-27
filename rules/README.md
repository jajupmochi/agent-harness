# Rules

> Workflow conventions that shape Claude's behavior in a downstream project. Each rule has a long-form `RULE.md` (rationale, examples, exceptions) and a short `snippet.md` (drop-in for `CLAUDE.md` via `@import`).

## Master TOC

- [How to use](#how-to-use)
- [Rule index](#rule-index)
- [Scope tags](#scope-tags)
- [Adding a new rule](#adding-a-new-rule)

## How to use

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

Use a reviewed local import or the managed profile described in [Consumption](../docs/CONSUMPTION.md). Registration alone does not activate a rule. Keep project overrides and explicit strict preferences.

## Rule index

32 registered rules. The [shared profile](../adapters/manifest.source.json) selects ten. Other rules can be chosen per project.

| Rule | Scope | When applies |
|---|---|---|
| [`native-capability-first`](native-capability-first/RULE.md) | universal | Prefer the simplest effective native capability. Preserve privacy, user choices and safety checks. |
| [`chinese-output`](chinese-output/RULE.md) | personal | User's final-output language preference is Chinese |
| [`pre-edit-confirmation`](pre-edit-confirmation/RULE.md) | universal | Do authorized reversible work directly. Confirm unclear scope, irreversible steps and explicit strict checkpoints. |
| [`no-ssh-username-probing`](no-ssh-username-probing/RULE.md) | universal | Before SSH: confirm the exact username, try once, ask on failure — never loop candidate usernames (trips fail2ban → IP ban). Enforced by the `ssh-guard` hook |
| [`phased-planning`](phased-planning/RULE.md) | universal | Plan dependencies and risks when needed. Pause at requested checkpoints. |
| [`plugin-preflight`](plugin-preflight/RULE.md) | universal | Check availability, compatibility and permissions when needed. |
| [`ui-iteration-loop`](ui-iteration-loop/RULE.md) | ui-project | Compare rendered work with the reference, then iterate on observed gaps. |
| [`output-brevity`](output-brevity/RULE.md) | personal | Lead with the answer. Honor exact output constraints. |
| [`writing-style`](writing-style/RULE.md) | personal | Preserve meaning, qualifications and technical terms. Edit only the requested scope. |
| [`tool-proactivity`](tool-proactivity/RULE.md) | personal | Use a tool when it adds value within the authorized scope. |
| [`browser-session-hygiene`](browser-session-hygiene/RULE.md) | personal | Close agent-opened browser tabs; signed-in browsing read-only; chrome-devtools vs Playwright per job |
| [`business-doc-standards`](business-doc-standards/RULE.md) | personal | Founder-facing business/funding docs: textbook voice, audience currency, verified external sources only, clickable + archived citations, abbreviation tables, step-by-step reading guide |
| [`no-reread-files`](no-reread-files/RULE.md) | personal | Reuse reliable context. Refresh affected details when evidence changes. |
| [`clickable-links`](clickable-links/RULE.md) | personal | Every commit / file / line / PR / doc / source reference is a FULL clickable link — never a bare hash, partial path, or half URL |
| [`human-readable-output`](human-readable-output/RULE.md) | personal | Give concise, actionable answers in the requested form. |
| [`design-artifacts`](design-artifacts/RULE.md) | personal | Designed an API / UI? List endpoints with clickable LOCAL test links (Swagger/Storybook) + give the live preview link + embed a screenshot — in the doc AND the summary |
| [`bilingual-docs`](bilingual-docs/RULE.md) | optional | `NAME.md` + `NAME.zh.md` convention for human-facing docs |
| [`end-of-turn-marker`](end-of-turn-marker/RULE.md) | personal | Optional workflow marker. Omit it for exact output. |
| [`always-on-verification`](always-on-verification/RULE.md) | research-pkg | Verify claims with relevant checks. Look for alternative explanations of research conclusions. |
| [`autorun-mode`](autorun-mode/RULE.md) | personal | Continue authorized work through verification, without automatic publishing or configuration changes. |
| [`multi-round-redesign`](multi-round-redesign/RULE.md) | ui-project | Choose iterations using measured gaps and the user’s requested scope. |
| [`latex-edit-policy`](latex-edit-policy/RULE.md) | research-pkg | When editing `.tex`/`.sty`/`.cls`/`.bib`: hard fixes direct, soft (content) edits comment-don't-delete with `% [orig YYYY-MM-DD]` inline backup |
| [`test-first`](test-first/RULE.md) | personal | Write tests before/alongside any code change, at every level touched; run the FULL suite with a before/after delta, not just the target test |
| [`design-modes`](design-modes/RULE.md) | personal | Match verification to risk and the user’s goal. |
| [`regression-test-on-bugfix`](regression-test-on-bugfix/RULE.md) | universal | Every bug fix MUST ship a regression test that FAILS on the old code and PASSES after the fix (red→green); a behavioral fix without one is not done |
| [`incremental-delivery`](incremental-delivery/RULE.md) | universal | Ship completed, independent pieces as they finish (verify → push staging → remote+visual verify → report per piece); don't idle-wait for the whole batch. Hold only genuinely dependent / unverifiable / authorization-gated work |
| [`parity-restoration`](parity-restoration/RULE.md) | universal | Reconciling env↔env (staging↔prod, 1:1 restore)? Enumerate a component/page PLAN first so nothing is missed, compare each deterministically, then route by direction: reference→target data auto-synced, target→reference additions LISTED for the owner. Never modify the reference |
| [`root-cause-before-fix`](root-cause-before-fix/RULE.md) | personal | Before fixing any bug: reproduce + locate (`file:line`), read the failing line's history (`git log -L` / blame), compare with the baseline branch to classify regression vs pre-existing latent fragility + answer "why now?", trace the bad value to its origin, then fix at the correct layer and record the finding. Never patch-first |
| [`fallback-discipline`](fallback-discipline/RULE.md) | personal | Fallback / `pass` / swallowed exception judged by scenario: production allows it but MUST log the trigger + why the primary failed; test/dev is presumed guilty — fix on the spot or raise loudly, never silently hide a bug. Dividing question: "if this fires, does someone find out?" |
| [`commit-discipline`](commit-discipline/RULE.md) | universal | Every commit follows conventional-commit format (`type(scope): description`); no empty or one-word messages. For non-native models, the `commit-msg` hook from `scripts/codex_commit_msg.sh` enforces it |
| [`deploy-process`](deploy-process/RULE.md) | optional | Authorized deployment procedures and backups. |
| [`ai-provenance`](ai-provenance/RULE.md) | universal | Every AI generated code or document block carries an `AI-Provenance:` comment (tool, model, version, effort, date) and every such commit adds `AI-Tool:`, `AI-Model:`, `AI-Effort:` trailers, for audit |

## Scope tags

| Tag | Meaning |
|---|---|
| `universal` | Apply to every project |
| `personal` | A user-preference rule. Apply if the user opts in at scaffold time |
| `ui-project` | Apply only to frontend / UI work |
| `optional` | Don't auto-apply; the setup skill asks per project |

The `setup/init-agent-config` skill (P8) reads each rule's frontmatter `scope:` and offers it based on project type.

## Adding a new rule

See [`docs/CONTRIBUTING.md`](../docs/CONTRIBUTING.md) §"Adding a rule". Summary:

1. Create `rules/<kebab-name>/`
2. Add `RULE.md` (frontmatter + body) and `snippet.md` (drop-in for `CLAUDE.md`)
3. Update `INVENTORY.md` and `INVENTORY.zh.md` in the same edit batch
