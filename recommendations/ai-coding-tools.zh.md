> **语言：** [English](ai-coding-tools.md) | 中文

# 规划与审查工具
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

## 明确变更

多位协作者需要统一验收标准时，写一个预期行为示例，并设计一项能在当前版本复现问题的测试。沿用仓库已有的规格格式。已使用 [OpenSpec](https://github.com/Fission-AI/OpenSpec) 的团队可以继续使用。初始化项目或全局安装前，先核对会改写哪些内容及授权范围。小修复可能只需补一个回归测试。

## 审查稿件

先在本地把每个结论对应到证据，并找出可能的其他解释。可用 [research-critic](../skills/general/research-critic/SKILL.md) 检查论证，用 [code-verifier](../skills/general/code-verifier/SKILL.md) 核实报告的结果是否来自相应运行。

使用外部审稿服务涉及单独的信息披露决定。发送任何内容前，核实稿件的分享限制、接收方、保留政策和获准发送的片段。保密稿件应留在本地，按项目批准的流程请人审查。参见[科研技能示例](orchestra-ml-skills.md)。
