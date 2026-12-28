# Reference: apt Packages

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

> This historical list gives examples for systems using `apt`. Check the target distribution and available versions. Listing a package here grants no authority to install it.

## Master TOC

- [Agent rule](#agent-rule)
- [Multimedia / graphics](#multimedia--graphics)
- [PDF / TeX](#pdf--tex)
- [Build / compile](#build--compile)
- [GPU / system](#gpu--system)
- [Filesystem / network](#filesystem--network)
- [Python infrastructure](#python-infrastructure)
- [Misc](#misc)

## Agent rule

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Check for a suitable installed tool first. A system package can change shared dependencies. Confirm the target machine, package and scope are covered by explicit authorization. Request only missing permission. Review the proposed transaction before making changes.

## Multimedia / graphics

| Package | Purpose |
|---|---|
| `ffmpeg` | Video → gif, audio/video conversion, streams |
| `inkscape`, `inkscape-textext` | Vector graphics editor |
| `krita` | Raster painting / digital art |
| `pinta` | Lightweight image editor |
| `gpick` | Color picker |
| `graphviz` + `graphviz-dev` | Render graphs from the DOT description language |
| `font-manager` | Font management GUI |
| `gnome-sound-recorder`, `gnome-media` | GNOME multimedia utilities |

## PDF / TeX

| Package | Purpose |
|---|---|
| `pdfarranger` | Rearrange / merge / split PDFs (GUI) |
| `pdfjam` | Merge PDFs, extract pages (CLI) |
| `pdftk-java` | Encrypt / decrypt / rotate / split PDFs |
| `qphotorec` | Recover deleted files |
| `img2pdf` | Convert images → PDF |
| `latexmk` | LaTeX build orchestration |
| `texlive` | Full TeX distribution |
| `pstoedit` | PostScript → other formats |

## Build / compile

| Package | Purpose |
|---|---|
| `gcc`, `g++` | GNU C/C++ compilers |
| `clang` | LLVM-based C/C++ compiler |
| `make`, `cmake` | Build automation |
| `binutils` | Binary utilities (ld, ar, etc.) |
| `bison`, `flex` | Parser generators |
| `pkg-config` | Lib config helper |

## GPU / system

| Package | Purpose |
|---|---|
| `nvidia-driver-<ver>` | GPU driver for compatible NVIDIA hardware. Verify the supported version and system policy. |
| `nvidia-utils-<ver>` | NVIDIA utilities |
| `nvtop` | Terminal GPU monitor |
| `intel-gpu-tools` | Intel GPU monitoring |

## Filesystem / network

| Package | Purpose |
|---|---|
| `ntfs-3g` | Read and write the Windows New Technology File System (NTFS) |
| `exfat-fuse`, `exfat-utils` | exFAT support |
| `openssh-server` | SSH server |
| `net-tools` | Classic network utilities (ifconfig, route, etc.) |

## Python infrastructure

| Package | Purpose |
|---|---|
| `python3.12`, `python3.12-venv` | Python 3.12 + venv |
| `python3.11-venv`, `python3.8-tk` | Other Python versions |
| `python3-tk`, `python3-matplotlib-tk` | Tkinter for matplotlib |
| `pyqt6`, `pyqt6-dev`, `pyqt6-dev-tools` | Qt6 Python bindings |

## Misc

| Package | Purpose |
|---|---|
| `flatpak` | Universal package manager |
| `mpich`, `mpich-devel` | Distributed computing with the Message Passing Interface (MPI) |
| `gnome-tweaks`, `gnome-shell-extension-desktop-icons-ng` | GNOME desktop customization |

## Skipped (privacy / environment-specific)

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Network access, remote control, input methods and desktop environments depend on the individual machine. Keep private inventories out of shared recommendations. Use the system owner’s approved process for any requested change.
