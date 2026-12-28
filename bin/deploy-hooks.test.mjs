#!/usr/bin/env node
// Tests for deploy-hooks.mjs. Run: node bin/deploy-hooks.test.mjs
//
// This script edits ~/.claude/settings.json, so the checks that matter are the ones about restraint: it
// must not duplicate an entry, must not silently enable a hook the user never opted into, and must not
// copy dev artifacts into the live hooks directory. Every one of those was a real defect the first dry
// run exposed.
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  inventoryHooks, hookScripts, hookSnippet, mergeHooks, commandScript, REPO_ROOT,
} from "./deploy-hooks.mjs";

let n = 0;
const ok = (m) => (n++, console.log("  ok:", m));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "deployhooks-"));

// 1. The inventory is read from the manifest, and every entry exists on disk.
const hooks = inventoryHooks();
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// A broad install must never add the Claude Stop override to mandatory review setups.
assert(!hooks.includes("hooks/needs-user-stop"), "Keep needs-user-stop outside bulk deployment");
ok("the optional Stop override requires a separate, deliberate choice");
assert(hooks.length >= 5, `expected the real hook inventory, got ${hooks.length}`);
for (const rel of hooks) assert(fs.existsSync(path.join(REPO_ROOT, rel)), `${rel} exists`);
ok(`inventory: ${hooks.length} hooks, all present on disk`);

// 2. Test files are NOT deployable. Copying them puts files in the live directory that nothing runs.
const rgScripts = hookScripts("hooks/review-gate").map((f) => path.basename(f));
assert(rgScripts.includes("core.sh") && rgScripts.includes("gate.sh"), rgScripts);
assert(rgScripts.includes("blockrule.sh") && rgScripts.includes("statsbar.sh"), rgScripts);
for (const f of rgScripts) {
  assert(!f.startsWith("test_"), `a test file must not be deployable: ${f}`);
  assert(!/\.test\.(mjs|js|py)$/.test(f), `a test file must not be deployable: ${f}`);
}
assert(fs.existsSync(path.join(REPO_ROOT, "hooks/review-gate/scripts/test_core.sh")),
  "the test file exists in the repo — it is excluded from deployment, not missing");
ok(`hookScripts: ${rgScripts.length} deployable, every test_* excluded`);

// 3. commandScript pulls the script out of a command, ignoring env prefixes and interpreters. Exact
//    string matching missed a real registered ssh-guard entry because of its env prefix.
assert.strictEqual(commandScript('"$HOME/.claude/hooks/review-gate/gate.sh"'), "$HOME/.claude/hooks/review-gate/gate.sh");
assert.strictEqual(commandScript('SSH_GUARD_STATE="$HOME/x" bash "$HOME/.claude/agent-harness/hooks/ssh-guard/ssh-guard.sh"'),
  "$HOME/.claude/agent-harness/hooks/ssh-guard/ssh-guard.sh");
assert.strictEqual(commandScript('python3 "$HOME/.claude/hooks/memory-flywheel/supervise.py"'),
  "$HOME/.claude/hooks/memory-flywheel/supervise.py");
assert.strictEqual(commandScript("jq -r '.tool_input.file_path'"), "jq -r '.tool_input.file_path'");
ok("commandScript: survives env prefixes, interpreters and quoting");

// 4. A hook the user has not registered is NOT enabled by default. Deploying one hook must never turn
//    on another as a side effect.
const snippet = { hooks: { Stop: [{ hooks: [{ type: "command", command: '"$HOME/.claude/hooks/new-thing/x.sh"' }] }] } };
const settings = { hooks: {} };
const { added, skipped } = mergeHooks(settings, snippet);
assert.deepStrictEqual(added, [], "nothing enabled without --enable-new");
assert.strictEqual(skipped.length, 1, "and the skip is reported, not hidden");
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
assert.deepStrictEqual(settings, { hooks: {} }, "no empty events for skipped hooks");
ok("mergeHooks: an unregistered hook stays off unless explicitly enabled");

// 5. With enableNew it registers, and a second pass does not duplicate.
const s2 = { hooks: {} };
assert.strictEqual(mergeHooks(s2, snippet, { enableNew: true }).added.length, 1);
assert.strictEqual(s2.hooks.Stop.length, 1);
assert.strictEqual(mergeHooks(s2, snippet, { enableNew: true }).added.length, 0, "idempotent");
assert.strictEqual(s2.hooks.Stop.length, 1, "no duplicate group");
ok("mergeHooks: --enable-new registers once and is idempotent");

