#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
# system-cleanup — interactive, phased disk cleanup for Ubuntu/Debian.
# Run in YOUR OWN terminal (NOT inside Claude Code), so sudo can prompt:
#     bash cleanup.sh
# Review each target before agreeing. Empty input declines the action.
set -uo pipefail

ask() {
  local answer=""
  read -r -p "  approve $1? [y/N] " answer && [[ "$answer" =~ ^[Yy]$ ]]
}
if [[ ! -t 0 || ! -t 1 || -z "${HOME:-}" || "$HOME" != /* || "$HOME" == / ]]; then
  echo "Requires an interactive terminal and a valid home directory." >&2
  exit 2
fi
sz()  { du -sh "$@" 2>/dev/null | awk '{s=$1} END{print s?s:"unknown"}'; }

echo "=== disk before ==="; df -h / | awk 'NR==1||/\/$/'

echo; echo "### Phase 1 — user-level caches (no sudo) ###"
# Ask PER cache — never blanket-delete ~/.cache (that silently nukes the huggingface model cache).
[ -d ~/.cache/uv ] && [[ "$(uv cache dir 2>/dev/null)" == "$HOME/.cache/uv" ]]          && { echo "uv Python pkg cache ($(sz ~/.cache/uv)) — the usual biggest";     ask "$(sz ~/.cache/uv)"          && uv cache clean && echo "  cleared"; }
[ -d ~/.cache/pip ] && [[ "$(pip cache dir 2>/dev/null)" == "$HOME/.cache/pip" ]]         && { echo "pip cache ($(sz ~/.cache/pip))";                                  ask "$(sz ~/.cache/pip)"         && pip cache purge && echo "  cleared"; }
command -v npm >/dev/null && [[ "$(npm config get cache 2>/dev/null)" == "$HOME/.npm" ]] && { echo "npm cache ($HOME/.npm)";                                                       ask "npm cache"                  && npm cache clean --force && echo "  cleared"; }
[ -d ~/.cache/JetBrains ]   && { echo "JetBrains IDE cache/indexes ($(sz ~/.cache/JetBrains)) — will re-index"; ask "$(sz ~/.cache/JetBrains)" && rm -rf ~/.cache/JetBrains && echo "  cleared"; }
[ -d ~/.cache/huggingface ] && { echo "HuggingFace models/datasets ($(sz ~/.cache/huggingface)) — big models RE-DOWNLOAD SLOWLY"; ask "$(sz ~/.cache/huggingface)" && rm -rf ~/.cache/huggingface && echo "  cleared"; }
WS=~/.config/Code/WebStorage
[ -d "$WS" ]               && { echo "VS Code WebStorage ($(sz "$WS"))";                                 ask "$(sz "$WS")"                && rm -rf "$WS"/*/CacheStorage && echo "  cleared"; }
[ -d ~/.config/Code/CachedExtensionVSIXs ] && { echo "VS Code ext VSIX + Cache";                         ask "VS Code caches"             && rm -rf ~/.config/Code/CachedExtensionVSIXs ~/.config/Code/Cache ~/.config/Code/CachedData && echo "  cleared"; }
[ -d ~/.local/share/Trash ] && { echo "Trash ($(sz ~/.local/share/Trash))";                             ask "$(sz ~/.local/share/Trash)" && rm -rf ~/.local/share/Trash/* && echo "  emptied"; }

echo; echo "### Phase 2 — system (sudo) ###"
if command -v sudo >/dev/null && ask "review privileged cleanup options" && sudo -v; then
  echo "old kernels + orphaned deps (review the list!)"; ask "apt autoremove" && sudo apt-get autoremove --purge
  echo "apt archive cache";                              ask "apt clean"      && sudo apt-get clean
  echo "journal logs > 200M";                            ask "journal vacuum" && sudo journalctl --vacuum-size=200M
  echo "disabled snap revisions:"; snap list --all 2>/dev/null | awk '/disabled/{print "   "$1" r"$3}'
  ask "remove disabled snap revisions" && snap list --all 2>/dev/null | awk '/disabled/{print $1, $3}' | while read -r n r; do sudo snap remove "$n" --revision="$r"; done
else
  echo "  (skipping privileged cleanup)"
fi

echo; echo "### Phase 3 — Docker (if installed) ###"
if command -v docker >/dev/null; then
  docker system df 2>/dev/null   # usually works with no sudo if you are in the docker group
  ask "docker builder prune (build cache only, rebuilding may need unavailable or expensive inputs)" && docker builder prune -f
  ask "docker system prune (also removes dangling images + stopped containers; keeps named volumes)" && docker system prune -f
fi

echo; echo "=== disk after ==="; df -h / | awk '/\/$/'
