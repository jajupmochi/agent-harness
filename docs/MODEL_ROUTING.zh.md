> **语言：** [English](MODEL_ROUTING.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# 模型选择与审阅权限
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

实测客户端版本见[宿主审计](HOST_AUDIT.zh.md)。下面分别说明离线配置和权限约束如何验证。

> 保留用户选定的模型、供应商和推理强度。涉及敏感内容的审阅应在单独的只读父会话中运行。

## 目录

- [默认行为](#默认行为)
- [离线核验](#离线核验)
- [审阅权限](#审阅权限)

## 默认行为

仓库中的角色配置不指定模型和推理强度。[Codex](https://learn.chatgpt.com/docs/agent-configuration/subagents) 会优先采用角色文件里的值。省略这些字段后，依次采用创建子代理时显式指定的值、代理默认值和父会话设置。另选模型可能改变默认推理强度。[Claude Code](https://code.claude.com/docs/en/sub-agents) 也有原生继承和账号限制。[OpenCode](https://opencode.ai/docs/models/) 按自己的默认值和可用性规则选择。生成的项目配置省略 `model` 和 `small_model`，授权运行前请核对实际供应商和价格。

个人已有设置保留。对照[四个角色的源文件](../codex/agents/)，保留有意指定的选项。若希望改为继承，先备份已安装的文件，仅移除不再需要的模型和强度设置，再开启新会话。[示例配置](../codex/config.toml.example) 使用当前的并发上限字段，避免同时复制旧别名。无需另开多代理功能开关。

## 离线核验

执行 `node scripts/resolve_model.mjs codex verify --json`，默认得到 `{"source":"host","model":null,"effort":null}`。单字段查询输出空行时，应连同参数名一起省略。用 `--effort` 查询强度。读取标准输出前先检查退出码。解析器不会请求模型或改写宿主配置。

核验显式选择时，使用 `--model ID` 和可选的 `--set-effort LEVEL`，并通过 `--capabilities FILE` 提供当前供应商允许的模型和强度清单。下面的 JSON 使用虚构名称，表示同一供应商的两个模型。

```json
{"agent":"codex","provider":"local","inherit":true,"currentModel":"chosen","models":{"chosen":["medium"],"basic":["low"]}}
```

空数组表示可以选择模型，但不能传强度参数。OpenCode 的模型标识应带供应商前缀。清单中不要放密钥。解析器信任调用方提供的清单，清单可能过时。客户端内置目录无法证明账号权限。

仅当宿主无法继承时，将清单中的 `inherit` 设为 `false`。私下复制[档位映射表](../adapters/models.config.json)，例如把 `agents.codex.mid` 设为 `{"provider":"local","model":"basic","effort":"low"}`，用 `--config FILE` 指向副本。显式选择优先。缺少兼容选项、模型不可用、供应商冲突或强度不受支持时，命令会报错退出。实际使用前仍需在宿主中核实。离线回归命令为 `npm run test:models`。

## 审阅权限

[Codex 子代理继承父会话权限](https://learn.chatgpt.com/docs/agent-configuration/subagents#approvals-and-sandbox-controls)。角色文件里的禁止编辑指令只约束预期行为。需要强制隔离本地写入时，用 `codex --sandbox read-only --ask-for-approval never` 单独启动父会话，关闭能够写入的外部工具，保留密钥保护、SSH 限制和审查机制。

在 Linux、Python 3.11 以上及 Codex CLI 0.180.0 下单独执行 `python3 scripts/test_codex_reviewer.py`。需要本地回环端口及可用的 Codex 沙箱。临时用户目录不含账号凭据。本地夹具只提供创建角色和执行命令的测试指令。Codex 加载仓库中的 reviewer，并执行真实文件操作。两组都应读到输入文件，父会话允许写入时能创建临时文件，父会话只读时应收到操作系统拒绝。测试还会比对父子线程实际请求的模型和强度。它验证权限和路由，不衡量模型遵循指令的表现、服务访问权限或费用。
