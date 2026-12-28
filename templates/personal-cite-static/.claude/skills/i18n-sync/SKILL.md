---
name: i18n-sync
description: Compare the keys and value types in the site's locale files. Change translations only on request.
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->
# Compare locales

From the site root, confirm the reference language. With English as the reference, run this local comparison. It reports file names and differing paths without printing translation text or creating temporary files.

```python
import json
from pathlib import Path

def shape(file):
    def walk(value, key=()):
        yield key, type(value).__name__
        if isinstance(value, (dict, list)):
            for part, child in (value.items() if isinstance(value, dict) else enumerate(value)):
                yield from walk(child, key + (part,))
    return dict(walk(json.loads(file.read_text(encoding="utf-8"))))

expected = shape(Path("locales/en.json"))
failed = False
for file in sorted(Path("locales").glob("*.json")):
    actual = shape(file)
    for key in expected.keys() | actual.keys():
        if actual.get(key) != expected.get(key):
            print(file, key, expected.get(key), actual.get(key))
            failed = True
raise SystemExit(failed)
```

Check each difference against the default language and the caller. Preserve existing translations and never publish placeholder values. Test the modified pages in each affected language.
