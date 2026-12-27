#!/usr/bin/env node
// Golden parity test: each projector's rendered manifest must byte-equal the committed file.
// This is what makes the generated manifests trustworthy — a projector change that would alter
// a committed manifest fails here (and in `build.mjs --check`) instead of silently drifting.
//   node adapters/test-projection.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import * as claude from "./claude.mjs";
import * as codex from "./codex.mjs";
import * as opencode from "./opencode.mjs";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url))); // adapters/ -> repo root
const source = JSON.parse(readFileSync(join(ROOT, "adapters", "manifest.source.json"), "utf8"));

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// Claude Code 2.1.358 reports these as ignored fields even for a valid plugin.
// Keep the inventory in the shared source and verify the separate marketplace.
const projected = JSON.parse(claude.render(source));
for (const key of ["rules", "recommendations", "templates", "tooling", "_notes"]) {
  if (Object.hasOwn(projected, key)) throw new Error("Ignored Claude field: " + key);
}
const market = JSON.parse(readFileSync(join(ROOT, ".claude-plugin/marketplace.json"), "utf8"));
if (market.plugins.find(p=>p.name===projected.name)?.version!==projected.version) {
  throw new Error("Claude plugin and marketplace version mismatch");
}

let pass = 0;
let fail = 0;
for (const p of [claude, codex, opencode]) {
  const out = p.render(source);
  const cur = readFileSync(resolve(ROOT, p.target), "utf8");
  if (out === cur) {
    console.log(`PASS parity: ${p.target} (${out.length} bytes)`);
    pass++;
  } else {
    fail++;
    let i = 0;
    while (i < Math.min(out.length, cur.length) && out[i] === cur[i]) i++;
    console.error(`FAIL parity: ${p.target}`);
    console.error(`  first diff at byte ${i}`);
    console.error(`  rendered: ${JSON.stringify(out.slice(i, i + 60))}`);
    console.error(`  current : ${JSON.stringify(cur.slice(i, i + 60))}`);
    console.error(`  lengths : rendered ${out.length} vs current ${cur.length}`);
  }
}
console.log(fail ? `\nprojection: ${fail} FAIL / ${pass} pass` : `\nprojection: all ${pass} parity test(s) PASS`);
process.exit(fail ? 1 : 0);
