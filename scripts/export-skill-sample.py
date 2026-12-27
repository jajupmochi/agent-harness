#!/usr/bin/env python3
# AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
"""Export a text-only example to a new temporary project. No installation or network access."""
import argparse
import json
from pathlib import Path
import tempfile

NAME = "sentence-polish"
SAMPLE = f"""---
name: {NAME}
description: "Polish only the supplied English or Chinese sentence on request. 仅在用户要求时润色指定的中英文句子。"
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

# Sentence polish / 单句润色

Edit only the selected sentence. Keep its language, meaning, numbers, units, technical terms
and degree of uncertainty. Make the smallest natural edit. Return just that sentence.
If no change is needed, return it unchanged. Do not use tools or save the text.

只改指定的一句，保留原文语言、含义、数字、单位、术语和不确定性。
尽量少改，只返回润色后的句子。无需改动时照原文返回。不要调用工具或保存原文。
"""


def main():
    argparse.ArgumentParser(description=__doc__).parse_args()
    project = Path(tempfile.mkdtemp(prefix="skill-sample-")).resolve()
    content = SAMPLE.encode("utf-8")
    for folder in (".codebuddy", ".dsh"):
        bundle = project / folder / "skills" / NAME
        bundle.mkdir(parents=True)
        with (bundle / "SKILL.md").open("xb") as f:
            f.write(content)
    print(json.dumps({"project": str(project)}))


if __name__ == "__main__":
    main()
