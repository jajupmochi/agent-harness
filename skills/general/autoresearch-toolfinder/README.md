# autoresearch-toolfinder
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

An on-demand research skill that recommends the right tool from two curated
**awesome-autoresearch** lists, on demand, **without ever loading the whole catalog into an
agent's context**.

- [alvinreal/awesome-autoresearch](https://github.com/alvinreal/awesome-autoresearch) (CC0)
- [yibie/awesome-autoresearch](https://github.com/yibie/awesome-autoresearch)

## Why / design goals

| Requirement | How it is met |
|---|---|
| Pick the right tool for a research task | `query.py` ranks the catalog by the task's keywords and returns the top few |
| **Save tokens** — never load both full lists | Keep the index on disk. `query.py` returns only matching names, links and descriptions. The entry count varies by revision. |
| **Track upstream updates** | The cache’s `state.json` records upstream revisions when available. `check_updates.py` compares them to GitHub HEAD. Weekly refresh is optional. |
| **Auto-decide when to use it / which tools** | Use a short keyword query only if tool discovery helps. Host selection varies. Prefer known tools when they meet the goal. |

## Layout

```
autoresearch-toolfinder/
├── SKILL.md                      # tiny; the only thing loaded into context on trigger
├── README.md                     # this file
├── scripts/
│   ├── update_index.py           # fetch + parse both repos into the user cache
│   ├── _autoresearch_store.py    # offline cache paths, validation and source declarations
│   ├── query.py                  # search the index, print top-N only
│   └── check_updates.py          # cheap SHA comparison vs upstream HEAD
├── data/
│   ├── index.json                # optional legacy catalog, read-only fallback
│   └── state.json                # historical revision record, insufficient by itself
└── systemd/
    ├── autoresearch-index.service
    └── autoresearch-index.timer  # weekly refresh
```

## Usage

The scripts use the absolute `XDG_CACHE_HOME` or fall back to `~/.cache`. Inside that
directory, `agent-harness/autoresearch-toolfinder/` holds `index.json` and `state.json`.
A valid cached index takes priority over an older installation's `data/index.json`.
The query works without state metadata. It reads the catalog timestamp, reports when
it is unknown or at least 30 days old, and writes nothing. An unavailable index gives
exit status 2. A successful query with no matches gives an empty result. Try a short
technical term or a category before concluding a tool is absent.


```bash
# from the skill directory
python3 scripts/query.py "apple silicon mlx"            # find a Mac/MLX port
python3 scripts/query.py "ai scientist paper" --source alvinreal
python3 scripts/query.py "" --category Finance          # browse a section
python3 scripts/query.py --list-categories              # sections + counts

python3 scripts/check_updates.py                        # is the catalog stale?
python3 scripts/update_index.py                         # refresh it
```

Use Python 3.9 or newer with the standard library. Keep the scripts together.
Both update commands require authorized network access. Revision checks exit 0 when
both upstream revisions match, 1 for a known change, or 2 if either check is incomplete.
The checker validates matching catalog and state generations before making network
requests. The builder pins downloads to the revision when GitHub provides one.
An unavailable revision leaves freshness unknown. A failed source fetch or an empty
source leaves the previous index in place. Replacements are atomic per file.

## Install (user level)

If your host already has a link to this skill, use its resolved source directly.
For an independent Claude installation, review each action separately.

```bash
bash install.sh                           # preview only
bash install.sh --apply                   # copy only
bash install.sh --apply --refresh         # additionally download current catalogs
bash install.sh --apply --enable-timer    # optional recurring network access on Linux
```

The installer uses `CLAUDE_CONFIG_DIR` or `~/.claude`, preserves existing conflicting
files and checks for a matching installation on repeated use. The optional user systemd
timer expects the default Claude directory. Verify user systemd, Python and cache settings
in that environment. A persistent timer can trigger immediately after enablement.
Check `systemctl --user list-timers autoresearch-index.timer`. To stop an installed
schedule after authorization, use `systemctl --user disable --now autoresearch-index.timer`.
For a custom setup, copy the directory manually and review both example units before
linking them. Running `python3 scripts/update_index.py` once does not schedule any task.

## Relationship to the `autoresearch` skill

Where an `autoresearch` workflow is available, the finder can supply candidate frameworks.
Validate the chosen tool and the allowed execution scope before starting any experiment.
No sibling skill, timer or persistent job is required for a local search.
