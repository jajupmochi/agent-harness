---
name: privacy-redact
description: "Audit public material for private paths, identifiers, credentials and project references."
---
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28 -->

<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->
# /privacy-redact

Inspect only the material in scope. An audit alone is read-only. For content intended for
publication, preserve the original and edit only a separately authorized copy. Publishing
requires its own authorization. A private local handoff may need full paths.
Use a trusted local scanner with masked output. Never display or transmit raw matches.

## Usage

```
/privacy-redact <file-path>
```

## What it scans for

| Pattern | Action |
|---|---|
| System usernames (configured per project) | Remove |
| Absolute paths (`/home/<user>/`, `/media/<user>/`, `/mnt/<uuid>/`) | Replace with `~` (relative) or `<workspace>/` |
| Token-shaped strings (matching `sk-…`, `ghp_…`, `gho_…`, `github_pat_…` patterns) | Withhold publication and alert the user with the category and location only |
| Email addresses (`<user>@<domain>`) | Remove or replace with `<redacted-email>` |
| Project-specific codenames | Per project's redaction map (defined in `docs/CONTRIBUTING.md` of the project) |

## Steps

1. Verify the target, excluded files and expected output. If no trusted scanner is available,
   this local heuristic prints only matching line numbers. Set `file` to the approved text file.

   ```bash
   awk '/\/home\/|\/media\/|\/mnt\/|\/Users\/|@[[:alnum:].-]+\.[[:alpha:]]+|sk-[[:alnum:]_-]+|gh[pousr]_|github_pat_/ {print FNR}' < "$file"
   ```

2. Report categories, locations and proposed placeholders. Avoid command traces, unfiltered
   diffs and copied fragments. A scanner error leaves coverage unknown.
3. Apply only authorized changes. Clarify ambiguous replacements that affect meaning.
4. Re-scan the output with the same coverage, check technical examples still work, and
   report counts and limits. Avoid a blanket assurance when a check is partial.

## When to use

- Promoting a draft file to a public location (e.g., `DISCOVERY.md` → `recommendations/*.md`)
- Before opening a PR with private context attached
- When publishing a doc to a public repo for the first time

## Caveats

- This is a **HEURISTIC**, not a security tool. False negatives are possible.
- Manual review still required for sensitive cases.
- For an exposed credential, flag the need for revocation and rotation. History cleanup with tools such as BFG Repo-Cleaner is a separate coordinated task. Do not rewrite history here.
- Don't trust the regex for tokens — most token formats aren't covered. Treat any unknown high-entropy string as suspicious.

## Defaults to be safe

- If you find something that LOOKS like a secret but doesn't match the regex (random 30+ character alphanumeric string), withhold the affected material, report the uncertainty and continue independent checks.
- If a redaction would change semantics (e.g., a path is part of an install command), warn the user and propose a placeholder rather than removal.

## Related

- `docs/CONTRIBUTING.md` of each consumer project should define a project-specific redaction map (codename → placeholder)
- For an authorized repository audit, use a single scoped scan when available. Check coverage and report excluded files.

## Example

When the user has asked only for a proposal, use placeholders and omit source text.

```
$ /privacy-redact docs/DRAFT.md

Found N codename references that match the project's redaction map.

Proposed replacements (per redaction map in docs/CONTRIBUTING.md):
- <internal-codename-A> → <generic-placeholder-A>
- <internal-codename-B> → <generic-placeholder-B>
  ...

No system usernames, absolute paths, or token-shaped strings found.

Apply all N replacements? (y/n)
```

(The actual codenames and placeholders come from each consumer project's redaction map — this skill is project-agnostic.)
