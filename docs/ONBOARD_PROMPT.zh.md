> **语言：** [English](ONBOARD_PROMPT.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# 只读核查本地安装

在能访问可信本地仓库的会话中粘贴下文。这段提示词只授权预演。后续是否改动，可参考[使用指南](../USAGE.zh.md)。

```text
检查我当前使用的宿主里 agent-harness 的配置。只用已有且可信的本地仓库。若无法识别这份仓库，告诉我缺什么。

不要下载、拉取、更新、安装、删除、创建链接或信任任何组件。不要启动其他模型、读取会话历史或改设置。对外分享的输出不要包含个人路径、提示词和秘密信息。

在仓库根目录只运行当前宿主对应的预演。
Codex          node scripts/install-codex-local.js --links-only --dry-run
Claude Code    node bin/deploy-skills.mjs --agent claude
OpenCode       node bin/deploy-skills.mjs --agent opencode

说明哪些来源已登记、当前宿主实际能找到哪些、哪些还没有证据。指出重名、冲突、覆盖项或缺失的事件登记。只推荐一个下一步并说明如何撤回。报告后停止。
```

[宿主审计](HOST_AUDIT.zh.md)区分技能发现和实际调用。旧会话可能保留先前的指令。