// 6. An already-registered command is recognised even when it carries an env prefix.
const s3 = { hooks: { PreToolUse: [{ hooks: [{ type: "command", command: 'FOO=1 bash "$HOME/h/ssh-guard.sh"' }] }] } };
const bare = { hooks: { PreToolUse: [{ hooks: [{ type: "command", command: 'bash "$HOME/h/ssh-guard.sh"' }] }] } };
assert.strictEqual(mergeHooks(s3, bare, { enableNew: true }).added.length, 0,
  "the env-prefixed entry must count as already registered");
assert.strictEqual(s3.hooks.PreToolUse.length, 1, "no duplicate registration");
ok("mergeHooks: an env-prefixed existing entry is not re-registered");

// 7. A user's hand-edited entry is preserved rather than replaced with ours.
const s4 = { hooks: { Stop: [{ hooks: [{ type: "command", command: 'MINE=1 "$HOME/.claude/hooks/review-gate/gate.sh"', timeout: 999 }] }] } };
mergeHooks(s4, { hooks: { Stop: [{ hooks: [{ type: "command", command: '"$HOME/.claude/hooks/review-gate/gate.sh"', timeout: 60 }] }] } }, { enableNew: true });
assert.strictEqual(s4.hooks.Stop.length, 1);
assert.strictEqual(s4.hooks.Stop[0].hooks[0].timeout, 999, "the user's own timeout survives");
ok("mergeHooks: a hand-edited entry is left alone, not overwritten");

