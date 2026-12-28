#!/usr/bin/env node
/**
 * Local Codex activator for agent-harness.
 *
 * - Symlinks the registered Codex user skills into ~/.agents/skills.
 * - Symlinks this repository into ~/plugins/agent-harness.
 * - Creates or updates ~/.agents/plugins/marketplace.json.
 * - Registers INSTALLED_BY_DEFAULT without assuming the plugin is active.
 * - Installs user AGENTS.md, hooks, and profiles under CODEX_HOME (default ~/.codex).
 *
 * Use --dry-run to preview. --links-only and --plugin-only isolate discovery
 * without copying user instructions, hooks or agent profiles.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");

const repoRoot = path.resolve(__dirname, "..");
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
const flags = new Set(process.argv.slice(2));
for (const flag of flags) {
  if (!["--dry-run", "--force", "--links-only", "--plugin-only"].includes(flag)) {
    throw new Error(`Unknown option: ${flag}. No files written.`);
  }
}
const dryRun = flags.has("--dry-run");
const force = flags.has("--force");
const loginHome = path.resolve(os.homedir());
const home = installRoot(process.env.AGENT_HARNESS_HOME || loginHome, "AGENT_HARNESS_HOME");
const codexHome = installRoot(process.env.CODEX_HOME || path.join(home, ".codex"), "CODEX_HOME");

function installRoot(value, name) {
  if (!path.isAbsolute(value) || path.resolve(value) === path.parse(value).root) {
    throw new Error(`${name} must be an absolute non-root directory.`);
  }
  return path.resolve(value);
}

function contains(root, target) {
  const relative = path.relative(root, target);
  return relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative);
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
const skillPaths = require("../adapters/lib/codex-skills.cjs");
const skillLinks = skillPaths(require("../adapters/manifest.source.json"), "user");
let skipped = 0;

const customAgentFiles = [
  "harness-explorer.toml",
  "harness-mechanical.toml",
  "harness-reviewer.toml",
  "harness-worker.toml",
];

const agentsSkillsDir = path.join(home, ".agents", "skills");
const personalPluginsDir = path.join(home, "plugins");
const pluginLink = path.join(personalPluginsDir, "agent-harness");
const marketplaceDir = path.join(home, ".agents", "plugins");
const marketplacePath = path.join(marketplaceDir, "marketplace.json");
const codexAgentsDir = path.join(codexHome, "agents");
const globalAgentsPath = path.join(codexHome, "AGENTS.md");
const globalHooksPath = path.join(codexHome, "hooks.json");

function log(message) {
  console.log(`${dryRun ? "[dry-run] " : ""}${message}`);
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
function skip(message) {
  skipped++;
  log(`skip ${message}`);
  return false;
}

// Check each existing component *before* mkdir, including the parent of a
// missing leaf. A redirected ancestor could otherwise write outside the home.
function ensureDir(dir) {
  let current = path.parse(dir).root;
  for (const part of path.relative(current, dir).split(path.sep)) {
    current = path.join(current, part);
    if (pathEntryExists(current)) {
      if (!fs.lstatSync(current).isDirectory()) return skip(`unsafe parent: ${current}`);
    } else if (dryRun) {
      log(`mkdir ${current}`);
    } else {
      fs.mkdirSync(current);
    }
  }
  return true;
}

function pathEntryExists(target) {
  try {
    fs.lstatSync(target);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
function symlinkDir(source, target) {
  if (!fs.statSync(source).isDirectory()) throw new Error(`Invalid source: ${source}`);
  if (pathEntryExists(target)) {
    const stat = fs.lstatSync(target);
    if (stat.isSymbolicLink()) {
      try {
        if (fs.realpathSync(target) === fs.realpathSync(source)) {
          log(`symlink already correct: ${target} -> ${source}`);
          return true;
        }
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        // The link itself exists. Its missing destination is a conflict.
      }
    }
    // AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
    // --force can retarget a link. It never deletes a regular file, device or directory.
    if (!force || !stat.isSymbolicLink()) return skip(`existing different path: ${target}`);
    log(`remove ${target}`);
    if (!dryRun) fs.unlinkSync(target);
  }
  log(`ln -s ${source} ${target}`);
  if (!dryRun) fs.symlinkSync(source, target, "dir");
  return true;
}

function writeUserFile(target, contents) {
  // AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
  if (!ensureDir(path.dirname(target))) return;
  if (pathEntryExists(target)) {
    const targetStat = fs.lstatSync(target);
    if (!targetStat.isFile() && !targetStat.isSymbolicLink()) return skip(`non-file: ${target}`);
    if (targetStat.isSymbolicLink() && !force) return skip(`user-file symlink: ${target}`);
    if (targetStat.nlink > 1) return skip(`multiply linked user file: ${target}`);
    let current;
    try {
      if (targetStat.isSymbolicLink() && !fs.statSync(target).isFile()) {
        return skip(`non-file destination: ${target}`);
      }
      current = fs.readFileSync(target, "utf8");
    } catch (error) {
      if (!(targetStat.isSymbolicLink() && error.code === "ENOENT")) {
        throw error;
      }
    }
    if (current === contents) {
      log(`file already correct: ${target}`);
      return;
    }
    if (!force) {
      return skip(`existing different file: ${target} (review before replacing)`);
    }
    // AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
    // Replacing a multi-purpose hook file could silently deactivate other guards.
    if (target === globalHooksPath && current !== undefined && !ownsHookCommands(current, contents)) {
      return skip("custom or invalid hooks require manual merge: " + target);
    }
    if (current !== undefined) {
      const stamp = new Date().toISOString().replace(/[-:.TZ]/g, "");
      const backup = `${target}.bak.${stamp}`;
      log(`backup ${target} -> ${backup}`);
      if (!dryRun) {
        fs.copyFileSync(target, backup, fs.constants.COPYFILE_EXCL);
      }
    } else {
      log(`dangling user-file symlink has no readable contents to back up: ${target}`);
    }
    if (targetStat.isSymbolicLink()) {
      log(`replace user-file symlink: ${target}`);
      if (!dryRun) {
        fs.rmSync(target, { force: true });
      }
    }
  }
  log(`write ${target}`);
  if (!dryRun) {
    fs.writeFileSync(target, contents);
  }
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// The host passes commands to a shell. Leave ordinary paths byte-identical
// so an existing reviewed hook does not acquire a new identity on reinstall.
function hookCommand(script) {
  if (/^[A-Za-z0-9_@%+=:,./-]+$/.test(script)) return script;
  return "'" + script.replaceAll("'", "'\\''") + "'";
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Accept only command handlers from this installation, including the older
// unquoted spelling. Do not parse or run user shell strings to determine ownership.
function ownsHookCommands(current, rendered) {
  let data;
  try {
    data = JSON.parse(current);
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }
  if (!data?.hooks || typeof data.hooks !== "object" || Array.isArray(data.hooks) ||
      Object.keys(data).some(key => key !== "hooks")) return false;
  const installed = JSON.parse(rendered).hooks;
  // Compare whole event groups. Known scripts with a narrower matcher,
  // custom timeout, or additional properties are user-managed too.
  const { isDeepStrictEqual } = require("node:util");
  return Object.entries(data.hooks).every(([event, groups]) => {
    if (!Array.isArray(groups) || !Array.isArray(installed[event])) return false;
    const remaining = installed[event].slice();
    return groups.every(group => {
      const index = remaining.findIndex(expected => {
        if (isDeepStrictEqual(group, expected)) return true;
        if (!Array.isArray(group?.hooks)) return false;
        const normalized = group.hooks.map(hook =>
          typeof hook?.command === "string" && path.isAbsolute(hook.command)
            ? { ...hook, command: hookCommand(hook.command) } : hook);
        return isDeepStrictEqual({ ...group, hooks: normalized }, expected);
      });
      if (index === -1) return false;
      remaining.splice(index, 1);
      return true;
    });
  });
}

function renderUserHooks() {
  const hooks = JSON.parse(fs.readFileSync(path.join(repoRoot, "hooks.json"), "utf8"));
  for (const groups of Object.values(hooks.hooks || {})) {
    for (const group of groups) {
      for (const hook of group.hooks || []) {
        if (typeof hook.command === "string" && hook.command.startsWith("./")) {
          hook.command = hookCommand(path.resolve(repoRoot, hook.command));
        }
      }
    }
  }
  return `${JSON.stringify(hooks, null, 2)}\n`;
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
function installUserSurfaces() {
  // With an explicit staging root, an inherited CODEX_HOME inside the login
  // home could otherwise modify the real account during a test install.
  if (home !== loginHome && contains(loginHome, codexHome) && !contains(home, codexHome)) {
    return skip("CODEX_HOME points back to the login home while AGENT_HARNESS_HOME is redirected");
  }
  writeUserFile(globalAgentsPath, fs.readFileSync(path.join(repoRoot, "codex", "AGENTS.md"), "utf8"));
  writeUserFile(globalHooksPath, renderUserHooks());
  for (const filename of customAgentFiles) {
    writeUserFile(
      path.join(codexAgentsDir, filename),
      fs.readFileSync(path.join(repoRoot, "codex", "agents", filename), "utf8"),
    );
  }
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
function upsertMarketplace() {
  if (!ensureDir(marketplaceDir)) return;
  const existing = pathEntryExists(marketplacePath);
  const stat = existing && fs.lstatSync(marketplacePath);
  if (stat && (!stat.isFile() || stat.nlink > 1)) {
    return skip(`unsafe marketplace entry: ${marketplacePath}`);
  }
  const marketplace = existing
    ? JSON.parse(fs.readFileSync(marketplacePath, "utf8"))
    : { name: "personal", interface: { displayName: "Personal" }, plugins: [] };
  if (!Array.isArray(marketplace?.plugins)) return skip(`invalid marketplace: ${marketplacePath}`);

  const entry = {
    name: "agent-harness",
    source: {
      source: "local",
      path: "./plugins/agent-harness",
    },
    policy: {
      installation: "INSTALLED_BY_DEFAULT",
      authentication: "ON_INSTALL",
    },
    category: "Productivity",
  };

  const current = marketplace.plugins.find((plugin) => plugin?.name === entry.name);
  if (current) {
    if (current.source?.source === entry.source.source && current.source.path === entry.source.path &&
        current.policy?.installation === entry.policy.installation) {
      log(`marketplace already configured: ${marketplacePath}`);
      return;
    }
    return skip(`different marketplace configuration: ${marketplacePath}`);
  }
  marketplace.plugins.push(entry);
  log(`write ${marketplacePath} (agent-harness policy: ${entry.policy.installation})`);
  if (!dryRun) {
    fs.writeFileSync(marketplacePath, `${JSON.stringify(marketplace, null, 2)}\n`,
      { flag: existing ? "w" : "wx" });
  }
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
function main() {
  const linksOnly = flags.has("--links-only");
  const pluginOnly = flags.has("--plugin-only");
  if (linksOnly && pluginOnly) throw new Error("Choose --links-only or --plugin-only.");
  log(`Codex local setup from ${repoRoot}`);
  if (!pluginOnly && ensureDir(agentsSkillsDir)) {
    for (const source of skillLinks) {
      symlinkDir(path.join(repoRoot, source), path.join(agentsSkillsDir, path.basename(source)));
    }
  }

  if (!linksOnly) {
    if (ensureDir(personalPluginsDir) && symlinkDir(repoRoot, pluginLink)) {
      upsertMarketplace();
    } else {
      log("Marketplace unchanged because the plugin path is unavailable.");
    }
  }
  if (!pluginOnly && !linksOnly) {
    installUserSurfaces();
    log("Both channels can expose duplicate names. Select by path or use --links-only or --plugin-only on a fresh home.");
  }

  if (skipped) log(`Partial setup: ${skipped} skipped. Review conflicts above.`);
  if (dryRun) return log("Preview only. No files written.");
  if (!linksOnly) {
    log("Marketplace registration alone does not confirm activation. Check codex plugin list --available --json.");
    log("To install a listed plugin, use codex plugin add with its exact pluginId after reviewing the source.");
  }
  log("Start a new Codex task and check /skills and /hooks before relying on discovery.");
}

main();
