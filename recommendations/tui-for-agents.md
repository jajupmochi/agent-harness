# Terminal / TUI Setup for Orchestrating AI Coding Agents

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

This historical Ubuntu comparison considers a terminal workflow for developers who cannot rely on a graphical editor. Check the installed versions and permission settings. The package examples are leads for authorized setup only. Do not start sessions, adopt global settings or change approval policy from a recommendation alone.

The comparison covers

1. **Multiple concurrent sessions**
2. **Multiple sub-agents** + switching / interacting between them
3. **Interaction between sessions / sub-agents**
4. **Code diff review**
5. **Human-in-the-loop (HITL)** approve / reject flows

Throughout, "verified" means a claim was checked against the tool's own GitHub /
site; "unverified" means it appeared in secondary write-ups only and should be
confirmed before relying on it.

---

## TL;DR recommendation

- **Primary stack:** `zellij` (workspace/multiplexer) + **claude-squad** (agent
  session orchestrator with git-worktree isolation) + `lazygit` + `delta`
  (diff review + staging) + each agent CLI's own built-in HITL prompt.
- **Runner-up multiplexer:** `tmux` — pick it over Zellij if you live on SSH /
  remote servers or need the mature scripting ecosystem (claude-squad itself is
  built on tmux, so tmux is effectively always present under the hood).
- **Honest gap:** no single terminal tool cleanly does requirement (3),
  *rich interaction between running agents*. The orchestrators give you
  side-by-side isolation and manual hand-off; true agent-to-agent messaging
  exists only in newer, less-proven tools (see the gaps section).

### Mobile remote profile (recorded 2026-07-15)

For phone access, use a server-side persistent session; the phone is only a thin
terminal and stores no model/API credentials.

1. **Private transport:** put the phone and Ubuntu host in the same Tailscale
   tailnet. Prefer Tailscale SSH with a narrow access policy and
   `action: "check"`, or conventional OpenSSH over the Tailscale address. Do
   not expose a new public SSH or browser-terminal port only for mobile access.
   Tailscale documents that SSH is identity/policy controlled and WireGuard
   encrypted: <https://tailscale.com/docs/features/tailscale-ssh>.
2. **Persistent server session:** use `tmux new -As agents` for the mobile
   entry point. This is the best phone default because claude-squad already uses
   tmux and the session survives app suspension or network changes. Use Zellij
   as the desktop-first alternative, but do not nest Zellij and tmux merely for
   decoration.
3. **iPhone/iPad:** choose **Blink Shell** when Mosh, keyboard customization,
   and terminal gestures matter; its official quick start supports both
   `mosh user@host` and `ssh user@host`:
   <https://docs.blink.sh/>.
4. **Cross-platform phone client:** choose **Termius** when the same saved-host
   UI is wanted on iOS and Android. Its official site lists both platforms and
   SSH support: <https://termius.com/>. Keep private keys device-bound where
   possible; do not sync project secrets or model tokens into the client.
