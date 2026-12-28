> **语言：** [English](cli-tools.md) | 中文

# 命令行工具
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

先检查项目环境。在 Bash 等终端中，`command -v rg` 可以显示终端如何解析该命令。把 `rg` 换成下表的程序名即可。能找到路径未必代表程序可信或版本兼容。运行前检查来源和项目锁文件。

| 任务 | 候选命令 | 何时跳过 |
|---|---|---|
| 搜索或查看数据 | `rg`、`jq`、`fd` 或 `fdfind`、`bat`、`fzf` | 编辑器或现有终端工具已能回答问题。 |
| 审查改动 | `git`、`delta`、`lazygit`、`shellcheck` | Git 自带的差异查看或项目已有检查足够。 |
| Python 开发 | `uv`、`ruff`、`mypy`、`pre-commit` | 项目已有其他环境和检查方案。安装钩子会改变当前工作副本。 |
| 科研和文档 | `hf`、`gpustat`、`mkdocs` | 任务用不到相应服务、显卡或文档生成器。 |
| 远程或高成本操作 | `gh`、`http`、`act`、`hyperfine` | 查看本地信息即可。网络请求、工作流容器和重复执行命令都可能产生额外影响。 |

只在已获授权的范围内增加依赖。选用与项目兼容的版本和审查过的安装方式。缺少命令本身并不授权安装系统软件、下载软件包、登录账号或修改终端启动文件。参见[软件包参考清单](reference/apt-packages.md)。
