<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Host audit for 0.2.1

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
[Guidance and calibration](CAPABILITY_GUIDE.md) explains when to rely on native execution, a single tool cue or a worked check. Preserve user preferences and required review. Escalate help on measured gaps and diagnose infrastructure failures separately.

[中文](HOST_AUDIT.zh.md) · [Setup and recovery](../USAGE.md) · [Earlier experiments](ADAPTIVE_RELEASE.md)

The 2026-12-28 check covers the package and Claude Code plugin at `0.2.1` and the Codex adapter at `0.2.1+codex.20261228`. The shared profile still selects ten snippets. Existing local preferences and host-selected models take priority within their scope. Provisioning a skill, discovering it, invoking it and obtaining a useful result need separate evidence.

## Inspect a local installation

```sh
npm run --silent audit:local
npm run check:docs
npm run check:manifests
```

The offline audit requires Python 3.11 or later and PyYAML. It counts personal skill entries, including visible subdirectories and skill links, and declared Codex and Claude plugin states. It respects the user profile roots in [USAGE](../USAGE.md). It skips private synced areas, hidden stores and built-in skill directories. A missing root, scan limit or read error affects coverage. The output omits file contents, names, paths and configuration values. It neither invokes plugins nor downloads updates.

Check `summary` before drawing conclusions. Two entries may share a physical file, contain identical bytes or resolve to different host wrappers. Inspect the active host and compare the relative path, source, intended scope and content before removing a link. An enabled plugin may supply commands or hooks without skills. Cached copies and account-specific capabilities can differ from a new CLI process. The document check covers published Markdown links and headings, paired entry guides and release versions. It excludes private state and historical task records. External pages and links inside code samples need separate checks.

## Observations and changes

| Surface | Result and practical consequence |
|---|---|
| Codex CLI 0.180.0 | In isolated homes the link channel exposed 24 names, the plugin exposed 25 and both together exposed 49 entries with 23 repeated names. Use one channel. [Hook trust](https://developers.openai.com/codex/hooks/) stays separate. The installer quotes nontrivial paths, preserves ordinary files and skips unknown hook commands even with force. Check diagnostics. |
| Claude Code 2.1.358 | Validation found the marketplace and plugin. A root project instruction file is ignored for consumers. Use [skills](https://code.claude.com/docs/en/skills) or a reviewed project instruction. The bootstrapper checks the existing checkout and setup target. Native linking checks destination conflicts before writing. Hook installation preserves custom scripts and requires a specific selection before adding a registration. |
| OpenCode 2.0.32 | In a disposable fixture, wait for a positive control before interpreting an empty discovery response. A native entry won over shared sources with the same name. Nested entries were also discoverable beneath a parent skill. Recheck [discovery](https://opencode.ai/docs/skills/) after host upgrades. This observation does not cover newer releases. |
| Recurring work | [Autopilot](../skills/general/autopilot/SKILL.md) separates a one-time instruction from scheduling. No minimum runtime, hidden retries, permission bypass or automatic resurrection. A local monitor and a single approved Claude run have separate flags. Existing external timers require their own review. |
| Templates and recommendations | Project starters preserve existing files, use local instructions, limit preview exposure and avoid fixed iteration counts. Review the [permission examples](../tooling/permissions-allowlist/README.md) and [tool catalog](../recommendations/README.md) before adopting anything. |

## Verification and limits

A focused [Claude Code review](https://code.claude.com/docs/en/model-config) used [Fable 5.2](https://platform.claude.com/docs/en/models/fable-5-2/overview) at requested effort `max` on four public 0.2.0 files. It identified a working-directory-dependent path check that could redirect a user's link. The final model event reported success before the CLI exited with status 143. A broader attempt had timed out. We reproduced the issue locally and added [regression coverage](../scripts/test_native_install.py) for a valid relative link and a sibling checkout with a matching path prefix. A location inside the repository also cannot prove link ownership. The installer now preserves every different destination, including stale links. This review did not assess the entire codebase.

The native probes use temporary homes, synthetic inputs and local responses. They cover instruction precedence, skill discovery, edit events, permission inheritance and session resumption. A reviewer role alone does not remove write access. A successful handshake tests tool discovery. It does not exercise a real signed-in browser. [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) documents separate usage and field-data controls. [Playwright MCP](https://github.com/microsoft/playwright-mcp) distinguishes a persistent profile from an isolated session.

Review third-party memory, automatic continuation, speech and startup instructions separately. Inspect the effective event, data destination, authorization and exit condition. Keep changes scoped and reversible. An upstream update can replace modified cache files. Prefer supported controls and reviewed versions. No per-machine choices, user transcripts or account settings are distributed here.

The [academic editing guide](../skills/doc-writing/references/academic-editing.md) retains both attributed writing influences. The [evaluation guide](SEMANTIC_EVAL.md) explains eleven synthetic cases and the limits of reviewer judgments. Installation and regression checks alone cannot establish a gain in writing quality, token savings or model reasoning. Use matched runs for those claims.
