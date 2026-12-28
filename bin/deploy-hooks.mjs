#!/usr/bin/env node
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Plan a Claude hook installation. The default mode never writes. See hooks/README.md.
//   node bin/deploy-hooks.mjs --hook review-gate --enable-new
//   node bin/deploy-hooks.mjs --hook review-gate --enable-new --apply
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_PROFILE = path.join(os.homedir(), ".claude");
const record = x => x !== null && typeof x === "object" && !Array.isArray(x);

export function inventoryHooks(repoRoot = REPO_ROOT) {
  const manifest = JSON.parse(fs.readFileSync(path.join(repoRoot, "adapters/manifest.source.json"), "utf8"));
  const hooks = manifest.inventory?.hooks;
  if (!Array.isArray(hooks) || !hooks.length || hooks.some(rel => !/^hooks\/[a-z0-9-]+$/.test(rel))) {
    throw new Error("invalid hook inventory");
  }
  return hooks;
}

/** Some recipes keep one script beside the snippet. Others ship helpers in scripts/. */
export function hookScripts(rel, repoRoot = REPO_ROOT) {
  const root = path.join(repoRoot, rel);
  const scripts = path.join(root, "scripts");
  const dir = fs.existsSync(scripts) ? scripts : root;
  return fs.readdirSync(dir)
    .filter(f => /\.(sh|py|mjs|js)$/.test(f) && !/^test_|\.test\.|^verify\./.test(f))
    .map(f => path.join(dir, f));
}

export function hookSnippet(rel, repoRoot = REPO_ROOT) {
  const file = path.join(repoRoot, rel, "settings.snippet.json");
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    throw new Error(rel + "/settings.snippet.json is not valid JSON");
  }
}

