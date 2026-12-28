> **语言：** [English](CONSUMPTION.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# 使用 Harness

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
[设置和回退](../USAGE.zh.md) · [指令](#指令) · [技能](#技能) · [验证](#验证) · [宿主审计](HOST_AUDIT.zh.md)

## 指令

项目约束放在项目内。长期偏好由[共享源](../adapters/manifest.source.json)选取 10 个片段。在可信源码根目录分别预演两个目标。

```sh
node bin/rule-activation.mjs --agent codex --profile adaptive --apply --dry-run
node bin/rule-activation.mjs --agent claude --profile adaptive --apply --dry-run
```

先备份预演指出的文件，检查现有生成区和区外冲突。需要分阶段、编辑前确认时选 `strict`。核对后，去掉 `--dry-run` 仅更新标记范围。命令会记住模式，迁移旧版生成区必须明确选择。目标不存在时新建。遇到覆盖文件、标记残缺或配置路径含软链接时先人工检查。Claude 配置目录下的 `agent-harness-rule-activation.ignore` 每行一个要排除的规则名，两个目标共用。

也可以用 [Claude 本地导入](https://code.claude.com/docs/en/memory)引用已审核的片段。若本机路径匹配，可写 `@~/.claude/agent-harness/rules/output-brevity/snippet.md`。不要重复注入，也不要把远程原始网址当成验证过的本地导入。核对用户和项目规则目录中是否另有同类规则。

[OpenCode](https://opencode.ai/docs/instructions/) 按项目加载指令。生成的 `opencode.json` 只列明确的相对路径，在其他项目要合并能从目标位置解析的路径，或使用经核对的项目指令。检查命令只验证仓库投影。需要严格模式时在目标项目明确要求逐步确认。

## 技能

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
选一个 [Codex 发现渠道](../USAGE.zh.md#codex-本地激活)。用户链接指向所选仓库，插件可能读取旧缓存。用 `codex plugin list --available --json` 核对来源、插件标识和启用状态。批准安装前确认目标软件包。Claude 命令和 Codex 事件定义分开处理，角色配置与信任状态也要单独检查。

## 验证

执行 `node bin/rule-activation.mjs --agent codex --check`。查 Claude 时将 `codex` 换为 `claude`。加 `--verbose` 查看规则名。生成区缺失、过期或存在 Codex 全局覆盖时检查会失败。在无敏感信息的测试项目核对项目指令链和实际请求。偏好变化后新开线程，恢复旧线程可能同时带入新旧版本。复现实验与限制见[审计](HOST_AUDIT.zh.md)。

回退前对比现有生成区与刚安装的版本。若生成区未发生后续修改，只从备份恢复这部分，保留其他段落、后续编辑和原来的技能链接。新建文件只有在仍与生成结果完全一致时才可移除。
