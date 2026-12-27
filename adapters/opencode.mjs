// opencode projector: canonical manifest.source.json -> opencode.json (repo root)
// Pure function (no I/O, no LLM). opencode has NO static plugin manifest — plugins are JS —
// so we emit a real `opencode.json` (JSONC-compatible) rather than inventing a manifest.
// Mapping: rules -> instructions[]; hooks -> plugin[] (names only; hook LOGIC is a separate
// JS port). Leave provider and model choices to the host configuration.
// Key order follows the opencode convention ($schema first). Source: opencode.ai/docs.
import { stableJson } from "./lib/emit.mjs";

export const target = "opencode.json";

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
export function render(source) {
  const o = source.opencode;
  const obj = {
    $schema: o.schema,
    instructions: o.instructions,
    plugin: o.plugin,
  };
  return stableJson(obj);
}
