> **语言：** [English](SKILL_PORTABILITY.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# 用一份润色样例检查 WorkBuddy 和 DeepSeek Harness
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

本页说明样例和特定日期的打包检查。当前本地适配情况见[宿主审计](HOST_AUDIT.zh.md)。

> 两套项目目录都通过了本地打包检查。尚未让客户端加载或运行技能。

## 目录

- [离线运行](#离线运行)
- [各阶段证据](#各阶段证据)
- [单独验证客户端](#单独验证客户端)

## 离线运行

在仓库根目录执行以下命令。[导出器](../scripts/export-skill-sample.py) 内只有一份
`sentence-polish` 源文。中英文指令都要求只润色指定的一句。技能不带脚本、工具、外部引用或宿主权限配置。

```sh
python3 -I -S scripts/export-skill-sample.py
python3 scripts/test_export_skill_sample.py
```

第一条命令仅用 Python 标准库，每次新建一个临时项目，在输出的 JSON 字段 `project` 中给出位置。
[测试](../scripts/test_export_skill_sample.py) 单独使用 PyYAML 解析文件，逐字节比较两份内容，
检查错误结构会被拒绝，并验证再次导出会保留此前手改的样例。整个过程无需安装、访问账号、上传或调用模型。
如需回退，先核对目录内容，只移除该次输出的临时项目。全局配置保持原样。

## 各阶段证据

2026-12-27 检查时，本机命令搜索路径中未找到 `workbuddy` 和 `dsh`。
公共元数据按 [Agent Skills 规范](https://agentskills.io/specification) 检查。
两个文件的 `UTF-8` 内容完全相同，技能名与各自目录名相符。

| 阶段 | WorkBuddy | DeepSeek Harness（`dsh`） |
|---|---|---|
| 打包，已实测 | `.codebuddy/skills/sentence-polish/SKILL.md` | `.dsh/skills/sentence-polish/SKILL.md` |
| 发现，仅静态核对 | 符合[代码开发项目技能目录](https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Project)的直接子目录要求。[市场导入](https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Skills-Market)另有入口。 | [本地文件提供器](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill-filesystem/README.md)只查一层。最近包含 `.git` 的上级目录决定项目根目录，没有时使用当前工作目录。 |
| 调用，未实测 | 需验证项目会话是否列出并加载样例。 | [注册表](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill/README.md)合并各来源。[技能工具](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/tool-skill/README.md)负责向模型提供技能，并支持显式调用 `/sentence-polish`。 |
| 润色效果，未实测 | 无客户端输出及成本数据。 | 无客户端输出及成本数据。 |

[WorkBuddy 更新日志](https://www.codebuddy.cn/docs/workbuddy/Changelog)将 12 月 25 日发布的 5.14.1 标为灰度中。
[注册表元数据](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/master/packages/skill/skill/package.json)
和[文件提供器元数据](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/master/packages/skill/skill-filesystem/package.json)
列出的版本分别是 0.3.0-rc.4 和 0.4.0-rc.1，采用 [`MIT` 许可](https://github.com/deepseek-ai/deepseek-harness/blob/master/LICENSE)。
这些版本来自上游快照。导出器未打包客户端代码。升级客户端时应复查目录和调用规则。
实际使用时适用各宿主的服务条款、数据处理方式和费用标准。

## 单独验证客户端

只有在获得授权的测试环境中，才打开位于现有 Git 仓库之外的临时项目。
先记录技能是否出现在列表，再查看加载事件或实际选中的来源路径。仅凭回答合理，无法证明调用发生过。
保持模型、推理强度和权限相同，对同一条合成输入分别停用和启用技能。

| 输入 | 可接受 | 应拒绝 |
|---|---|---|
| Polish only “Could you please kindly send the draft by Friday?” | “Could you please send the draft by Friday?” | “Send the final report today.” 改变了截止日期和交付物。 |
| 只润色“仅在两个流域观察到了相关关系。” | “仅在两个流域观察到相关性。” | “所有流域均存在因果关系。” 扩大了适用范围，还把相关写成因果。 |

允许同义表达。逐对人工检查原意、范围以及是否只返回一句成稿。
另记误触发情形和可查的费用。核清宿主如何处理数据前，仅使用合成文本。
