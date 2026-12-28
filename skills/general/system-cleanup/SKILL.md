---
name: system-cleanup
description: "Diagnose Linux disk usage and assess cleanup candidates. Destructive cleanup requires authorization."
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# /system-cleanup

Start with a read-only space check on the affected filesystem. If that explains the problem,
report the measured candidates and risks. When totals disagree, check mount boundaries, access
errors, inodes and open deleted files. Never treat a missing mount as an empty volume.
Deletion, migration, administration and disk repair need separate scope and authorization.

## Master TOC

- [When to use](#when-to-use)
- [Step 1 — diagnose where the space went](#step-1--diagnose-where-the-space-went)
- [Step 2 — the usual suspects](#step-2--the-usual-suspects)
- [Step 3 — safe cleanup (no sudo)](#step-3--safe-cleanup-no-sudo)
- [Step 4 — sudo cleanup (hand to the user)](#step-4--sudo-cleanup-hand-to-the-user)
- [Special: VS Code WebStorage bloat (the 31 GB trap)](#special-vs-code-webstorage-bloat-the-31-gb-trap)
- [Special: NTFS data disk won't write / mount](#special-ntfs-data-disk-wont-write--mount)
- [A phased interactive script](#a-phased-interactive-script)
- [Cautions](#cautions)

## When to use

Use for a disk usage or cleanup request. A high percentage alone does not justify deletion. For a disk that will not mount or accept writes, use only the read-only checks in the NTFS section where applicable.

## Step 1 — diagnose where the space went

Choose the smallest relevant checks. Keep permission failures visible and avoid crossing into other mounts. Use local Docker commands only for an in-scope local daemon.

```bash
df -h /                                            # how full is the system disk
du -xh --max-depth=1 ~ | sort -hr | head -20   # biggest things in $HOME
du -xh --max-depth=1 ~/.cache | sort -hr | head # ~/.cache breakdown — uv / huggingface / JetBrains / pip are the usual giants
df -i /                                            # inode exhaustion can block writes
du -xh --max-depth=1 / | sort -hr | head -20   # biggest top-level dirs (/snap /usr /var …)
dpkg-query -W -f='${Installed-Size}\t${Package}\n' | sort -rn | head -20 | awk '{printf "%.0fM\t%s\n",$1/1024,$2}'  # biggest pkgs
du -sh /usr/lib/modules/*/ 2>/dev/null | sort -hr  # kernels (see "old kernels" below)
snap list --all 2>/dev/null                        # snap revisions (disabled = removable)
docker system df 2>/dev/null                        # docker images/containers/volumes/cache
lsblk -f ; df -h                                   # all disks + filesystems (for the data-disk case)
```

## Step 2 — the usual suspects

Historical Ubuntu examples (2026-05). Validate current size, ownership, recovery cost and local changes before adopting any risk label.

| Target | Typical / seen | Risk | Notes |
|---|---|---|---|
| **`~/.cache/uv`** (Python pkg cache) | **58 GB seen** | low | The biggest win on an ML box — torch/CUDA wheels pile up. Check `uv cache dir` before considering `uv cache clean`. Confirm artifacts are recoverable. |
| **`~/.cache/huggingface`** (models/datasets) | **24 GB seen** | low–**med** | Re-downloads, SLOW for big models — **confirm first**. Check local tool support for targeted cache removal, e.g. `huggingface-cli delete-cache`. |
| `~/.cache/JetBrains` (IDE caches/indexes) | ~11 GB seen | low | Check the IDE cache manager and allow for slow re-indexing. |
| **Docker build cache** + dangling images | ~10 GB + ~2 GB seen | low–med | `docker builder prune` and `docker image prune` can remove useful offline artifacts. Check the current daemon and active builds. Never prune named volumes. |
| `~/.config/Code/WebStorage` (VS Code) | **31 GB** (one box) | low | PDF/webview preview cache bloat — see special section. |
| npm cache `~/.npm/_cacache` | ~3–7 GB | low | `npm cache clean --force` |
| pip cache `~/.cache/pip` | ~4 GB | low | `pip cache purge` |
| VS Code `CachedExtensionVSIXs` + `Cache` | ~1.4 GB | low | re-downloaded if needed |
| Trash `~/.local/share/Trash` | varies | low | the user's deleted files — confirm |
| **Old kernels** `/usr/lib/modules` | 28 versions seen! | med (sudo) | keep current + 1; `apt autoremove` |
| `/snap` old revisions | ~40 GB | med (sudo) | `snap list --all`; remove `disabled` revisions |
| `/var/log` journal | ~2.8 GB seen | low (sudo) | `journalctl --vacuum-size=200M` |
| apt archive cache | ~0.5 GB seen | low (sudo) | `apt clean` |

## Step 3 — safe cleanup (no sudo)

Cache deletion may be irreversible. Check the exact path, owner, active use and restore source first. Each example requires specific approval. Stop on command failure and inspect the cause.

```bash
uv cache clean                         # only for the inspected uv cache
pip cache purge                        # check pip cache dir first
npm cache clean --force                # verify npm config get cache
docker builder prune                   # review the impact on local builds
# Inspect VS Code CacheStorage, CachedExtensionVSIXs, Cache and CachedData individually.
# Review chrome-devtools-mcp and thumbnail caches separately.
# Keep model caches, IDE indexes and Trash intact unless specifically approved.
```

Treat `~/.config/Code/User/globalStorage/` and WebStorage as potential user state. Authentication and extension behavior can vary. Verify space with `df` on the same filesystem after each approved change.

## Step 4 — sudo cleanup (hand to the user)

Use an approved interactive administration path only when needed. Never request a password in chat. Review the exact removal plan, journal retention and recovery options. These historical examples are separate choices.

```bash
sudo apt autoremove --purge      # old kernels + orphaned deps (review the list first!)
sudo apt clean                   # apt archive cache
sudo journalctl --vacuum-size=200M
# snap: remove disabled (old) revisions
snap list --all | awk '/disabled/{print $1, $3}' | while read n r; do sudo snap remove "$n" --revision="$r"; done
docker system prune              # dangling images + build cache (interactive)
```

⚠️ `apt autoremove` can also pull packages you want — **always read the to-be-removed list**. Keep at least the running kernel (`uname -r`) and one previous.

## Special: VS Code WebStorage bloat (the 31 GB trap)

In one case `~/.config/Code/WebStorage/<n>/CacheStorage` held more than 3,000 fragments
from a PDF preview in `vscode-resource-cache` (historical VS Code issue #166632).
Check the actual version and profile. Prefer the application's cache controls. Preserve
unrelated state and avoid scheduled deletion.

## Special: NTFS data disk won't write / mount

A write or mount failure is a separate incident. Preserve the device state and inspect
only the relevant volume and available kernel messages. Verify the exact device identity
before interpreting the results.

```bash
lsblk -f
findmnt --mountpoint "$mountpoint" -o SOURCE,FSTYPE,OPTIONS
journalctl -k --no-pager -g 'ntfs|I/O error' -n 20
```

A dirty flag, Windows hibernation or Fast Startup, filesystem damage and device errors
are distinct possibilities. Missing logs are inconclusive. Avoid write tests, forced
mounts and repairs in this workflow. A Windows shutdown, `chkdsk`, `ntfsfix` or changes to
`ntfs-3g` require a separate recovery assessment and authorization. On suspected media
failure, avoid a recursive scan or further stress.

## A phased interactive script

The bundled `cleanup.sh` is for a user-requested interactive review in a terminal. Inspect the script before use. Each destructive choice prompts separately. Verify the result against the original measurements.

1. **Phase 1 (no sudo)** — VS Code WebStorage, `~/.cache`, npm, Trash.
2. **Phase 2 (sudo)** — snap old revisions, old kernels (`apt autoremove`), `apt clean`, journal vacuum.
3. **Phase 3** — Docker dangling images/build cache.

## Cautions

- **Advise first.** Preserve the user’s choice of review or authorized execution. Never expand the target list silently.
- **Never** `rm -rf` a path you haven't `du`/`ls`-inspected this session.
- Don't purge Docker **named** volumes or `~/.config/.../globalStorage` (auth/state).
- `apt autoremove`: read the removal list; protect the running kernel.

## Provenance

Distilled from a real disk-cleanup session on the author's Ubuntu box (system disk 91% → freed ~41 GB: 31 GB VS Code WebStorage + ~9 GB caches, then sudo kernels/snap) plus the fcitx5-migration session's `ibus-libpinyin` / `apt autoremove` cleanup. Generalised for cross-project reuse.

Updated 2026-07-05 from a second box (system disk **100% full → 71%, freed ~79 GB, no sudo needed**): the giants there were `~/.cache/uv` **58 GB** + `~/.cache/huggingface` **24 GB** + Docker **build cache 9.6 GB** (`docker builder prune`, in the docker group) — a different profile from the WebStorage box, which is why the cache table now leads with uv/huggingface. Lesson folded in: **never blanket `rm -rf ~/.cache/*`** — it silently deletes the huggingface model cache (24 GB, slow to re-download) and JetBrains indexes; those two need explicit confirmation.
