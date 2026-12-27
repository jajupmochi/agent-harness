> **语言：** [English](PLUGIN_INSTALL.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# 在 Claude Code 安装

同一技能只选一种来源。市场登记、插件启用、新会话发现和真正调用要分别检查。旧流程同时安装插件和全套技能链接，可能加载两个版本。

## 使用本地仓库

先确认源码可信，核对现有链接目标与未提交改动。在仓库根目录分别预览两步。

```sh
node bin/deploy-skills.mjs --agent claude --dry-run
node bin/rule-activation.mjs --agent claude --profile adaptive --apply --dry-run
```

确认范围后，第一条用 `--apply` 替换 `--dry-run`。第二条移除 `--dry-run` 即可只更新标记块。预先备份指令，保留手写偏好，单独处理冲突的导入。需要用户命令时，可将审查过的 `commands/` 下各文件分别链接到用户的 Claude 命令目录，保留已有同名文件。单独调用 `/harness-sync` 只预览本地状态。抓取、整合和部署都要在授权范围内。

## 使用插件

添加本地市场前先运行 `claude plugin validate --json .`。在可信仓库运行 `claude plugin marketplace add .` 登记来源，用 `claude plugin install agent-harness@agent-harness` 安装。检查客户端实际提供的入口。生成的清单用字符串表示仓库并让宿主自动发现技能。插件根目录中的项目指令不会自动应用到消费项目。宿主规范见 [Claude 插件参考](https://code.claude.com/docs/en/plugins-reference)。

## 核验与撤销

在新会话查看技能路径，尝试一项无副作用的合成任务。钩子单独登记，先审查命令和路径，分别测试编辑和 Stop 事件。保留已有信任策略。见[审查行为](ADAPTIVE_RELEASE.zh.md#审查覆盖范围)。回退时只停用刚启用的渠道，只移除本次创建且目标未变的链接，并恢复备份的托管段。
