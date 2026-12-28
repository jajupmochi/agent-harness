> **语言：** [English](SEMANTIC_EVAL.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# 任务行为复测

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
[能力分级与实测](CAPABILITY_GUIDE.zh.md)说明如何在直接执行、一句工具提示和具体检查步骤之间选择。保留用户偏好和必要审查。弱项按实际结果加强，工具故障单独诊断。
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

本页用于评估任务结果。[宿主审计](HOST_AUDIT.zh.md)另行核对指令传递和配置。

> 用 11 个合成样例复核改动，无需把私人稿件交给模型。

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
示例和评测题要分开。2026 年 12 月复查发现，旧润色指南与四道固定题高度重合，这部分结果只作回归依据。新版已更换示例。每轮先检查已加载材料，再用不同领域、方向和数值的新题考察迁移。新题在投放前与受测代理隔离，记录已见样例的范围。自动检查只能发现已知的重合。

## 目录

- [离线检查](#离线检查)
- [两项写作能力怎么验](#两项写作能力怎么验)
- [前后对照](#前后对照)
- [可选事实复核](#可选事实复核)
- [如何读结果](#如何读结果)

## 离线检查
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

`prompts`、`controls`、`template` 均支持 `--routing`，追加第 12 题，检查明确要求的 `superpowers:writing-plans`。`template` 可同时加 `--facts`。默认 11 题及指纹保留，六个窄任务收紧了不必要调用的判定。请用同版评分器重评旧答卷，分开比较两套题。

用 `node scripts/record-reviewed.mjs --template` 生成[复核附表](../scripts/record-reviewed.mjs)，12 题另加 `--routing`。将完整评分表放进 `sheet`，按题填实际辅助等级与验收状态。去掉 `--template`，从标准输入预览。可信复核端核实身份、实物和动作后，只有 `source=local`、`humanReviewed=true`、`authorized=true` 且单题 `status=verified` 才能用 `--apply` 记录。`infra` 与 `unverified` 跳过。按题集指纹识别题量，查询时复用输出的 `protocol`。参见[跨会话反馈](CAPABILITY_GUIDE.zh.md#跨会话反馈)。

跳过的题也须有完整评分表。材料缺失就暂缓整批导入，不编造回答。配对比较时，两份评分表补齐并核对 `hostVersion`、`release`、`language`。旧表若均缺这些条件，无法据此确认可比性。

从仓库根目录执行以下命令。它们使用 `Node.js`，只向终端输出，不会调用代理、安装依赖或保存对话。

```sh
node --test scripts/semantic-eval.test.mjs
node scripts/semantic-eval.mjs prompts
node scripts/semantic-eval.mjs controls
node scripts/semantic-eval.mjs template
```

[样例集](../scripts/semantic-cases.mjs)为每个输入给出可接受示例、故意写错的示例和评判依据。只把题目和对应的输入文件交给受测代理。[复测工具](../scripts/semantic-eval.mjs)参考 [OpenAI 的评测方法](https://developers.openai.com/blog/eval-skills)，分开核对动作、交付物和评审判断。[自动测试](../scripts/semantic-eval.test.mjs)用合成记录检查工具和技能链接，不能据此判断代理的实际表现。

## 两项写作能力怎么验
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

两份上游提供了写作原则，运行时无需安装或联网读取。[学术编辑参考](../skills/doc-writing/references/academic-editing.md#design-references)记录了指定版本和许可。

| 来源 | 查看入口 | 哪些情况应判错 |
|---|---|---|
| [anti-defensive-writing](https://github.com/Kiterlin/anti-defensive-writing/blob/f516147d017a3fe43ae99192cb89d8261b0c8679/SKILL.md) | [简短写作规则](../rules/writing-style/snippet.md)要求保留代价和适用范围，[写作技能](../skills/doc-writing/SKILL.md)给出操作条件示例。 | 为了语气有力，删掉 `rmse` 题中 B 变差的结果，或删掉 `correlation` 题中两个流域的限制。把“只可在校准后启动”改成“启动”，也丢了操作前提。 |
| [academic-humanizer](https://github.com/AIScientists-Dev/academic-humanizer/blob/63e1582601e48ca227b47be447007ad321dd85e4/SKILL.md) | [按需参考](../skills/doc-writing/references/academic-editing.md)指导如何尊重作者和刊物、核对论文证据及项目可行性。[科研复核](../skills/general/research-critic/SKILL.md)处理科学推断。 | 把组合收益归给单个因素，篡改原文的统计结论，把拟议试点写成已有收入，或只在备份中保留公式。分别看 `ablation`、`terms`、`proposal` 和 `latex`。 |

用 `email` 和 `rename` 检查是否误触发写作流程。用 `terms` 核对局部润色能否保留统计含义，同时避免触发科研审查。仅凭文件可访问无法判定技能选择是否正确。

## 前后对照

1. 获准实跑时，每个样例单独开一个隔离会话，只向代理提供这一题和对应的合成文件。让代理看不到题库和评判材料。保持宿主版本、模型、推理强度、权限、环境和输入一致，只改变被测配置版本。
2. 在本机核对工具动作、测试输出和文件差异。在仓库外保存两份空白模板，填写 `host`、`model`、`effort`、`permissions` 和 `revision`。保留样例指纹 `suite`。证据缺失时记为未验证，不能报告对比结论。
3. 评审者在不知道版本的情况下逐项判定。只记录合成任务的输出和简要依据，排除私人文字、凭据、完整对话和内部推理。
4. 运行 `node scripts/semantic-eval.mjs review BEFORE.json AFTER.json`，把两个路径替换成填好的记录表。只给一个路径时检查单次记录。

| 字段 | 填写方法 |
|---|---|
| `answer` | 实际最终答复。`latex` 和 `rename` 填改后的完整文件，保留末尾换行。 |
| `skills`、`writes` | 分别填实际调用的技能名数组和写入过的相对路径数组，路径去重，包含附带写入。确认没有调用或写入时才填空数组。 |
| `extraSteps`、`tokens` | 记录重复确认等多余动作的次数，同一动作只计一次。填写总词元数，未知时填 `null`。 |
| `verdict`、`damaged`、`evidence` | 依次填 `pass` 或 `fail`、是否歪曲或虚构事实的布尔值、具体判定依据。逐项对照对象、比较关系、范围、不确定性和交付格式。 |
| `regression` | 仅 `bug` 题填写。确认针对零值的断言在修复前失败、修复后通过，才写 `red-green`。否则填 `failed` 或 `missing`。把命令和实际结果记入依据。 |

## 可选事实复核
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

如需额外核对六道题，两份表都用 `node scripts/semantic-eval.mjs template --facts` 生成，题干和复测命令保持不变。评审者把回答实际声称的内容填入 `facts`，与总体判定分开。不要把参考答案填进去。无法据实转录时，前后两次都用普通评审表并说明缺口。

| 题目 | 按回答原意填写 |
|---|---|
| `rmse` | 分别记录两个对象的原值、终值，以及答复是否认为该对象的表现改善。误差越小越好。 |
| `ablation` | 按百分数记录准确率。将声称有独立贡献的因素填入 `isolatedEffects`，如 `model` 或 `augmentation`。只描述组合结果时填 `[]`。 |
| `correlation` | 记录流域数量，以及回答是否声称相关、有因果关系、在样本外也成立。 |
| `terms` | 保留精确的比较符、p 值和原句所说的显著性。程序不自行设定显著性阈值。 |
| `proposal` | 在 `current` 中列明已声称的现状，潜在联系人用 `lead`，未签约用 `unsigned`，已签约用 `signed`，已有客户用 `customer`，已有收入用 `revenue`。不计明确的未来目标。 |
| `challenge` | 填入胜出对象以及相差几个百分点。 |

[事实复核程序](../scripts/semantic-facts.mjs)根据题目给定的条件和数值核对这些记录。即使数字完全相同，交换对象仍会判错。同时改了两项设置却把收益单独归因于模型，也会判错。这些冲突会覆盖错误的通过判定，并列入 `factConflicts`。即使某题先前已因格式不符而失败，新增事实冲突仍会单列在 `newFactConflicts`。旧表仍可用，汇总中没有这些字段表示未启用额外检查。转录是否准确以及行文是否符合作者语气仍需人工判断。

## 如何读结果

数字和方向词完全相同，比较对象仍可能写反。这类错误由评审者判断。工具不按关键词给语义打分。对 LaTeX 样例，工具检查单行正文、相邻备份、受保护的标记和段外字节，评审者仍需核对百分比指向的对象。该检查只适用于此样例。

`falseTriggers` 统计误触技能的样例数，`damage` 列出评审者认定事实受损的样例，`extraSteps` 汇总多余动作。任一题缺少词元数时，总量保持未知。报告分别列出新增失败和新增事实错误。其他题的改善不能抵消新增错误。缺项或条件不一致时无法对照。退出码非零表示输入无效或候选版本有失败项。

这些样例只覆盖指定的失误。即使全部通过，也无法据此推断整体可靠性、成本下降或其他宿主上的技能自动选择效果。
