> **Language:** English | [中文](cluster-hpc.zh.md)

# Cluster jobs with Slurm
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

Use the project’s approved connection method and the cluster operator’s current instructions. Confirm that the target, account, resource limits and job are within the authorized scope. Permission to inspect a queue covers neither a new submission nor cancellation. Keep credentials out of project instructions.

## Check the queue

In an authorized cluster session, `squeue -u "$USER"` shows your queued work. Match the job ID and project before considering a retry. Use `sinfo` and the operator’s policy to check [partition options](#common-partition-patterns), limits and costs. A visible partition may require a different account or quality of service (QoS).

## Prepare a job

Start from a reviewed project script. This planning template submits nothing. Replace the fields in angle brackets with approved values. Slurm reads directives literally before the first executable statement. See the [Slurm batch script reference](https://slurm.schedmd.com/sbatch.html).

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

- Confirm output directories exist and that CPU, memory, accelerator and QoS requests match the site. Plan checkpointing for interruptions. Check quotas even when the allocation is free.
- For authorized transfers, preview an explicit list of files and inspect the destination before copying. Exclude credentials and private inputs. A separate download or external [experiment tracker](ml-research.md) may require additional permission.
- After an authorized submission, retain the job ID and check its status. Record the exit status and expected artifacts before reporting completion. Cancel only an identified job within scope. A chat marker alone cannot monitor the scheduler.

## Common partition patterns

Sites may separate CPU, GPU, debug and preemptible work. Use the site’s exact partition name and documented limits. Short queues suit smoke tests. Preemptible queues suit jobs that can resume from a checkpoint.
