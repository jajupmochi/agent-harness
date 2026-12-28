# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"""Shared cache and validation for the three standalone catalog commands."""
import json
import os
from pathlib import Path

SOURCES = (
    {"key": "alvinreal", "owner": "alvinreal", "repo": "awesome-autoresearch",
     "branch": "main", "mode": "readme"},
    {"key": "yibie", "owner": "yibie", "repo": "awesome-autoresearch",
     "branch": "main", "mode": "categories"},
)
UA = {"User-Agent": "autoresearch-toolfinder/1.0 (+jajupmochi/agent-harness)"}


def cache_dir() -> Path:
    requested = Path(os.environ.get("XDG_CACHE_HOME", ""))
    root = requested if requested.is_absolute() else Path.home() / ".cache"
    return root / "agent-harness" / "autoresearch-toolfinder"


def load_index(legacy: Path):
    """Read a usable catalog. Never infer availability from a bundled state file."""
    for folder in (cache_dir(), legacy):
        try:
            index = json.loads((folder / "index.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        rows = index.get("entries") if isinstance(index, dict) else None
        keys = ("name", "url", "category", "source", "desc")
        if (isinstance(rows, list) and rows and all(
                isinstance(row, dict) and all(isinstance(row.get(key), str) for key in keys)
                and row["name"].strip() and row["url"].startswith(("https://", "http://"))
                for row in rows)):
            return folder, index
    raise ValueError("Research index unavailable. Use project tools or primary catalogs. "
                     "Rebuild only within scope via scripts/update_index.py.")
