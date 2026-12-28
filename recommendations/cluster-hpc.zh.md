> **语言：** [English](cluster-hpc.md) | 中文

# 使用 Slurm 管理集群任务
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

按项目已获准的连接方式和集群运营方当前指引操作。确认目标、账号、资源上限和任务均在授权范围内。查看队列的权限不包括提交或取消任务。项目指引中不要保存凭据。

## 查看队列

在已授权的集群会话中，`squeue -u "$USER"` 可查看自己的队列。重试前先对照任务编号和项目。用 `sinfo` 和运营方规则核实[分区选择](#常见分区)、限额和费用。即使看得到分区，也可能需要不同的账号或服务质量（QoS）设置。

## 准备作业

优先复用项目中经过审查的脚本。以下模板仅用于规划，不会提交任务。请将占位符替换为已核准的值。Slurm 会逐字读取第一条可执行语句之前的指令。详见 [Slurm 批处理脚本说明](https://slurm.schedmd.com/sbatch.html)。

```text
#!/bin/bash
#SBATCH --job-name=<project-task>
#SBATCH --account=<approved-account>
#SBATCH --partition=<approved-partition>
#SBATCH --time=<approved-limit>
#SBATCH --output=outputs/%x.%j.out
#SBATCH --error=errors/%x.%j.err

# Add the reviewed project command here.
```

- 确认输出目录已存在，处理器、内存、加速器及 QoS 申请符合站点要求。考虑中断后如何从检查点恢复。免费额度也要核实配额。
- 已获准传输时，先预览明确的文件清单并检查目的地。排除凭据和私密输入。额外下载或接入外部[实验跟踪平台](ml-research.md)可能另需授权。
- 获准提交后，保存任务编号并检查状态。报告完成前核对退出状态和预期产物。只取消已核对编号且在授权范围内的作业。仅有对话标记无法监控调度器。

## 常见分区

站点可能将 CPU、GPU、调试和可抢占任务分开。使用站点提供的准确名称和限额。短队列适合快速验证，可抢占队列适合能从检查点恢复的任务。
