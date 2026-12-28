#!/usr/bin/env node
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Link the portable inventory into the selected native skill loaders.
// Existing links are never rewritten. Preview is the default.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import helpers from "./native-paths.cjs";

const { checkedDir, destination, isSource } = helpers;
export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ALL = ["claude", "opencode"];

export function agentSkillDirs(home, env = {}, agents = ALL) {
  const dirs = {};
  for (const agent of agents) {
    if (agent === "claude") dirs.claude = checkedDir(env.CLAUDE_CONFIG_DIR ?? path.join(home, ".claude"), "skills");
    else if (agent === "opencode") dirs.opencode = checkedDir(env.XDG_CONFIG_HOME ?? path.join(home, ".config"), "opencode", "skills");
    else throw new Error("Unknown agent");
  }
  if (new Set(Object.values(dirs)).size !== agents.length) {
    throw new Error("Selected agents must use distinct skill directories");
  }
  return dirs;
}

export function inventorySkills(repoRoot = REPO_ROOT) {
  const file = path.join(repoRoot, "adapters", "manifest.source.json");
  const skills = JSON.parse(fs.readFileSync(file, "utf8")).inventory?.skills;
  if (!Array.isArray(skills) || !skills.length ||
      !skills.every((s) => typeof s === "string" && /^(?:[a-z0-9-]+\/)+[a-z0-9-]+$/.test(s)) ||
      new Set(skills.map((s) => path.basename(s))).size !== skills.length) {
    throw new Error("Invalid or ambiguous skill inventory");
  }
  return skills;
}

export function classify(src, dst, root = src) {
  return isSource(src, root) ? destination(src, dst) : "nosrc";
}

export function plan({ repoRoot = REPO_ROOT, home = os.homedir(), agents = ALL, env = {} } = {}) {
  const dirs = agentSkillDirs(home, env, agents);
  const skills = inventorySkills(repoRoot);
  return agents.flatMap((agent) => skills.map((rel) => {
    const name = path.basename(rel);
    const src = path.resolve(repoRoot, rel);
    const dst = path.join(dirs[agent], name);
    return { agent, name, src, dst, action: classify(src, dst, repoRoot) };
  }));
}

function main(argv) {
  let scope, mode;
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === "--agent" && !scope && [...ALL, "all"].includes(argv[i + 1])) scope = argv[++i];
    else if (["--dry-run", "--apply"].includes(flag) && !mode) mode = flag;
    else throw new Error("Usage: deploy-skills.mjs [--agent claude|opencode|all] [--dry-run|--apply]");
  }
  const agents = !scope || scope === "all" ? ALL : [scope];
  const items = plan({ agents, env: process.env });
  const apply = mode === "--apply";
  const counts = { link: 0, ok: 0, kept: 0, nosrc: 0 };
  for (const item of items) counts[item.action]++;
  console.log(apply ? "Apply plan" : "dry-run", counts);
  for (const it of items.filter((x) => x.action !== "ok")) console.log(it.action, it.agent + "/" + it.name);
  if (counts.kept || counts.nosrc) {
    console.error("Resolve conflicts before deployment. No writes performed.");
    return apply ? 1 : 0;
  }
  if (!apply) return 0;
  for (const it of items.filter((x) => x.action === "link")) {
    const dirs = agentSkillDirs(os.homedir(), process.env, [it.agent]);
    fs.mkdirSync(dirs[it.agent], { recursive: true });
    fs.symlinkSync(it.src, it.dst, "dir");
  }
  console.log("New links:", counts.link);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  try { process.exitCode = main(process.argv.slice(2)); }
  catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
