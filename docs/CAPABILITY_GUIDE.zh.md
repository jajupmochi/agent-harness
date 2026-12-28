> **语言**　[English](CAPABILITY_GUIDE.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# 如何决定给模型多少帮助

同一个模型换宿主、推理档位、发布快照或工具集，可能就需要不同的帮助。无论帮助多少，都要保留用户偏好、原文和图表、必要审查与权限边界。

## 目录

- [按成果选择](#按成果选择)
- [离线接口](#离线接口)
- [判断表现波动](#判断表现波动)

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
