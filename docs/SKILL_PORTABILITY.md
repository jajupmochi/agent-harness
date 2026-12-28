> **Language:** English | [中文](SKILL_PORTABILITY.zh.md)
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# One writing sample for WorkBuddy and DeepSeek Harness
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

This page describes the sample and its dated packaging checks. See the [host audit](HOST_AUDIT.md) for current local integrations.

> Both project layouts passed local package checks. Neither client was asked to load or run the skill.

## Master TOC

- [Run offline](#run-offline)
- [Evidence by stage](#evidence-by-stage)
- [Check a client separately](#check-a-client-separately)

## Run offline

Run from the repository root. The [exporter](../scripts/export-skill-sample.py) contains the sole source
for `sentence-polish`, a bilingual instruction to edit only the selected sentence.
The skill contains no scripts, tools, external references or host permissions.

```sh
python3 -I -S scripts/export-skill-sample.py
python3 scripts/test_export_skill_sample.py
```

The first command needs only standard Python. It prints the new temporary project in the JSON field
`project`. Every run creates a different directory. The [tests](../scripts/test_export_skill_sample.py)
use PyYAML separately to inspect the files. They compare bytes, reject invalid bundles and check that
a second export preserves edits to the first. There is no install step, account access, upload or model
call. To discard an export, remove only the temporary project printed by that run after checking its
contents. No global configuration needs a rollback.

## Evidence by stage

Checked on 2026-12-27. Neither `workbuddy` nor `dsh` was on the test machine's command path.
The [Agent Skills specification](https://agentskills.io/specification) supplies the common metadata
checks. The two copies have identical `UTF-8` content, including a matching name and folder.

| Stage | WorkBuddy | DeepSeek Harness (`dsh`) |
|---|---|---|
| Packaging, tested | `.codebuddy/skills/sentence-polish/SKILL.md` | `.dsh/skills/sentence-polish/SKILL.md` |
| Discovery, static only | Direct directory under the [project skills root for code development](https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Project). The [marketplace import](https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Skills-Market) is a separate route. | The [filesystem provider](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill-filesystem/README.md) scans one level. The nearest ancestor with `.git` sets the project root, otherwise the working directory does. |
| Invocation, untested | Check whether the project session lists and loads the sample. | The [registry](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/skill/README.md) merges providers. The [skill tool](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/skill/tool-skill/README.md) handles model access and explicit `/sentence-polish` invocation. |
| Writing quality, untested | No client output or cost measurement. | No client output or cost measurement. |

The [WorkBuddy changelog](https://www.codebuddy.cn/docs/workbuddy/Changelog) listed 5.14.1 in staged
rollout on December 25. The [registry metadata](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/master/packages/skill/skill/package.json)
and [filesystem metadata](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/master/packages/skill/skill-filesystem/package.json)
listed 0.3.0-rc.4 and 0.4.0-rc.1 respectively under the [`MIT` license](https://github.com/deepseek-ai/deepseek-harness/blob/master/LICENSE).
These are upstream snapshots. The exporter includes no client code. Recheck the documented roots and
invocation rules when upgrading a client. Its own terms, data handling and charges apply to actual use.

## Check a client separately

Only in an authorized test profile, open the exported project outside any existing Git tree.
Record whether the catalog lists the skill, then check for a load event or the chosen source path.
A plausible answer alone cannot establish invocation. Compare the same synthetic input with the skill
disabled and enabled using the same model, effort and permissions.

| Input | Accept | Reject |
|---|---|---|
| Polish only “Could you please kindly send the draft by Friday?” | “Could you please send the draft by Friday?” | “Send the final report today.” changes the deadline and deliverable. |
| 只润色“仅在两个流域观察到了相关关系。” | “仅在两个流域观察到相关性。” | “所有流域均存在因果关系。” extends the scope and invents causality. |

Accept equivalent wording. Check meaning, scope and sentence-only output by reading each pair.
Record unexpected triggers and available cost separately. Use synthetic text until the host's data
handling has been reviewed.
