#!/usr/bin/env node
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
const { spawnSync } = require("node:child_process");
const fs = require("fs");
const path = require("path");

const repoRoot = path.resolve(__dirname, "..");
const errors = [];

function readJson(relativePath) {
  const filePath = path.join(repoRoot, relativePath);
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    errors.push(`${relativePath}: ${error.message}`);
    return null;
  }
}

function requireFile(relativePath) {
  if (!fs.existsSync(path.join(repoRoot, relativePath))) {
    errors.push(`missing ${relativePath}`);
  }
}

function requireExecutable(relativePath) {
  const filePath = path.join(repoRoot, relativePath);
  requireFile(relativePath);
  if (!fs.existsSync(filePath)) {
    return;
  }
  const mode = fs.statSync(filePath).mode;
  if ((mode & 0o111) === 0) {
    errors.push(`${relativePath} is not executable`);
  }
}

function validateManifest() {
  const manifest = readJson(".codex-plugin/plugin.json");
  if (!manifest) {
    return;
  }
  for (const field of ["name", "version", "description", "skills", "interface"]) {
    if (!manifest[field]) {
      errors.push(`plugin manifest missing ${field}`);
    }
  }
  if (!Array.isArray(manifest.skills) || !manifest.skills.length) {
    errors.push("plugin manifest must list skill directories");
  }
  const iface = manifest.interface || {};
  for (const field of ["displayName", "shortDescription", "longDescription", "developerName", "category", "capabilities", "defaultPrompt"]) {
    if (!iface[field]) {
      errors.push(`plugin interface missing ${field}`);
    }
  }
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
function validateSkills() {
  const run = spawnSync("python3", [path.join(repoRoot, "scripts", "test_skill_metadata.py")],
    { cwd: repoRoot, stdio: "inherit" });
  if (run.error) throw run.error;
  if (run.status !== 0) errors.push("skill metadata or reference validation failed");
}

function validateHooks() {
  const hooks = readJson("hooks.json");
  if (!hooks) {
    return;
  }
  const postToolUse = hooks.hooks && hooks.hooks.PostToolUse;
  if (!Array.isArray(postToolUse) || postToolUse.length === 0) {
    errors.push("hooks.json missing hooks.PostToolUse");
  }
  const stop = hooks.hooks && hooks.hooks.Stop;
  if (!Array.isArray(stop) || stop.length === 0) {
    errors.push("hooks.json missing hooks.Stop");
  }
}

function main() {
  requireFile(".claude-plugin/plugin.json");
  requireFile(".codex-plugin/plugin.json");
  requireFile("docs/CODEX_ADAPTATION_PLAN.md");
  requireExecutable("scripts/install-codex-local.js");
  requireExecutable("scripts/verify-codex-adapter.js");
  requireExecutable("scripts/codex-update-safe.js");
  requireExecutable("scripts/codex_ruff_format_on_edit.sh");
  requireExecutable("scripts/codex_jq_validate_json.sh");
  requireExecutable("scripts/test_codex_ruff_format_on_edit.sh");
  requireFile("codex/AGENTS.md");
  requireFile("codex/config.toml.example");
  for (const file of ["harness-explorer.toml", "harness-mechanical.toml", "harness-reviewer.toml", "harness-worker.toml"]) {
    requireFile(`codex/agents/${file}`);
  }
  validateManifest();
  validateSkills();
  validateHooks();
  const installer = fs.readFileSync(path.join(repoRoot, "scripts/install-codex-local.js"), "utf8");
  if (!installer.includes('installation: "INSTALLED_BY_DEFAULT"')) {
    errors.push("install-codex-local.js must set marketplace policy.installation to INSTALLED_BY_DEFAULT");
  }
  if (errors.length > 0) {
    console.error("Codex adapter verification failed:");
    for (const error of errors) {
      console.error(`- ${error}`);
    }
    process.exit(1);
  }

  console.log("Codex adapter verification passed.");
}

main();
