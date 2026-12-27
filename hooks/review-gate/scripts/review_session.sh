#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
# Shared Claude event parsing. Never use a session ID as a filename.
umask 077
command -v jq >/dev/null 2>&1 || exit 0
input="$(cat)" || exit 0
session="$(jq -er '.session_id | select(type=="string" and length>0) | @base64' <<<"$input" 2>/dev/null)" || exit 0
if command -v sha256sum >/dev/null; then
  key="$(printf '%s' "$session" | sha256sum)"
elif command -v shasum >/dev/null; then
  key="$(printf '%s' "$session" | shasum -a 256)"
else
  printf '%s\n' '{"systemMessage":"Review state unavailable. Review code changes manually."}'
  exit 0
fi
key="${key%% *}"
[[ "$key" =~ ^[a-f0-9]{64}$ ]] || exit 0
profile="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
dir="$profile/harness-review-v2"
pending="$dir/$key.changed"
[[ "$profile" = /* && ! -L "$profile" && ! -L "$dir" && ! -L "$pending" ]] || exit 0
if [ -d "$dir" ] && [ -z "$(find "$dir" -prune -user "$(id -u)" -perm 0700 -print 2>/dev/null)" ]; then
  printf '%s\n' '{"systemMessage":"Private review state unavailable. Review code changes manually."}'
  exit 0
fi
if [ -e "$pending" ] && { [ ! -f "$pending" ] || [ -n "$(find "$pending" -links +1 -print 2>/dev/null)" ]; }; then
  exit 0
fi
