---
name: workflow-fix-template
template-for: fixing CI/CD workflow failures
min-capability: medium
last-updated: 2026-12-28
template-version: 2
version-history:
  - version: 2
    date: 2026-12-28
    author: codex/gpt-6
    changes: Separate local verification from permission to publish and remote CI status
  - version: 1
    date: 2026-07-08
    author: codex/deepseek-v3
    changes: Initial template extracted from agent-harness workflow fix sessions
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

# workflow-fix-template

## RESEARCH phase checklist

1. Identify the failing revision, workflow and event. Inspect related definitions with `ls .github/workflows/`.
2. Use the host CI view or an authorized read-only client. For GitHub, identify the run with `gh run list --limit 5` and inspect the failed step, filtering secrets before display.
3. Separate independent failures from jobs blocked by the same upstream error.
4. For each failure: read the log output, identify root cause
5. Common failure patterns:
   - Gitleaks finding → check for real exposure first. Consider a narrow, reviewed exception only for a verified false positive.
   - npm ERR_OSSL_EVP_UNSUPPORTED → inspect the Node version and dependency compatibility before choosing a supported fix.
   - Missing binary → check bin field in package.json
   - Permission denied → check chmod +x, workflow scope
   - Raw URL 404 → check file paths in raw-url job

## DESIGN phase checklist

1. For each failure: design minimal fix
2. Check if fix affects other jobs in the same workflow
3. Check related workflows, such as install-verify and privacy-scan, if present.
4. Any new config files needed? (.gitleaks.toml, .npmrc, etc.)

## PLAN template

```
1. Fix [JOB_NAME] in [WORKFLOW_FILE]: [ROOT_CAUSE] → [FIX]
2. Fix [JOB_NAME] in [WORKFLOW_FILE]: [ROOT_CAUSE] → [FIX]
3. Create [CONFIG_FILE] if needed
4. Local verify: [VERIFY_COMMANDS]
5. With commit authorization only, use the project format, e.g. fix(ci): [DESCRIPTION]
6. With push authorization only, verify the remote, branch and exact diff before publishing
7. If a remote run exists for that revision, check CI status with gh run watch <run-id>
```

## VERIFY phase checklist

1. Run CI locally if possible
2. A local fix can finish with local evidence. Report remote CI as unverified if it has not run.
3. Investigate any failed required checks. Distinguish unrelated failures and infrastructure issues.
4. Check affected branches in scope. Examples include `main` and `codex-adapter` when present.
5. Confirm no regression in previously-passing jobs

## Anti-patterns

- Fixing only the first error found → audit ALL failures
- Assuming a fix works without checking CI → always verify
- Forgetting shared inputs → check dependent workflows
- Treating CI feedback as permission to force push → keep publication separate from diagnosis
