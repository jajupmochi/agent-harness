> **语言：** [English](cc-marketplaces-and-skill-bundles.md) | 中文

# Claude Code 市场与技能包
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

用 `claude plugin marketplace list` 查看已配置的目录。把名称和来源与[已安装插件](cc-plugins.zh.md)对照。含有技能的仓库未必提供市场，选择安装方式前先检查清单。

## 可供查找的历史来源

| 需求 | 早期目录中的仓库名 |
|---|---|
| 开发流程或通用技能 | `obra/superpowers-marketplace`、`MiniMax-AI/skills`、`ConardLi/garden-skills` |
| 界面设计 | `nextlevelbuilder/ui-ux-pro-max-skill`、`shadcn/ui`、`pbakaus/impeccable`、`alchaincyf/huashu-design`、`Leonxlnx/taste-skill`、`ibelick/ui-skills` |
| 动效与视频 | `greensock/gsap-skills`、`remotion-dev/skills` |
| 插图与发布 | `jimliu/baoyu-skills`、`plurigrid/asi` |

这些名称仅供检索。维护者、打包方式和分发方式都可能变化。核实仓库所有者和具体版本，阅读目标技能及它调用的脚本，检查计划创建的链接和目标位置。此次任务未授权发布或联网时，不要开启相应功能。

## 变更范围

[Claude Code 安装指南](https://code.claude.com/docs/en/plugins/install)说明，即使选择项目级安装，新增市场也可能改变用户设置。先确认是否应让团队继承变更。第三方安装器可能下载代码并修改多个宿主。核对确切版本，只选所需组件。避免整份替换配置、批量创建符号链接或重复安装已有技能。
