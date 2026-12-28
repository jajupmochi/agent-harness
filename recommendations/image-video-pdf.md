# Image + Video + PDF Processing
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

> Use a working copy and distinct output names. Keep originals intact. Confirm the scope before installing packages, downloading a browser or accessing private assets.

> Tools for image / video / PDF / SVG processing. **Context:** `image-or-video-work`.

## Master TOC

- [Image processing](#image-processing)
- [SVG optimization](#svg-optimization)
- [Video processing](#video-processing)
- [PDF tools](#pdf-tools)
- [Headless screenshots](#headless-screenshots)

## Image processing

| Tool | When to use | Install |
|---|---|---|
| `sharp` | Resize or convert images in Node | Project dependency `sharp` |
| `imagemin` | Use a project’s existing image optimization plugins | Project dependency `imagemin-cli` |

## SVG optimization

| Tool | When to use | Install |
|---|---|---|
| `svgo` | Simplify SVG paths and metadata | Check the existing project version and write to a new file. |

## Video processing

Use an existing `ffmpeg` executable for these examples. The `-n` flag prevents overwriting an existing output.

**Common workflows**:

```bash
# Video → GIF (with palette for quality)
ffmpeg -n -i demo.mp4 -vf "fps=10,scale=800:-1:flags=lanczos,palettegen" palette.png
ffmpeg -n -i demo.mp4 -i palette.png -filter_complex "fps=10,scale=800:-1:flags=lanczos[x];[x][1:v]paletteuse" demo.gif

# Trim
ffmpeg -n -i input.mp4 -ss 00:00:10 -to 00:00:30 -c copy clip.mp4

# Compress
ffmpeg -n -i input.mp4 -vcodec libx264 -crf 28 output.mp4
```

## PDF tools

Examples from the package archive (see [reference/apt-packages.md](reference/apt-packages.md)):

| Tool | Purpose |
|---|---|
| `pdfarranger` | GUI: rearrange / merge / split PDF pages |
| `pdfjam` | CLI: merge PDFs, extract pages |
| `pdftk-java` | Manipulate PDFs (encrypt, decrypt, rotate, split) |
| `img2pdf` | Convert images → PDF |
| `qphotorec` | Recover deleted files (incl. PDFs) |

For programmatic PDF generation (Python), use:

- `reportlab` — PDF generation in Python
- `pypdf` (formerly PyPDF2) — read / write / merge

```bash
uv pip install reportlab pypdf   # project-local
```

## Headless screenshots

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use an existing Puppeteer or Playwright test setup with an isolated profile for fixtures. For an authorized page that requires a login, see [browser selection and privacy](opencode-browsers.md).

## Companion

- [reference/apt-packages.md](reference/apt-packages.md) — historical examples of packages including ffmpeg, inkscape, krita, etc. Never auto-install.
