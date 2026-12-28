# ML Research / Data Tools
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

> Package names are candidates for an approved environment. Confirm the dataset license, account, storage destination and cost before any download, login, cloud run or upload.

> Python tools for ML research, HF Hub workflows, GPU monitoring, data acquisition. **Context:** `ml-research`.

## Master TOC

- [HuggingFace ecosystem](#huggingface-ecosystem)
- [Experiment tracking platforms](#experiment-tracking-platforms)
- [GPU / system monitoring](#gpu--system-monitoring)
- [Visualization](#visualization)
- [Web scraping / browser automation](#web-scraping--browser-automation)
- [Niche / domain-specific](#niche--domain-specific)
- [Companion](#companion)

## HuggingFace ecosystem

| Tool | Purpose | Install |
|---|---|---|
| `huggingface_hub` | Model and dataset transfers | Check for the project’s installed `hf` executable. |
| `datasets` | HF datasets library | `uv pip install datasets` (project-local) |
| `transformers` | HF Transformers (model classes) | `uv pip install transformers` (project-local) |
| `accelerate` | HF Accelerate (distributed training) | `uv pip install accelerate` (see [research skill examples](orchestra-ml-skills.md)) |

For additional guidance, check the active host for a relevant [plugin](cc-plugins.md).

## Experiment tracking platforms

For tracking runs, hyperparameter searches, model artifacts, and data versions. Pick one (they overlap heavily):

| Platform | When to choose | Install |
|---|---|---|
| **MLflow** | Open-source, self-hostable, broad coverage (tracking, models, projects, model registry). Pip-installable, works locally without an account | `uv pip install mlflow` (see [mlflow.org/docs](https://mlflow.org/docs/latest/ml/)) |
| **Weights & Biases** (`wandb`) | Experiment dashboards | Check the project version and configured destination. Confirm the current plan before connecting. |
| **ClearML** | Open-source + hosted; supports hyperparameter optimization, model registry, data versioning; pip-installable | `uv pip install clearml` (see [clear.ml/docs](https://clear.ml/docs/latest/docs/)) |

Use the project’s local logging when it meets the need. Before a remote run, inspect which metrics, code, artifacts and environment values would be recorded. Test with synthetic data and confirm access controls and retention. See [research skill examples](orchestra-ml-skills.md).

## GPU / system monitoring

| Tool | Purpose | Install |
|---|---|---|
| `gpustat` | Compact `nvidia-smi` alternative | `uv tool install gpustat` |
| `nvtop` | Terminal GPU monitor | Check for the approved distribution package `nvtop`. |
| `intel-gpu-tools` | Intel GPU monitoring | Check for the approved distribution package `intel-gpu-tools`. |

Driver changes affect the entire host. Follow the system owner’s approved process. See the [historical package list](reference/apt-packages.md).

## Visualization

| Tool | Purpose | Install |
|---|---|---|
| `matplotlib` | Standard plotting | `uv pip install matplotlib` |
| `plotly` | Interactive charts | `uv pip install plotly` |
| `kaleido` | Plotly static image export (figure generation for papers) | `uv pip install kaleido` |
| `seaborn` | Statistical visualization | `uv pip install seaborn` |

**Pair with**: `academic-plotting` skill under `recommendations/orchestra-ml-skills.md` for publication-quality figure templates.

## Web scraping / browser automation

For data collection workflows:

| Tool | Purpose | Install |
|---|---|---|
| `selenium` | Cross-browser automation (Python) | `uv pip install selenium` |
| `webdriver-manager` | Auto-manage browser drivers | `uv pip install webdriver-manager` |
| `pyppeteer` | Python port of Puppeteer (headless Chrome) | `uv pip install pyppeteer` |
| `playwright` | Browser automation | Check for compatible installed browsers before downloading additional binaries. |

Use an authorized data source and follow the [browser access guidelines](opencode-browsers.md).

## Niche / domain-specific

| Tool | Purpose | Context |
|---|---|---|
| `pyega3` | EGA (European Genome-Phenome Archive) client | `optional` (genomics) |
| `keyring` | Cross-platform credential storage | `optional` |

## Companion

- [Research skill examples](orchestra-ml-skills.md) for experiment planning, evaluation and tracking.
- [docs-tools.md](docs-tools.md) — MkDocs for research docs; LaTeX for papers
- [Claude Code plugin checks](cc-plugins.md) for host and account scope.
