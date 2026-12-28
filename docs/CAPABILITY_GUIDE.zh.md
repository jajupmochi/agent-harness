> **语言**　[English](CAPABILITY_GUIDE.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# 如何决定给模型多少帮助

同一个模型换宿主、推理档位、发布快照或工具集，可能就需要不同的帮助。无论帮助多少，都要保留用户偏好、原文和图表、必要审查与权限边界。

## 目录

- [按成果选择](#按成果选择)
- [离线接口](#离线接口)
- [判断表现波动](#判断表现波动)
- [跨会话反馈](#跨会话反馈)
- [排除选项位置偏差](#排除选项位置偏差)

## 按成果选择

逐项检查技能、插件和工具提供的独有访问能力、方法或验收手段。让模型独立尝试，再比较加一句提示和提供具体示范时的效果。保留必要检查，缩小过宽的触发范围，另行判断有副作用的操作。某项帮助对容易失败的任务仍有效，就保留为后备。移除前核实替代能力和其他组件的依赖。

| 成果 | 需要时给的一句提示 | 遇阻时的检查 |
|---|---|---|
| 翻译或改名 | 通常不加 | 只检查指定格式或标识符变更范围。 |
| 离线动画 | 可考虑 Blender 等物理渲染器和 FFmpeg 等编码工具。 | 先看最难的一帧，再查接触关系、运动、源稿可编辑性和导出时长。 |
| 实时交互 | 可选现有技术栈、SVG、Canvas 或 WebGL。 | 在目标设备检查点选、无障碍与帧率。 |
| 科研与写作 | 可查原始证据或使用相应排版和引文工具。 | 把一个结论追到独立样本，核对改后数字、不确定性、引用与实际图表。 |
| 数据与商业 | 可用限定范围的 SQL 和可复算财务模型。 | 核对分母、单位、期间，排除尚未确认的收入。 |
| 软件与运维 | 可查项目测试、性能分析器或只读诊断。 | 隔离复现一个失败，确认出错环节，再跑对应检查。 |
| 宿主与服务集成 | 查看可用方法和作用范围。 | 写入前确认对象和授权，写后读回，避免重复写入。 |

[共享规则](../rules/native-capability-first/snippet.md)引导模型在任务内按结果调整，简单工作直接完成。评测端可另用[选择器](../scripts/capability-support.mjs)处理近期实测。宿主不会自动收集成绩，也无需每次运行命令。没有新增常驻钩子、后台日志、自动联网刷新或自动换模型。

## 离线接口

在仓库根目录使用 Node 18 或更新版本即可复现下面的例子。

```sh
printf '%s\n' '{"domain":"interactive","preference":"guided"}' | node scripts/capability-guide.mjs
npm run test:capabilities
```

[指导接口](../scripts/capability-guide.mjs)返回任务域、帮助级别、判定原因、是否需要复测、有效样本量和建议。显式指定的任务域优先于可选的 Harness 技能名。其他工具也可使用对应领域。未识别技能使用通用建议，显式未知领域会报错。`preference` 可为 `auto`、`native`、`hint`、`guided`。尊重显式选择。自动模式下，`simple: true` 返回空建议。首次复杂任务先提示一句，确有需要再给具体检查步骤。提示不能授权任何操作。

```json
{
  "model": "example/local", "host": "sample", "hostVersion": "1",
  "effort": "low", "release": "snapshot-a", "domain": "research",
  "asOf": "2026-12-28",
  "events": [
    {
      "model": "example/local", "host": "sample", "hostVersion": "1",
      "effort": "low", "release": "snapshot-a", "domain": "research",
      "date": "2026-12-27", "trialId": "heldout-01", "outcome": "pass", "level": "native"
    }
  ]
}
```

填实际生效的推理档位，包括明确支持的 `none`。模型名带服务商标识，版本用发布日期或固定快照。信息不足时建议复测，不能猜测配置。六个上下文字段必须完全一致。按 UTC 日期计，只传脱敏且已独立核验的本地成绩。独立用例使用不同编号，同题配对共用编号和同一批次的 UTC 日期。跨日复测以同编号最近一次有效批次为准。不传原始问题、产物、个人信息、密钥或隐藏推理。`pass` 表示已验收，`miss` 表示未达标，`infra` 表示工具、权限、服务故障或无法判定。标明实际使用的帮助级别，省略时按原生处理。

## 判断表现波动

这些起始阈值需要用[配对评测](SEMANTIC_EVAL.zh.md)校准。统计近 30 个 UTC 日期的独立题，最近七天须有有效样本。最近四题原生通过可撤掉提示，最近三题至多用轻提示通过可回到轻提示。否则最近五题有三次失败，或两次已经给帮助仍失败，可以增加指导。同日并列全部计入，扩大后的对应时段还要满足至少 40% 的失败率。详细指导下成功本身不能证明可撤掉指导，需降低辅助后复测。[测试](../scripts/test-capability-support.mjs)覆盖过期、重复、同日并列和表现恢复。

可比的外部评测和发布说明可提示复测。`externalDrift: true` 只设置复测标记。保持宿主和实际推理档位一致，先核对工具接口、访问权限、延迟和版本，再盲评交付质量、开销和意外操作。厂商、产地、发布时间或单次排名都不足以判断能力。保留用户选定的模型和成本限制。确认某领域出现退化后才针对性增加帮助。

参考 [OpenAI 迁移建议](https://developers.openai.com/api/docs/guides/latest-model?model=gpt-6.3-astra)、[Anthropic 推理档位](https://platform.claude.com/docs/en/build-with-claude/effort)、[DeepSeek 档位映射](https://api-docs.deepseek.com/guides/thinking_mode/)、[通义千问视觉思考模式](https://help.aliyun.com/zh/model-studio/vision/)和[跨宿主评测方法](https://artificialanalysis.ai/methodology/coding-agents-benchmarking/)。

## 跨会话反馈
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

对可靠的任务，减少提示也要有证据。最近至少三道独立题在同一天的配对测试中均为原生通过、加一句提示后失败时，先撤去提示并安排复测。同日并列全算，遇到反例就不走这条规则。工具故障、样本稀少和模型出身都不能触发降级。无状态事件也按语种与评测协议匹配，省略语种表示英语。


```sh
npm run test:feedback
node scripts/capability-bench.mjs generate
node scripts/capability-bench.mjs generate --transfer
node scripts/record-reviewed.mjs --template --routing
printf '%s\n' '{"model":"example/local","release":"snapshot-a","host":"runner","hostVersion":"1","effort":"low","language":"zh","domain":"research","protocol":"selection-v1"}' | node scripts/capability-history.mjs guide
```

1. 用[出题器](../scripts/capability-bench.mjs)在受控环境中生成 19 个领域的中英文三档对照与 4 道简单对照，共 118 条。每次独立作答，保留相同题序条件、模型快照、宿主版本和预算。仅把题面交给模型，隔离答案、评分器和写权限。普通输出与强制选项输出使用不同运行标识。用 `score` 子命令从标准输入接收 `[{id,answer,truncated?,infra?}]`，区分正确、选错、格式、截断和基础设施异常。重排选项可指定相同的无符号 32 位种子给出题器与评分器。
2. 可信评测端将默认卷与实测标识组成 `{model,host,hostVersion,effort,release,date,records}`。`records` 是上一步的答卷数组。送给 [calibrate-bench](../scripts/calibrate-bench.mjs)，默认只预览，授权后加 `--apply`。复算答案，仅记录明确选择，排除简单对照与异常。固定协议 `selection-v1`。每个领域每种语言只有一题，三档结果共一票。知识选择题不能证明实际交付能力。
3. 真实任务由可信测试程序在独立验收后调用 [recordHistory](../scripts/capability-history.mjs)，或向 `node scripts/capability-history.mjs record` 传入同样的 JSON。沿用查询条件，另给 `source=local`、`verified=true`、`validator`（`test`、`artifact`、`rubric` 或 `exact`）、`trialId`、`level`、`outcome` 和 UTC 日期 `date`。程序验证来源和证据，模型自述不能成为评分。人工复核可用[语义评测](SEMANTIC_EVAL.zh.md)导入。下次用相同条件查询 `guideHistory`。独立任务、选择题与人工评分分别使用不同协议。语种用 `zh` 或 `en`。
4. 支持 POSIX 私有目录。优先使用 `XDG_STATE_HOME`，否则用 `~/.local/state`，在其下的 `agent-harness-feedback/capability-history/scores-v1.json` 仅保存随机盐、标识摘要、日期、级别、验收方式和结果。拒绝链接和不安全权限。只读查询不建文件。每条记录原子写入，批次遇错停止，核对回执后可原样重放。旧记录在 30 天后退出统计，下次写入时清理。没有后台采集、自动读取聊天或模型切换。保留独立身份验证和受信任的评分端，标志位本身不能验证身份。

另用[迁移卷](../scripts/selection-transfer.mjs)检查分级。出题、评分、导入三个命令都加 `--transfer`，分别是 `capability-bench.mjs generate --transfer`、`capability-bench.mjs score --transfer` 和 `calibrate-bench.mjs --transfer`。在写作、科研、工程、交互和商业五个领域各有四道独立题，双语三档共 120 条。协议 `transfer-v1` 与默认卷隔离。固定卷和答案指纹由测试锁定，更新题目、提示或评分含义须连同版本一起更新。题目公开后只宜复测，泛化需另备未见题。

## 排除选项位置偏差
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

一次本地小模型实验中，120 次强制选择有 111 次选 A。一类题四道中有三道正确选项是 A，另一类四道都不是 A。只看分数，会把位置偏好当成专业能力。原有 `selection-v1` 和 `transfer-v1` 成绩仍可统计。匹配到有效成绩时自动模式返回 `unrotated-screen` 并提示复测，不能据此升降辅助等级。

```sh
node scripts/capability-bench.mjs generate --transfer --rotate
node scripts/capability-bench.mjs score --transfer --rotate < replies.json
node scripts/calibrate-bench.mjs --transfer --rotate < batch.json
```

每题独立投放三次，选项顺序循环移动，标识分别以 `.r0`、`.r1`、`.r2` 结尾。保持其余条件相同，测试端只交付题面。上例的 `replies.json` 是逐次答卷数组，`batch.json` 包含同一数组及运行条件。默认预览，独立核实后才在导入命令追加 `--apply`。默认卷可去掉三个命令的 `--transfer`。

逐次正确率与三次合并判断分开。只接受三次都选择同一个含义的答案。稳定选对记一次通过，稳定选错记一次失误。固定选字母、含义不一致、缺轮、格式错误、截断与服务故障都不投票。报告有效覆盖数和未决数。基础卷与迁移卷分别用 `selection-rotated-v1` 和 `transfer-rotated-v1`，保持诊断、实际产物验收和人工评审分离。轮换不增加独立题数，不能消除内容偏差或背题影响。
