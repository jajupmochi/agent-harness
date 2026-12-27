#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Exercise actual event handlers, Git and the shared Bash review, never the user's worktree.
set -eu
cd "$(dirname "$0")/.."
exec python3 -I hooks/review-gate/scripts/test_codex_turn.py
