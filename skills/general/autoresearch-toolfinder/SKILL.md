---
name: autoresearch-toolfinder
description: "Search the local index when choosing a research automation tool or evaluation framework."
version: 1.0.0
license: MIT
tags: [autoresearch, research-agents, tool-discovery, scientific-research, token-efficient]
---

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# autoresearch-toolfinder

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

When an index is available, this recommends tools from two curated **awesome-autoresearch** catalogs WITHOUT
reading the whole list into context. You run a search script and read back only the top matches.

## How to use (token-efficient — follow this; do NOT cat the index)

Use a few technical keywords and query the catalog locally from the skill directory.
Keep the full catalog out of model context. Treat results as unverified leads. Check a
candidate’s capabilities, current maintenance, usage terms and costs before adopting it.
Skip the catalog when the current tools already fit or the user requests a particular one.

```bash
python3 scripts/query.py "<non-sensitive task keywords>"
# options:  --source alvinreal|yibie   --category "<substring>"   --limit 8   --json
python3 scripts/query.py --list-categories      # see sections + counts first
```

Examples:
- Apple-Silicon / MLX port:   `python3 scripts/query.py "apple silicon mlx mac metal"`
- End-to-end AI scientist:    `python3 scripts/query.py "ai scientist paper literature review" --source alvinreal`
- RL post-training loop:      `python3 scripts/query.py "reinforcement learning grpo post-training"`
- Trading strategy search:    `python3 scripts/query.py "trading strategy backtest" --source yibie`
- Browse a whole section:     `python3 scripts/query.py "" --category "Evaluation"`

Compare relevant candidates against the requested output. Check the upstream repository
where needed and permitted. A repository link grants no permission to install or run code.

## When to activate (auto)

Consider this when the user needs help choosing, comparing or setting up an autoresearch or
self-improvement loop; an AI-scientist or research-agent system; a hardware/platform port; a
domain adaptation (bio, materials, finance, vision, RL, kernels, robotics...); or an eval
harness — or asks "what should I use for autonomous research / overnight experiments on X".

This is a catalog. For execution, use the project’s existing tools. Only invoke another workflow when useful and available. If keyword search misses on translated terms, try the technical term or a category. Missing or invalid data is an unknown result. On exit 2, check available project tools or consult the upstream sources directly within scope. A known tool or simple research question needs no catalog.

## Keeping it current (update tracking)

The writable catalog is `$XDG_CACHE_HOME/agent-harness/autoresearch-toolfinder/index.json`
or `~/.cache/agent-harness/autoresearch-toolfinder/index.json` when the environment variable
is missing or relative. If no usable cache exists, queries can read a legacy `data/index.json`.
Queries are offline and use the index timestamp. The bundled historical `data/state.json` alone
cannot establish availability. With network access in scope, check the matching revision metadata
or rebuild the cache. A failed or partial check is unknown.

```bash
python3 scripts/check_updates.py     # one API call/repo, 0 same, 1 changed, 2 unknown
python3 scripts/update_index.py      # fetch both catalogs and refresh the user cache
```

Standalone `bash install.sh` previews only. Use `--apply` for an authorized installation, add `--refresh` for downloads and `--enable-timer` for authorized recurrence. An optional weekly user systemd timer (`systemd/autoresearch-index.timer`) refreshes only if separately installed and enabled. Before relying on a timer, verify its state. No timer or download is required for a local query.
`query.py` also prints a hint when the local index is older than 30 days.

## Sources
- [alvinreal/awesome-autoresearch](https://github.com/alvinreal/awesome-autoresearch) (CC0)
- [yibie/awesome-autoresearch](https://github.com/yibie/awesome-autoresearch)