5. **Unstable cellular links:** Mosh is optional, not required. It is designed
   for roaming and intermittent connectivity (<https://mosh.org/>), but it adds
   a server package and UDP policy surface. Start with Tailscale + SSH + tmux;
   add Mosh only after that path is working and its UDP range is explicitly
   allowed.

Operationally: connect to the MagicDNS hostname, run
`tmux new -As agents`, and reattach after the phone sleeps. For incident
response or approvals this is excellent; for long diffs and multi-pane
orchestration, return to a laptop-sized terminal.

---

## 1. Terminal multiplexers / workspace TUIs

These give you the multi-pane, multi-session canvas. They satisfy (1) directly
and (2) by convention (one agent per pane/tab). They do **not** know anything
about agents, diffs, or approvals — they are the substrate.

### tmux

- **What:** The veteran terminal multiplexer. Panes, windows, detachable
  sessions that survive SSH drops. Unix-philosophy: minimal, scriptable,
  universally available.
- **Maps to reqs:** (1) strong — detachable persistent sessions; (2) manual —
  one agent per pane/window, switch with prefix keys; (3) only via scripting
  (`send-keys` to pipe text between panes); (4)/(5) — none natively (delegated to
  the agent CLI + a diff tool).
- **Package**. `tmux`
- **License:** ISC. **URL:** <https://github.com/tmux/tmux>

### Zellij

- **What:** Modern Rust multiplexer. Sensible defaults with **no config file**,
  on-screen keybinding hints, **floating and pinned panes** (a log/monitor pane
  that stays on top — tmux cannot do this with its strictly-tiled panes),
  layouts, and a plugin system using WebAssembly.
- **Maps to reqs:** (1) strong — sessions persist like tmux, work identically
  over SSH; (2) manual but the floating/pinned panes make watching several
  agents at once nicer; (3) via layouts + plugins (still not agent-aware); (4)/(5)
  — none natively.
- **Why it wins for many agent panes:** pinned floating panes let you keep one
  agent's output hovering while you work others; zero-config first run; visual
  keybinding hints lower the cognitive load of juggling many panes.
- **Source**. Review a specific upstream release or an approved distribution package.

- **License:** MIT. **URL:** <https://github.com/zellij-org/zellij>

### WezTerm

- **What:** GPU-accelerated terminal **emulator** with *built-in* multiplexing
  (so you don't strictly need tmux/Zellij). Lua-configured; multiplexing works
  locally and over SSH domains.
- **Maps to reqs:** (1) yes — panes/tabs/workspaces, and its mux server persists;
  (2) manual; (3) via Lua scripting; (4)/(5) — none natively. **Environment requirement.** WezTerm needs a GUI environment (it *is* the terminal window). On an
  Ubuntu box where the graphical stack is the thing that crashes, a GUI-bound
  emulator is a weaker bet than a multiplexer you can run inside any stable
  terminal (or headless over SSH). tmux/Zellij survive a GUI restart; WezTerm's
  window does not.
- **Package**. Check the approved source for `wezterm`.

- **License:** MIT. **URL:** <https://github.com/wezterm/wezterm>

**Multiplexer pick: Zellij** for a fresh setup (floating panes + zero-config),
with **tmux** as the safe, ubiquitous fallback — and note tmux is a hard
dependency of claude-squad anyway.

---

## 2. Agent-orchestration TUIs built for AI CLIs

These are the category that actually maps to the hard requirements (2), (3),
(5). They wrap the agent CLIs, give each task an isolated git worktree, and put
many agents behind one TUI.

### claude-squad  *(verified — primary pick in this category)*

- **What:** Go TUI that manages multiple AI terminal agents at once. Each task
  gets an **isolated git worktree** (same repo, own branch, own working dir), and
  each agent runs in its own **tmux** session under the hood. Supported agents
  via configurable launch commands: **Claude Code, Codex, Gemini, Aider,
  OpenCode, Amp**.
- **Maps to reqs:**
  - (1) **Multiple sessions** — core purpose; many agents in parallel, each
    isolated.
  - (2) **Multiple sub-agents + switching** — central instance list; select/
    switch between agent instances in one terminal.
  - (3) **Interaction between sessions** — *limited.* Isolation is the point, so
    cross-agent talk is manual (you review one worktree's branch, then feed
    results to another). No built-in agent-to-agent message bus.
  - (4) **Diff review** — yes: "checkout" a change to **pause** the session and
    review modifications before committing.
- (5) **HITL** includes a review step. Keep approvals enabled.
- **Setup**. Check for an existing executable and the required `tmux` and `gh` tools. Avoid adding a global shortcut over an existing command.

- **License:** AGPL-3.0. **URL:** <https://github.com/smtg-ai/claude-squad>
- **Note on "Crystal":** the older *Crystal* multi-agent tool has been rebranded
  **Nimbalyst** — treat "Crystal" as a legacy name, not a separate current
  option. (<https://nimbalyst.com/>)

### opencode  *(verified — strong single-agent TUI with native multi-session)*

- **What:** Popular open-source terminal-native coding agent (Bubble Tea TUI). A
  **persistent background server** + TUI client, so sessions survive terminal
  disconnects / SSH drops / sleep. Connects to many model providers (Anthropic,
  OpenAI, Gemini, Bedrock, OpenRouter, …). Stores conversations/sessions in
  SQLite, supports the Language Server Protocol (LSP) and tracks changes during a session.
- **Maps to reqs:** (1) **native multiple concurrent sessions**, each with its
  own context/history/model — e.g. a "research" session separate from an
  "implementation" one; (2) sessions ≈ sub-agents, switch within the TUI; (3)
  not a cross-agent bus (sessions are independent); (4) it tracks and shows file
  changes; (5) built-in permission/approval prompts (see §4).
- **Source**. Prefer the project’s existing OpenCode installation. **License**. MIT.

- **URL:** <https://github.com/sst/opencode>  *(note: an older repo lives at
  `opencode-ai/opencode`; the actively maintained one is `sst/opencode`.)*

### Newer orchestrators *(exist per listings; deeper feature claims UNVERIFIED)*

These appear in curated directories and secondary write-ups and are worth a look,
but I could not fully verify each feature against the source in this pass — treat
specifics as **unverified** until you check the repo:

- **agent-deck** — "Terminal session manager for AI coding agents. One TUI for
  Claude, Gemini, OpenCode, Codex, and more." Worktree-aware, MCP integration.
  <https://github.com/asheshgoplani/agent-deck> *(repo confirmed to exist;
  feature depth unverified)*
- **Conduit** — run Claude Code / Codex / Gemini side-by-side, tab-based session
  management, real-time streaming, token tracking. <https://getconduit.sh/>
  *(site returned 403 to automated fetch; unverified)*
- **thurbox** — multi-session TUI orchestrator over persistent tmux sessions,
  git-worktree isolation, remote SSH sessions, and **inter-session messaging**
  (would address req 3). *Unverified — confirm before relying on it.*
- **amux** — "agent multiplexer" for dozens of parallel Claude Code sessions,
  web dashboard, watchdog, kanban, **agent-to-agent REST API**. *Unverified.*
- **hcom** — shared **messaging / event bus** that hooks Claude Code, Codex,
  OpenCode and others so agents can message/observe/spawn each other mid-turn
  (directly targets req 3). *Unverified — most interesting for interaction, least
  proven.*
- **ntm (Named Tmux Manager)** — spawn/tile/coordinate multiple agents across
  tmux panes with a command palette. *Unverified.*

Curated directories to track for new entrants:
<https://github.com/bradAGI/awesome-cli-coding-agents> and
<https://github.com/andyrewlee/awesome-agent-orchestrators>.

---

## 3. TUI diff / review tools (req 4)

The orchestrator pauses the agent; these let you actually *read* the change and
stage it. Two axes: a **git TUI** (navigate/stage/commit) and a **diff pager**
(make the diff readable). Best results combine one of each.

### lazygit  *(git TUI — pick)*

- **What:** Full-featured terminal UI for git: staging by file/hunk/line,
  interactive rebase, custom patches, **worktree support** (pairs naturally with
  claude-squad's worktrees), branch management.
- **Maps to reqs:** (4) strong — the primary human review + stage + commit
  surface after an agent edits; (5) it *is* the human gate for what gets
  committed. Can use **delta** or **difftastic** as its diff pager
  (`git.paging.externalDiffCommand`).
- **Source**. Check the distribution package or a reviewed upstream release.

- **License:** MIT. **URL:** <https://github.com/jesseduffield/lazygit>

### gitui

- **What:** Blazing-fast Rust git TUI. Lighter and quicker to start than lazygit
  on very large repos.
- **Maps to reqs:** (4) yes — stage/commit/diff; slightly fewer power features
  than lazygit (e.g. interactive-rebase workflows are less deep).
- **Choose it when:** huge repos where startup speed / memory matter.
- **Package**. `gitui`.
- **License:** MIT. **URL:** <https://github.com/gitui-org/gitui>

### delta (git-delta)  *(diff pager — pick)*

- **What:** Syntax-highlighting pager for git diffs: line numbers, side-by-side
  view, themes, word-level highlighting. Configured as git's `core.pager` and/or
  as lazygit's pager.
- **Maps to reqs:** (4) makes every diff far more readable; pure viewer (no
  staging). Best combined with lazygit for the staging half.
- **Package**. `git-delta` provides the `delta` binary.
- **License:** MIT. **URL:** <https://github.com/dandavison/delta>

### difftastic (difft)

- **What:** **Structural** diff — parses syntax and diffs the tree, so it ignores
  noise like reflowed whitespace and shows semantically meaningful changes.
  Minimalist output.
- **Maps to reqs:** (4) excellent for "what actually changed structurally,"
  complementary to delta's line-level highlighting. Use as a git external diff or
  as lazygit's `externalDiffCommand: difft --color=always`.
- **Package**. `difftastic`. **License:** MIT.
- **URL:** <https://github.com/Wilfred/difftastic>

**Diff pick:** **lazygit + delta** as the default (readable diffs + full staging),
add **difftastic** as a toggle for structural review of gnarly refactors.

---

## 4. Human-in-the-loop / approval (req 5)

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Check each agent’s active permission settings before opening additional sessions. Shell commands, filesystem changes and network access can have different controls. A terminal multiplexer can display prompts. It cannot enforce the same policy across hosts. See [Claude Code permissions](https://code.claude.com/docs/en/permissions).

The [review hook](../hooks/review-gate/README.md) depends on host support, registration and trust. Verify the relevant evidence for an actual code change. Review completion cannot grant permission to commit, publish or send data.

## Comparison table

| Tool | Category | (1) Multi-session | (2) Multi-agent + switch | (3) Inter-agent interaction | (4) Diff review | (5) HITL | Source or package | License |
|---|---|---|---|---|---|---|---|---|
| tmux | Multiplexer | Strong (detach/persist) | Manual (pane/window) | Scripting only (`send-keys`) | No | No | `tmux` | ISC |
| Zellij | Multiplexer | Strong | Manual + floating panes | Layouts/plugins only | No | No | `zellij` | MIT |
| WezTerm | Emulator+mux | Yes (GUI-bound) | Manual | Lua scripting | No | No | apt repo / flatpak | MIT |
| **claude-squad** | Agent orchestrator | **Strong (worktrees)** | **Yes (instance list)** | Limited (manual hand-off) | **Yes (checkout/pause)** | **Review available** | `claude-squad` | AGPL-3.0 |
| opencode | Agent CLI + TUI | Native multi-session | Sessions-as-agents | No bus | Tracks file changes | Built-in prompts | `opencode-ai` | MIT |
| lazygit | Git TUI | n/a | n/a | n/a | **Strong (+worktrees)** | Human commit gate | `lazygit` | MIT |
| gitui | Git TUI | n/a | n/a | n/a | Yes (fast) | Human commit gate | `gitui` | MIT |
| delta | Diff pager | n/a | n/a | n/a | **Readable diffs** | n/a | `git-delta` | MIT |
| difftastic | Diff (structural) | n/a | n/a | n/a | Structural diffs | n/a | `difftastic` | MIT |
| agent-deck* | Agent orchestrator | Yes* | Yes* | Unknown* | Unknown* | Unknown* | see repo | see repo |
| hcom* | Agent message bus | via agents* | via agents* | **Yes (bus)** * | No* | No* | see repo | see repo |

`*` = **unverified**; confirm against the source before relying on it.

---

## Recommendation

**Primary pick:** **claude-squad** as the orchestration brain, run inside a
**Zellij** (or tmux) session, with **lazygit + delta** for review/staging and
each agent CLI's **native HITL prompt** as the approve/reject gate.

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

This combination offered parallel worktrees, an instance list, configurable launch commands and a separate review step. Check support for the actual host versions and the license for the intended use before adopting it.

**Runner-up:** **opencode's built-in multi-session TUI** if you'd rather not add
an orchestrator — it gives native concurrent sessions, survives disconnects via
its persistent server, and has built-in permission prompts. It's weaker on
requirement (2)/(3) because sessions are independent (no worktree isolation per
task, no cross-session bus), but it's a single MIT-licensed binary and very low
friction.

**Multiplexer under both:** **Zellij** for a fresh local setup (floating panes to
watch several agents; zero config), **tmux** if you're SSH-heavy or want the
mature ecosystem.

### Gaps in the earlier comparison

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Session isolation, messaging and approval controls are separate capabilities. Check for native messaging before adding another tool. Avoid relaying private transcripts between sessions. A second review surface should preserve each agent’s existing permissions and user changes.

Compare the actual diff and project status in the intended worktree before any authorized commit. A new terminal or tab alone does not isolate files.

## Installer approach for agent-harness

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

This is a possible setup sequence for a requested terminal workflow. It does not run automatically.

1. Find existing tools with `command -v` and identify the actual executable before use.
2. For an authorized addition, select one reviewed package compatible with the host. Inspect the changes and preserve previous settings.
3. Offer pager settings or a layout only when requested. Avoid persistent global changes for a temporary review.
4. For requested update checks, specify the scope, schedule and allowed sources. Report findings without installing or switching tools.

## Sources

- claude-squad — <https://github.com/smtg-ai/claude-squad>
- Zellij — <https://github.com/zellij-org/zellij>
- tmux — <https://github.com/tmux/tmux>
- WezTerm — <https://github.com/wezterm/wezterm>
- opencode — <https://github.com/sst/opencode>
- lazygit — <https://github.com/jesseduffield/lazygit>
- gitui — <https://github.com/gitui-org/gitui>
- delta — <https://github.com/dandavison/delta>
- difftastic — <https://github.com/Wilfred/difftastic>
- Claude Code approvals / user input — <https://code.claude.com/docs/en/agent-sdk/user-input>
- awesome-cli-coding-agents — <https://github.com/bradAGI/awesome-cli-coding-agents>
- awesome-agent-orchestrators — <https://github.com/andyrewlee/awesome-agent-orchestrators>
- agent-deck — <https://github.com/asheshgoplani/agent-deck>
- tmux vs Zellij (2026) — <https://dasroot.net/posts/2026/02/terminal-multiplexers-tmux-vs-zellij-comparison/>
- delta + lazygit setup — <https://www.lorenzobettini.it/2025/06/better-diffs-in-lazygit-with-delta/>
