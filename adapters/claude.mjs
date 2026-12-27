// Claude Code projector: canonical manifest.source.json -> .claude-plugin/plugin.json
// Pure function (no I/O, no LLM). Key order below MUST match the committed manifest
// so the rendered output byte-matches it (parity gate in build.mjs --check).
import { stableJson } from "./lib/emit.mjs";

export const target = ".claude-plugin/plugin.json";

export function render(source) {
  const s = source.shared;
  const c = source.claude;
  const obj = {
    $schema: c.$schema,
    name: s.name,
    version: s.version,
    description: c.description,
    author: s.author,
    license: s.license,
    homepage: s.homepage,
    // CC's plugin.schema.json requires repository to be a STRING (not the npm-style {type,url} object) —
    // verified by the installer's own validation error ("repository: expected string, received object").
    repository: typeof s.repository === "string" ? s.repository : s.repository.url,
    keywords: c.keywords,
    // AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
    // Auto-discovery covers top-level skills. Keep internal inventory fields
    // in the shared source. Claude ignores them and reports warnings.
    // Hook registration is separate and must not duplicate user settings.
  };
  return stableJson(obj);
}
