> **语言：** [English](AUDIT_REPORT_2026-12-27.md) | 中文
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# 2026 年 12 月 27 日 Harness 本机审计
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

> **初次审计 · 2026-12-27。** 下文保留当时的环境、结果及限制。当前配置请查[宿主审计](../HOST_AUDIT.zh.md)和[使用指南](../../USAGE.zh.md)。

这份初审保留当时的观察。后续修改、审查钩子和配对实验见 [0.2.0 复盘](../ADAPTIVE_RELEASE.zh.md)。

[默认行为](#默认行为) · [运行核验](#运行核验) · [专业任务](#专业任务) · [工具取舍](#工具取舍) · [启用](#启用)

## 默认行为

从 32 条登记规则中选取 10 个[共享片段](../../adapters/manifest.source.json)。默认先给结论，精确输出要求优先。过去小错误修复会触发阶段确认和编辑确认，一句邮件也可能附带结束标记。可用[评测](../SEMANTIC_EVAL.zh.md)中的邮件和修复题复核这些冲突。需要逐阶段、编辑前确认时选 `strict`。两种模式都保留授权、证据、作者原意和技术术语。空白配置生成的默认区含末尾换行共 10,938 个 UTF-8 字节，不能据此推算延迟或质量。

简单问答无需新建账本。复杂任务按依赖安排计划和验证。中途只收显式记账的短摘要。新轮次可按会话标识隔离，没有标识的旧轮次或手工账本仍可能按项目共享。[记忆钩子](../../hooks/memory-supervisor/README.md)默认关闭，开启后只记活动计数。手工交接限制字段和长度，反馈保存前要检查。既有记录和宿主自身历史不受这些保护。启发式检查无法保证匿名。

## 运行核验

在临时主目录、独立宿主配置与缓存环境中使用合成项目和本地应答。不要用真实账号做安装测试。此次环境为 Node 22、Python 3.12、PyYAML、Git 和 jq。分别执行以 `test:`、`check:`、`verify:` 开头的脚本。原有 16 组中 15 组通过，账本测试在设置 Codex 主目录后仍假定会拿到兄弟任务简报。现已分开验证显式和自动选择。

| 层面 | 观察和边界 |
|---|---|
| 安装 | 已复现预演时缺少父目录、目标为失效链接两个问题。回归还覆盖重复安装、真实冲突、自定义主目录、权限错误、路径缺失和上级软链接。跳过项需单独处理。仅登记后，安装和启用状态仍为假。 |
| [Codex 技能](https://learn.chatgpt.com/docs/build-skills) | `npm run probe:skills` 在临时目录经过真实登记、安装与发现。旧插件递归扫描列出 35 项，含 10 对重名。新版明确列目录，插件单用有 25 项不同技能，用户链接从 20 补到 24 项。两种并用有 49 条、23 个重名。见[补齐的四项与保留差异](../../USAGE.zh.md#codex-本地激活)。真实 YAML 解析校验布尔类型，显式调用受限技能能进入请求。未测模型实际选择。 |
| [Codex 指令](https://learn.chatgpt.com/docs/agent-configuration/agents-md) | `npm run probe:instructions` 核对新会话、嵌套项目和覆盖文件。全局覆盖文件能遮住偏好，子项目的明确格式也能合理优先。`npm run probe:resume` 跟踪真实线程编号和合成回执，六次请求显示改规则后恢复会同时保留旧文和新文，新线程仅出现新文。未测自动压缩及模型遵循率。 |
| [子代理](https://learn.chatgpt.com/docs/agent-configuration/subagents) | `npm run probe:reviewer` 观察到父子线程采用相同模型和强度。两组都能读临时文件，可写父会话内子代理能写，只读父会话内写入被拒绝。强隔离需单独开启只读父会话。[路由工具](../MODEL_ROUTING.zh.md)尊重明确选择，优先继承，兼容回退前核对声明能力。 |
| [审查钩子](https://learn.chatgpt.com/docs/hooks) | 旧测试注入审查入口，掩盖了从消费项目寻找同名脚本导致的漏审或执行错误脚本。现在从安装位置解析，模块文件也纳入检查。可用 `RG_REVIEW_FORMAT=legacy` 恢复旧展示。Codex 的 `continue:false` 表示结束回合，会优先于其他继续请求。Git 提示和审查表不能证明已完成审查。任务内和发布前仍须实查。不得因有未提交修改就自动提交。 |
| [Claude Code](https://code.claude.com/docs/en/memory) | `claude plugin validate --json .` 最初报告 5 个清单字段被忽略，漏掉二级目录中的 Linux 技能。精简投影、补入口后列出 26 项，包含指定四项。清单自身无警告，另有一条目录提示指出插件根目录的 CLAUDE.md 不会作为项目上下文加载。未用真实账号。Claude 专属停止钩子不进 Codex 包或通用部署。 |
| [OpenCode](https://opencode.ai/docs/instructions/) | 临时独立端口执行 `opencode debug config`，列出项目配置和 10 个明确路径。证据覆盖配置解析，未验证模型行为或运行中的插件事件。项目投影不会替换个人全局通配符。 |

## 专业任务

- [学术编辑与许可说明](../../skills/doc-writing/references/academic-editing.md)记载两份 MIT 上游的固定版本、取舍及本地归纳。短改保留语气、数字与对象、负结果、术语、不确定性和 LaTeX 注释备份。邮件、翻译和变量改名跳过科研审查。
- [实验核查](../../skills/general/research-critic/references/experiment-audit.md)检查配置实际取值、公平对照、阳性对照、样本分母和其他解释。旧备份里有价值的方法也已纳入。未恢复自动合并和无条件认同受质疑说法的规则。
- [商业文档](../../rules/business-doc-standards/RULE.md)区分线索与已确认需求、证据与估算、落实资金与潜在资金。不能把意向联系人写成签约试点。
- [本地评测](../SEMANTIC_EVAL.zh.md)参考 [OpenAI 的评测方法](https://developers.openai.com/blog/eval-skills)，含 11 组题目、合格和故意错误的对照。程序检查动作、LaTeX 结构，评审者独立核对语义。实际质量、费用和速度需要等条件运行才能对照，本次未作此类推断。

## 工具取舍

离线更新检查核对了 [Codex 0.180.0](https://github.com/openai/codex/releases/tag/rust-v0.180.0)、[Claude Code 2.1.358](https://github.com/anthropics/claude-code/releases/tag/v2.1.358) 和 [OpenCode 2.6.7](https://github.com/anomalyco/opencode/releases/tag/v2.6.7) 发布记录。只有 OpenCode 本机版本不同，为 2.0.32。第二次检查按七天间隔跳过。未升级。工具发现器本地没有索引，候选改查一手资料，未运行第三方下载脚本。

| 候选 | 能补什么及维护成本 | 决策与退出 |
|---|---|---|
| [skills-ref](https://github.com/agentskills/agentskills/tree/main/skills-ref)，[Apache 2.0](https://github.com/agentskills/agentskills/blob/main/skills-ref/pyproject.toml) | 可在本地核对[通用结构](https://agentskills.io/specification)，需固定 Python 环境，仍需另测宿主策略和重名。 | 采用规范和现有 YAML 测试，无新增安装。 |
| [Promptfoo](https://www.promptfoo.dev/docs/guides/evaluate-coding-agents/)，[核心 MIT](https://github.com/promptfoo/promptfoo/blob/main/LICENSE) | 适合重复跨供应商比较，需维护适配层、处理轨迹、控制调用费用，输入可能离开本机。 | 暂缓。保留可移植样例和本地评分，独立于外部服务。 |
| [Vale](https://docs.vale.sh/topics/scopes.md)，[MIT](https://github.com/vale-cli/vale) | 可限定本地风格检查范围，需要维护词表和术语反例。尚无证据表明 doccheck 反复漏掉特定文字问题。 | 不引入新二进制文件和规则。 |
| [ChkTeX](https://www.ctan.org/pkg/chktex)，GPL 2 或更高 | 可信合成稿中 `See \cite{a} and Figure \ref{fig:b}.` 的普通空格触发两处 2 号警告，换为不换行空格后为零。Markdown 检查器 doccheck 两次均为零。期刊例外仍靠作者判断。 | 仅按需建议使用已有本地命令。不运行即退出，禁止自动改稿或阻断。 |
| [WorkBuddy 与 DeepSeek Harness](../SKILL_PORTABILITY.zh.md) | 前者为厂商客户端，后者相关技能包为 MIT。需维护各自路径，连接远程前核对数据政策。 | 用同一来源向两个临时项目导出无依赖单句技能，删除样例即可退出。仅打包实测，缺少客户端，发现、调用、效果未实测。 |

## 启用

按[预演与回退步骤](../CONSUMPTION.zh.md)检查软链接、全局覆盖文件、独立注册的钩子、个人模型指定和缓存。只选一个技能发现渠道。规则变更后新开线程，对照实际输入和要求格式。保留个人设置和已有稿件。本次未安装依赖、发布版本或迁移私人记录。
