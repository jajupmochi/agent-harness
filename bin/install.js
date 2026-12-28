#!/usr/bin/env node
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// npx entry point. Only register the setup skill. Never pull into an existing checkout.
"use strict";
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const os = require("node:os");
const fs = require("node:fs");
const { checkedDir, entry, isSource, destination } = require("./native-paths.cjs");

const REPO = "https://github.com/jajupmochi/agent-harness.git";
const NAME = "init-agent-config";
const env = { ...process.env, GIT_TERMINAL_PROMPT: "0" };
for (const key of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE"]) delete env[key];

function git(...args) {
  try {
    return execFileSync("git", args, { env, stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" }).trim();
  } catch {
    throw new Error("Git clone or local repository check failed. Check Git, network and origin.");
  }
}

function main(args) {
  if (args.length > 1 || (args.length && args[0] !== "--dry-run")) {
    throw new Error("Usage: agent-harness [--dry-run]");
  }
  const preview = args.length > 0;
  const config = process.env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), ".claude");
  const skills = checkedDir(config, "skills");
  const target = path.join(config, "agent-harness");
  const src = path.join(target, "setup", NAME);
  const dst = path.join(skills, NAME);
  if (destination(src, dst) === "kept") throw new Error("Existing skill or broken link preserved.");
  if (!entry(target)) {
    if (preview) return console.log("Would clone agent-harness and link /" + NAME);
    fs.mkdirSync(config, { recursive: true });
    git("clone", "--depth", "1", "--", REPO, target);
  }

  const checkout = fs.realpathSync(target);
  const top = git("-C", target, "rev-parse", "--show-toplevel");
  const origin = git("-C", target, "config", "--local", "--get-all", "remote.origin.url");
  if (!/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)jajupmochi\/agent-harness(?:\.git)?$/.test(origin)
      || fs.realpathSync(top) !== checkout || !isSource(src, checkout)) {
    throw new Error("Unrecognized checkout or missing setup skill. Existing files preserved.");
  }
  const action = destination(src, dst);
  if (action === "kept") throw new Error("Skill path changed during installation.");
  if (preview) return console.log(action === "link" ? "Would link /" + NAME : "Already linked");
  if (action === "link") {
    fs.mkdirSync(checkedDir(config, "skills"), { recursive: true });
    fs.symlinkSync(src, dst, "dir");
  }
  console.log("Registered /" + NAME + ". Check discovery in a fresh Claude Code session.");
}

try { main(process.argv.slice(2)); }
catch (error) {
  console.error(error.code || error.message);
  process.exitCode = 1;
}