/** Recognize the simple script invocations used here without executing shell input. */
export function commandScript(command) {
  const text = String(command ?? "").trim();
  const m = text.match(/(?:^|\s)(?:"((?:[^"\\]|\\.)+\/[^"/]+\.(?:sh|py|mjs|js))"|'([^']+\/[^'/]+\.(?:sh|py|mjs|js))'|([^\s"']*\/[^\s/"']+\.(?:sh|py|mjs|js)))(?=\s|$)/);
  return m ? (m[1]?.replace(/\\(["\\$`])/g, "$1") ?? m[2] ?? m[3]) : text;
}

function commandKey(command, profile) {
  const script = commandScript(command);
  if (script.startsWith("/")) return script;
  return script.replace(/^(?:\$HOME|\$\{HOME\}|~)(?=\/)/, () => os.homedir())
    .replace(/^(?:\$CLAUDE_CONFIG_DIR|\$\{CLAUDE_CONFIG_DIR\})(?=\/)/, () => profile);
}

// Keep the user's matcher, timeout and command exactly as registered. An older
// checkout-based command remains user-managed and must not fire a second time.
export function mergeHooks(settings, snippet, { enableNew = false, profile = DEFAULT_PROFILE } = {}) {
  const added = [], skipped = [], existing = [], external = [];
  for (const [event, groups] of Object.entries(snippet.hooks)) {
    const entries = settings.hooks?.[event] ?? [];
    const seen = new Set(entries.flatMap(g => g.hooks.filter(h => typeof h.command === "string")
      .map(h => commandKey(h.command, profile))));
    for (const group of groups) {
      const fresh = [];
      for (const h of group.hooks) {
        const key = commandKey(h.command, profile);
        const id = event + ": " + h.command;
        const legacy = key.replace(profile + "/hooks/", () => profile + "/agent-harness/hooks/");
        if (seen.has(key)) existing.push(id);
        else if (seen.has(legacy)) external.push(id);
        else if (!enableNew) skipped.push(id);
        else {
          seen.add(key);
          fresh.push(h);
          added.push(id);
        }
      }
      if (fresh.length) {
        settings.hooks ??= {};
        settings.hooks[event] ??= entries;
        entries.push({ ...group, hooks: fresh });
      }
    }
  }
  return { added, skipped, existing, external };
}

/** Only rewrite command paths, never descriptions, matchers or arbitrary JSON. */
export function resolveCommands(snippet, hookName, profile = DEFAULT_PROFILE) {
  const resolved = structuredClone(snippet);
  const prefix = profile === DEFAULT_PROFILE ? "$HOME/.claude" : profile.replace(/["\\$`]/g, "\\$&");
  for (const groups of Object.values(resolved.hooks)) {
    for (const group of groups) {
      for (const h of group.hooks) {
        h.command = h.command
          .replace("$HOME/.claude/agent-harness/hooks/" + hookName + "/", () => "$HOME/.claude/hooks/" + hookName + "/")
          .replace('"$HOME/.claude/', () => '"' + prefix + "/");
        if (hookName === "ssh-guard" && profile !== DEFAULT_PROFILE) {
          h.command = 'SSH_GUARD_STATE="' + prefix + '/hooks/ssh-guard/.state" ' + h.command;
        }
      }
    }
  }
  return resolved;
}

function options(argv) {
  const { values, tokens } = parseArgs({ args: argv, tokens: true, options: {
    hook: { type: "string" }, apply: { type: "boolean" },
    "dry-run": { type: "boolean" }, "enable-new": { type: "boolean" },
  } });
  if (tokens.some(t => t.kind !== "option") || tokens.length !== Object.keys(values).length ||
      (values.apply && values["dry-run"]) || ("hook" in values && !values.hook)) {
    throw new Error("use a single --hook NAME and either --apply or --dry-run");
  }
  if (values["enable-new"] && !values.hook) throw new Error("--enable-new requires --hook NAME");
  return { only: values.hook, apply: values.apply, enableNew: values["enable-new"] };
}

// Reject dangling links, parent redirects, hard-linked files and non-regular targets
// before any copy. Do not follow a linked profile even just to read settings.
function inspect(target, directory = false) {
  for (let p = target; ; p = path.dirname(p)) {
    const s = fs.lstatSync(p, { throwIfNoEntry: false });
    if (s && (p !== target || directory ? !s.isDirectory() : !s.isFile() || s.nlink !== 1)) {
      throw new Error("unsafe hook deployment path (link or unexpected file type): " + p);
    }
    if (p === path.dirname(p)) break;
  }
  return fs.existsSync(target);
}

function validate(data, source, required = false) {
  const fail = () => { throw new Error("invalid hooks in " + source); };
  if (!record(data)) fail();
  if (!required && !("hooks" in data)) return;
  if (!record(data.hooks) || (required && !Object.keys(data.hooks).length)) fail();
  for (const [event, groups] of Object.entries(data.hooks)) {
    if (!/^[A-Z]\w*$/.test(event) || !Array.isArray(groups) || (required && !groups.length)) fail();
    for (const g of groups) {
      if (!Array.isArray(g?.hooks) || (required && !g.hooks.length)) fail();
      for (const h of g.hooks) {
        if (!record(h) || (required && (h.type !== "command" || typeof h.command !== "string" || !h.command.trim()))) fail();
      }
    }
  }
}

function planHook(rel, profile, settings, enableNew, copies) {
  const name = path.basename(rel);
  const raw = hookSnippet(rel);
  validate(raw, rel + "/settings.snippet.json", true);
  const snippet = resolveCommands(raw, name, profile);
  const { added, skipped, existing, external } = mergeHooks(settings, snippet, { enableNew, profile });
  if (skipped.length) console.log(name + ": " + skipped.length + " not registered (opt in with --hook " + name + " --enable-new)");
  if (external.length) console.log(name + ": kept existing checkout command, verify that target separately");
  if (!added.length && !existing.length) return 0;
  if (profile !== DEFAULT_PROFILE && ["review-gate", "task-ledger"].includes(name)) {
    throw new Error(name + " still reads default-profile state; refusing custom CLAUDE_CONFIG_DIR");
  }
  const scripts = hookScripts(rel);
  const dest = path.join(profile, "hooks", name);
  if (name === "memory-supervisor") {
    // This is a separate skill, often a directory symlink. We never write through it.
    for (const file of ["supervise.py", "mem.py"]) {
      const dep = path.join(profile, "skills/memory-flywheel/scripts", file);
      if (!fs.statSync(dep, { throwIfNoEntry: false })?.isFile()) {
        throw new Error(name + " requires the installed memory-flywheel skill (" + file + ")");
      }
    }
  } else if (!["jq-validate-json", "ruff-format-on-edit"].includes(name)) {
    for (const groups of Object.values(snippet.hooks)) {
      for (const h of groups.flatMap(g => g.hooks)) {
        const target = commandKey(h.command, profile);
        if (!scripts.some(src => path.join(dest, path.basename(src)) === target)) {
          throw new Error(name + " has no matching script for its command");
        }
      }
    }
    if (name === "ssh-guard" && profile !== DEFAULT_PROFILE) inspect(path.join(dest, ".state"), true);
    for (const src of scripts) {
      const file = path.basename(src);
      const target = path.join(dest, file);
      if (!fs.lstatSync(src).isFile()) throw new Error("invalid source script: " + file);
      if (inspect(target)) {
        if (!fs.readFileSync(src).equals(fs.readFileSync(target))) {
          throw new Error("refusing to replace existing script: " + target);
        }
        if (file.endsWith(".sh") && ["review-gate", "task-ledger"].includes(name)) {
          fs.accessSync(target, fs.constants.X_OK);
        }
      } else copies.push({ src, target });
    }
  }
  if (existing.length) console.log(name + ": " + existing.length + " existing registration(s) preserved");
  if (added.length) console.log(name + ": register " + added.length + " new command(s)");
  return added.length;
}

function writeSettings(file, before, settings) {
  const text = JSON.stringify(settings, null, 2) + "\n";
  const dir = path.dirname(file);
  inspect(dir, true);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (before === null) {
    fs.writeFileSync(file, text, { flag: "wx", mode: 0o600 });
    return;
  }
  const tmp = fs.mkdtempSync(path.join(dir, ".deploy-hooks-"));
  const staged = path.join(tmp, "settings.json");
  try {
    fs.writeFileSync(staged, text, { flag: "wx", mode: 0o600 });
    if (!inspect(file) || fs.readFileSync(file, "utf8") !== before) throw new Error("settings changed during planning");
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    fs.writeFileSync(file + ".bak-" + stamp, before, { flag: "wx", mode: 0o600 });
    fs.renameSync(staged, file);
  } finally {
    fs.rmSync(staged, { force: true });
    fs.rmdirSync(tmp);
  }
}

function main() {
  const { only, apply, enableNew } = options(process.argv.slice(2));
  const root = process.env.CLAUDE_CONFIG_DIR ?? DEFAULT_PROFILE;
  if (!path.isAbsolute(root) || /[\x00-\x1f]/.test(root) || root.split(path.sep).includes("..") ||
      path.resolve(root) === path.parse(root).root) {
    throw new Error("CLAUDE_CONFIG_DIR must be an absolute profile directory");
  }
  const profile = path.resolve(root);
  const all = inventoryHooks();
  const rels = all.filter(rel => !only || path.basename(rel) === only);
  if (!rels.length) throw new Error("no such hook: " + only + " (have: " + all.map(r => path.basename(r)).join(", ") + ")");
  const file = path.join(profile, "settings.json");
  const before = inspect(file) ? fs.readFileSync(file, "utf8") : null;
  let settings;
  try { settings = JSON.parse(before ?? "{}"); }
  catch { throw new Error("settings.json is not valid JSON"); }
  validate(settings, "settings.json");
  console.log("agent-harness hook deploy (" + (apply ? "APPLY" : "dry-run") + ")");
  const copies = [];
  let registrations = 0;
  for (const rel of rels) registrations += planHook(rel, profile, settings, enableNew, copies);
  for (const { target } of copies) console.log("copy " + target);
  if (!copies.length && !registrations) return console.log("No changes planned.");
  if (!apply) return console.log("Preview only. Repeat with --apply to write these changes.");
  for (const { src, target } of copies) {
    inspect(target);
    fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
    fs.copyFileSync(src, target, fs.constants.COPYFILE_EXCL);
    fs.chmodSync(target, 0o700);
  }
  if (registrations) writeSettings(file, before, settings);
  console.log(copies.length + " file(s) copied, " + registrations + " command(s) registered. Verify in Claude Code.");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try { main(); }
  catch (err) { console.error(err.message); process.exitCode = 1; }
}