// 8. A malformed snippet is reported by name rather than crashing the run.
const root = tmp();
fs.mkdirSync(path.join(root, "hooks", "bad"), { recursive: true });
fs.writeFileSync(path.join(root, "hooks", "bad", "settings.snippet.json"), "{not json");
assert.throws(() => hookSnippet("hooks/bad", root), /not valid JSON/);
fs.rmSync(root, { recursive: true, force: true });
ok("hookSnippet: a malformed snippet names the file it came from");

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Every subprocess gets a disposable HOME with no inherited Claude configuration.
// Regular files capture diagnostics even in environments that prohibit socket pairs.
const cli = path.join(path.dirname(fileURLToPath(import.meta.url)), "deploy-hooks.mjs");
const home = tmp();
const profile = path.join(home, ".claude");
const sp = path.join(profile, "settings.json");
process.on("exit", () => fs.rmSync(home, { recursive: true, force: true }));
function run(args, config, program = cli) {
  const dir = tmp();
  const files = ["out", "err"].map(name => path.join(dir, name));
  const fds = files.map(f => fs.openSync(f, "wx", 0o600));
  try {
    const env = { HOME: home, PATH: process.env.PATH };
    if (config !== undefined) env.CLAUDE_CONFIG_DIR = config;
    const child = spawnSync(process.execPath, [program, ...args], { env, stdio: ["ignore", ...fds] });
    assert.ifError(child.error);
    assert.strictEqual(child.signal, null);
    const [stdout, stderr] = files.map(f => fs.readFileSync(f, "utf8"));
    return { status: child.status, stdout, stderr };
  } finally {
    for (const fd of fds) fs.closeSync(fd);
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
function write(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
}
const settingsText = '{ "theme": "dark", "hooks": {} }\n';
write(sp, settingsText);
const dry = run([]);
assert.strictEqual(dry.status, 0, dry.stderr);
assert.match(dry.stdout, /dry-run/);
assert.strictEqual(fs.readFileSync(sp, "utf8"), settingsText);
assert.deepStrictEqual(fs.readdirSync(profile), ["settings.json"]);
ok("CLI: dry-run by default, settings.json byte-identical afterwards");

// 10. An unknown hook name is refused with the list of real ones.
const bad = run(["--hook", "nope"]);
assert.strictEqual(bad.status, 1);
assert.match(bad.stderr, /no such hook: nope/);
assert.match(bad.stderr, /review-gate/, "the error should list what does exist");
ok("CLI: an unknown --hook exits 1 and lists the real ones");

// Each case has an independent profile. Run all cases before reporting errors.
const failures = [];
function check(label, test) {
  const dir = path.join(home, "case-" + (n + failures.length));
  try {
    test(dir);
    ok(label);
  } catch (err) {
    failures.push(label + " — " + err.message.slice(0, 160));
  }
}
const enable = name => ["--apply", "--enable-new", "--hook", name];
const read = dir => JSON.parse(fs.readFileSync(path.join(dir, "settings.json"), "utf8"));
const targets = dir => Object.values(read(dir).hooks).flat().flatMap(g => g.hooks);
check("CLI rejects ambiguous writes, unknown options, bulk opt-in and incomplete selectors", () => {
  for (const args of [
    ["--apply", "--dry-run"], ["--apply", "--hook"], ["--hook", "--apply"],
    ["--apply", "--hook", ""], ["--apply", "--hooks", "review-gate"],
    ["--apply", "--enable-new"], ["--apply", "--hook", "task-ledger", "--hook", "review-gate"],
  ]) {
    assert.strictEqual(run(args).status, 1, args.join(" "));
    assert.deepStrictEqual(fs.readdirSync(profile), ["settings.json"]);
    assert.strictEqual(fs.readFileSync(sp, "utf8"), settingsText);
  }
});
check("CLI leaves unregistered hooks dormant and describes the missing opt-in", dir => {
  const result = run(["--apply", "--hook", "block-env-read"], dir);
  assert.strictEqual(result.status, 0, result.stderr);
  assert.match(result.stdout, /not registered/);
  assert.doesNotMatch(result.stdout, /everything is already|live in/);
  assert(!fs.existsSync(dir));
});
check("standalone scripts resolve to actual copies under the selected profile", dir => {
  const custom = dir + " $dir 'quoted' \"name\"";
  for (const [name, script] of [
    ["ssh-guard", "ssh-guard.sh"], ["block-env-read", "block-env.sh"], ["typecheck-on-edit", "typecheck.sh"],
  ]) {
    const dry = run(["--dry-run", "--enable-new", "--hook", name], custom);
    assert.strictEqual(dry.status, 0, dry.stderr);
    assert(!fs.existsSync(path.join(custom, "hooks", name)));
    const result = run(enable(name), custom);
    assert.strictEqual(result.status, 0, result.stderr);
    const deployed = path.join(custom, "hooks", name, script);
    assert.deepStrictEqual(fs.readdirSync(path.dirname(deployed)), [script]);
    assert.deepStrictEqual(fs.readFileSync(deployed), fs.readFileSync(path.join(REPO_ROOT, "hooks", name, script)));
    const item = targets(custom).find(h => h.command.includes(script));
    assert.strictEqual(commandScript(item.command), deployed);
    assert(!item.command.includes("$HOME/.claude"));
    assert(item.command.includes("\\$dir"));
    if (name === "ssh-guard") assert.match(item.command, /^SSH_GUARD_STATE=/);
    assert.strictEqual(run(enable(name), custom).status, 0);
  }
  assert.strictEqual(targets(custom).length, 3);
  assert.strictEqual(fs.readFileSync(sp, "utf8"), settingsText);
});
check("custom roots cannot leak review or ledger state into the default profile", dir => {
  for (const name of ["review-gate", "task-ledger"]) {
    assert.strictEqual(run(enable(name), dir).status, 1);
    assert(!fs.existsSync(dir));
  }
  assert.strictEqual(run(enable("block-env-read"), "relative-path").status, 1);
});
check("inlined hooks need no script, external skill commands require both dependencies", dir => {
  for (const name of ["jq-validate-json", "ruff-format-on-edit"]) {
    const result = run(enable(name), dir);
    assert.strictEqual(result.status, 0, result.stderr);
    assert.strictEqual(run(enable(name), dir).status, 0);
  }
  assert.strictEqual(targets(dir).length, 2);
  assert(!fs.existsSync(path.join(dir, "hooks")));
  const folder = path.join(dir, "skills/memory-flywheel/scripts");
  for (const f of ["supervise.py", "mem.py"]) {
    assert.strictEqual(run(enable("memory-supervisor"), dir).status, 1);
    assert.strictEqual(targets(dir).length, 2);
    write(path.join(folder, f), "# placeholder dependency; never executed\n");
  }
  assert.strictEqual(run(enable("memory-supervisor"), dir).status, 0);
  assert.strictEqual(commandScript(targets(dir)[2].command), path.join(folder, "supervise.py"));
});
for (const link of ["parent", "profile", "settings.json", "hooks", "hooks/block-env-read", "hooks/block-env-read/block-env.sh"]) {
  check("symlinks cannot redirect writes through " + link, dir => {
    const external = path.join(dir, "elsewhere");
    fs.mkdirSync(external, { recursive: true });
    const config = path.join(dir, "parent/profile");
    const location = link === "parent" ? path.dirname(config) : link === "profile" ? config : path.join(config, link);
    fs.mkdirSync(path.dirname(location), { recursive: true });
    fs.symlinkSync(link.endsWith(".sh") || link.endsWith(".json") ? path.join(external, "dangling") : external, location);
    assert.strictEqual(run(enable("block-env-read"), config).status, 1);
    assert.deepStrictEqual(fs.readdirSync(external), []);
    assert(fs.lstatSync(location).isSymbolicLink());
    assert(!fs.existsSync(path.join(config, "settings.json")));
  });
}
check("preflight preserves a custom payload before any other copy or registration", () => {
  const file = path.join(profile, "hooks/review-gate/track.sh");
  write(file, "user code\n");
  const result = run(enable("review-gate"));
  assert.strictEqual(result.status, 1);
  assert.strictEqual(fs.readFileSync(file, "utf8"), "user code\n");
  assert.deepStrictEqual(fs.readdirSync(path.dirname(file)), ["track.sh"]);
  assert.strictEqual(fs.readFileSync(sp, "utf8"), settingsText);
});
check("same script, custom timeout and prefix keep their settings and repair missing files", dir => {
  const file = path.join(dir, "hooks/block-env-read/block-env.sh");
  const entry = {type:"command", command:'APP=1 bash "' + file + '"', timeout:75};
  const original = JSON.stringify({hooks:{PreToolUse:[{matcher:"Read",hooks:[entry]}]}});
  write(path.join(dir, "settings.json"), original);
  const result = run(["--apply", "--hook", "block-env-read"], dir);
  assert.strictEqual(result.status, 0, result.stderr);
  assert(fs.existsSync(file));
  assert.strictEqual(run(enable("block-env-read"), dir).status, 0);
  assert.strictEqual(fs.readFileSync(path.join(dir, "settings.json"), "utf8"), original);
  assert.deepStrictEqual(fs.readdirSync(dir).sort(), ["hooks", "settings.json"]);
});
check("default profile preserves unrelated settings and backs up only an actual change", () => {
  const result = run(enable("task-ledger"));
  assert.strictEqual(result.status, 0, result.stderr);
  assert.strictEqual(read(profile).theme, "dark");
  assert.strictEqual(targets(profile).length, 2);
  for (const h of targets(profile)) {
    const file = commandScript(h.command).replace("$HOME", home);
    fs.accessSync(file, fs.constants.X_OK);
    assert(file.startsWith(path.join(profile, "hooks/task-ledger/")));
  }
  assert.strictEqual(run(enable("task-ledger")).status, 0);
  const backups = fs.readdirSync(profile).filter(f => f.startsWith("settings.json.bak-"));
  assert.strictEqual(backups.length, 1);
  assert.strictEqual(fs.readFileSync(path.join(profile, backups[0]), "utf8"), settingsText);
});
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
check("a checkout command keeps its prefix, matcher and location without double firing", () => {
  const command = 'SSH_GUARD_STATE="elsewhere" bash "$HOME/.claude/agent-harness/hooks/ssh-guard/ssh-guard.sh"';
  const source = JSON.stringify({hooks:{PreToolUse:[{matcher:"Bash",hooks:[{type:"command", command}]}]}});
  write(sp, source);
  const result = run(enable("ssh-guard"));
  assert.strictEqual(result.status, 0, result.stderr);
  assert.match(result.stdout, /checkout/);
  assert.strictEqual(fs.readFileSync(sp, "utf8"), source);
  assert(!fs.existsSync(path.join(profile, "hooks/ssh-guard")));
});
check("duplicate snippet groups register once per event", () => {
  const group = snippet.hooks.Stop[0];
  const result = mergeHooks({}, {hooks:{Stop:[group, group], SessionStart:[group]}}, {enableNew:true});
  assert.strictEqual(result.added.length, 2);
});
check("malformed settings are refused before copies without printing their payload", dir => {
  for (const value of ['{"placeholder_123"', '{"hooks":[]}', '{"hooks":{"Stop":[null]}}']) {
    write(path.join(dir, "settings.json"), value);
    const result = run(enable("block-env-read"), dir);
    assert.strictEqual(result.status, 1);
    assert.doesNotMatch(result.stderr, /placeholder_123/);
    assert.deepStrictEqual(fs.readdirSync(dir), ["settings.json"]);
  }
});
check("an incomplete checkout cannot register a missing standalone script", dir => {
  const program = path.join(dir, "bin/deploy-hooks.mjs");
  write(program, fs.readFileSync(cli));
  write(path.join(dir, "adapters/manifest.source.json"), JSON.stringify({inventory:{hooks:["hooks/block-env-read"]}}));
  write(path.join(dir, "hooks/block-env-read/settings.snippet.json"), JSON.stringify(hookSnippet("hooks/block-env-read")));
  const config = path.join(dir, "claude");
  const result = run(enable("block-env-read"), config, program);
  assert.strictEqual(result.status, 1);
  assert.match(result.stderr, /no matching script/);
  assert(!fs.existsSync(config));
});
assert.deepStrictEqual(failures, []);
console.log(`\ndeploy-hooks.mjs: all ${n} tests PASS`);
