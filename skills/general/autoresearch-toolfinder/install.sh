#!/usr/bin/env bash
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
# Standalone Claude installation. Existing host links need no second installation.
set -euo pipefail
umask 077

usage() {
    echo "Usage: bash install.sh [--apply] [--refresh] [--enable-timer]"
    echo "Preview by default. --apply copies only. --refresh downloads the catalog."
    echo "--enable-timer registers recurring network access in user systemd."
}

apply=false
refresh=false
timer=false
for arg in "$@"; do
    case "$arg" in
        --apply) apply=true ;;
        --refresh) refresh=true ;;
        --enable-timer) timer=true ;;
        -h|--help) usage; exit 0 ;;
        *) usage >&2; exit 2 ;;
    esac
done

src="$(cd "$(dirname "$0")" && pwd -P)"
claude="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
dest="$claude/skills/autoresearch-toolfinder"
unit="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
[[ "$claude" == /* && "$unit" == /* ]] || { echo "Expected absolute config directories" >&2; exit 2; }
echo "Claude skill: $dest"
echo "Refresh now: $refresh. Enable weekly timer: $timer."
if ! $apply; then
    echo "Preview only. Use --apply for authorized changes."
    exit 0
fi
command -v python3 >/dev/null || { echo "Python 3 is required." >&2; exit 1; }
if $timer; then
    [[ "$claude" == "$HOME/.claude" ]] || {
        echo "The example timer assumes the default Claude directory. Use a reviewed custom unit." >&2
        exit 1
    }
    command -v systemctl >/dev/null || { echo "User systemd is required for the timer." >&2; exit 1; }
    for file in autoresearch-index.service autoresearch-index.timer; do
        if [[ -L "$unit/$file" || -e "$unit/$file" ]] && ! [[ "$unit/$file" -ef "$src/systemd/$file" ]]; then
            if [[ -L "$unit/$file" || ! -f "$unit/$file" ]] || ! cmp -s "$src/systemd/$file" "$unit/$file"; then
                echo "Existing systemd unit differs. Preserved." >&2
                exit 1
            fi
        fi
    done
fi

# Accept an existing matching installation without replacing any user file or link.
if [[ -L "$dest" || -e "$dest" ]]; then
    for file in SKILL.md README.md scripts/{_autoresearch_store,query,update_index,check_updates}.py \
                systemd/autoresearch-index.{service,timer}; do
        if [[ ! -f "$dest/$file" ]] || ! cmp -s "$src/$file" "$dest/$file"; then
            echo "Existing skill differs or is incomplete. Preserved." >&2
            exit 1
        fi
    done
    echo "Matching installation already present."
else
    mkdir -p "$claude/skills"
    mkdir "$dest"
    mkdir "$dest/scripts"
    cp "$src"/scripts/{_autoresearch_store,query,update_index,check_updates}.py "$dest/scripts/"
    cp -R "$src/systemd" "$src/SKILL.md" "$src/README.md" "$dest/"
fi

if $refresh; then
    python3 -IB "$dest/scripts/update_index.py"
fi
if $timer; then
    mkdir -p "$unit"
    for file in autoresearch-index.service autoresearch-index.timer; do
        if [[ ! -e "$unit/$file" ]]; then
            (set -C; cat "$src/systemd/$file" > "$unit/$file")
        fi
    done
    systemctl --user daemon-reload
    systemctl --user enable --now autoresearch-index.timer
    systemctl --user is-enabled autoresearch-index.timer
    systemctl --user is-active autoresearch-index.timer
fi
