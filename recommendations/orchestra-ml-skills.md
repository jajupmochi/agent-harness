# Orchestra ML Skills

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

This historical catalog groups examples by research task. Names can differ from current package names. Check the intended host’s skill list before use.

## Planning experiments

The earlier `0-autoresearch-skill` description used the name `autoresearch`. It separated short experiment iterations from a review of evidence and research direction. Reuse this idea when it suits the question. Specify the hypothesis, evaluation method, stopping conditions and budget first. A request for a plan leaves scheduled runs, cluster jobs and external services outside scope.

## Research categories

| # | Category | Notable skills |
|---|---|---|
| 01 | model-architecture | `nanogpt`, `mamba`, `rwkv`, `litgpt` |
| 02 | tokenization | `sentencepiece`, `huggingface-tokenizers` |
| 03 | fine-tuning | `axolotl`, `llama-factory`, `trl-fine-tuning`, `peft`, `unsloth`, `simpo` |
| 04 | mechanistic-interpretability | `transformer-lens`, `nnsight`, `pyvene`, `saelens` |
| 05 | data-processing | `nemo-curator`, `ray-data` |
| 06 | post-training | `grpo-rl-training`, `openrlhf`, `slime`, `miles`, `verl`, `torchforge` |
| 07 | safety-alignment | `constitutional-ai`, `llamaguard`, `prompt-guard`, `nemo-guardrails` |
| 08 | distributed-training | `accelerate`, `deepspeed`, `megatron-core`, `pytorch-fsdp2`, `pytorch-lightning`, `ray-train`, `torchtitan` |
| 09 | infrastructure | `modal`, `lambda-labs`, `skypilot` |
| 10 | optimization | `awq`, `bitsandbytes`, `flash-attention`, `gguf`, `gptq`, `hqq`, `knowledge-distillation`, `model-pruning`, `speculative-decoding` |
| 11 | evaluation | `bigcode-evaluation-harness`, `lm-evaluation-harness`, `nemo-evaluator` |
| 12 | inference-serving | `llama-cpp`, `sglang`, `tensorrt-llm`, `vllm` |
| 13 | mlops | `mlflow`, `swanlab`, `tensorboard`, `weights-and-biases` |
| 14 | agents | `autogpt`, `crewai`, `dspy`, `langchain`, `langsmith`, `a-evolve` |
| 15 | rag | `chroma`, `faiss`, `pinecone`, `qdrant`, `llamaindex`, `sentence-transformers` |
| 16 | prompt-engineering | `guidance`, `instructor`, `outlines` |
| 17 | observability | `phoenix`, `langsmith` |
| 18 | multimodal | `audiocraft`, `blip-2`, `clip`, `llava`, `segment-anything`, `stable-diffusion`, `whisper` |
| 19 | emerging-techniques | `long-context`, `moe-training` |
| 20 | ml-paper-writing | `academic-plotting`, `ml-paper-writing`, `presenting-conference-talks`, `systems-paper-writing` |
| 21 | research-ideation | `brainstorming-research-ideas`, `creative-thinking-for-news` |

## Check a skill before use
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Inspect one skill’s source, license, required tools and scripts. Check where it would write and what data it could send. Prefer an existing reviewed copy. If a new component is authorized, limit installation to that component and confirm how the target host discovers it. A repository folder name alone cannot establish a slash command or automatic routing.

## Companion

- [ml-research.md](ml-research.md) — Python tools (uv-installed CLIs and libs)
- [Claude Code plugin checks](cc-plugins.md) for discovery and permissions.
