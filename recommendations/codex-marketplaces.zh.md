> **语言：** [English](codex-marketplaces.md) | 中文

# 如何找到 Codex 技能
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

市场列出可选的软件包。已安装的插件可能包含技能、钩子或外部连接。能用哪些功能取决于当前会话。可先查阅 [Codex 插件指南](https://learn.chatgpt.com/docs/plugins)，再核对当前版本支持的命令。

## 变更前先定位问题

1. 查看 `codex --version` 和 `codex plugin list --help`。CLI 0.180.0 支持用 `codex plugin marketplace list` 查看来源。对照 `codex plugin list --json` 和 `codex plugin list --available --json`，区分已安装插件和其他候选项。输出只在本地查看。查询目录可能联系已配置的来源。
2. 在目标项目的新任务里查看 `/skills` 和 `/hooks`，比较来源、插件标识、版本和启用状态。显示名相似可能是不同技能。缓存目录存在也未必表示已启用。
3. 名称重复时，先用来源或路径确定实际选择的实现。保留用户已有链接。只有清楚登记项的归属、影响和恢复方法，并且已获授权，才清理重复登记。

## 预览本仓库的接入方式

在仓库根目录按需求**选一条**预览。[本地安装器](../scripts/install-codex-local.js)会列出预计变更，不会写入文件。

| 目标 | 预览命令 |
|---|---|
| 按单个技能接入，含初始化技能 | `node scripts/install-codex-local.js --links-only --dry-run` |
| 登记本地插件来源 | `node scripts/install-codex-local.js --plugin-only --dry-run` |

两种方式提供的组件范围不同。完整安装可能同时登记两个入口并变更用户钩子。仅凭登记结果无法判断新任务将使用哪个插件。授予信任前先做[插件检查](codex-plugins.zh.md)。
