#!/usr/bin/env node
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const repoRoot = path.resolve(__dirname, "..");
const home = fs.mkdtempSync(path.join(os.tmpdir(), "agent-harness-codex-install-"));

const skillSources = {
  "agent-config-adapter": "skills/agent-config-adapter",
  "agent-update-watcher": "skills/agent-update-watcher",
  autopilot: "skills/general/autopilot",
  "autoresearch-toolfinder": "skills/autoresearch-toolfinder",
  "code-verifier": "skills/code-verifier",
  "doc-writing": "skills/doc-writing",
  "end-of-turn-marker": "skills/end-of-turn-marker",
  "linux-freeze-triage": "skills/general/linux-freeze-triage",
  "task-orchestrator": "skills/task-orchestrator",
  "figma-authoring-constraints": "skills/figma-authoring-constraints",
  "figma-design-fetch": "skills/figma-design-fetch",
  "init-agent-config": "setup/init-agent-config",
  "init-codex-config": "skills/init-codex-config",
  "long-running-tasks": "skills/long-running-tasks",
  "memory-flywheel": "skills/memory-flywheel",
  "preview-template": "skills/preview-template",
  "privacy-redact": "skills/privacy-redact",
  "prompt-library": "skills/prompt-library",
  "research-critic": "skills/research-critic",
  "system-cleanup": "skills/system-cleanup",
  "task-relationship-analysis": "skills/task-relationship-analysis",
  "tui-installer": "skills/tui-installer",
  "verify-template": "skills/verify-template",
  "verify-visual": "skills/verify-visual",
};

const profiles = ["explorer", "mechanical", "reviewer", "worker"];
const read = (file) => fs.readFileSync(file, "utf8");

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// Exercise the CLI with a unique temporary home for every scenario. A denied
// spawn can report status 0 on Node, so also check the child error and output.
function install(root, args = [], expected = 0, { codexHome = path.join(root, ".codex"), harnessHome = root } = {}) {
  const result = spawnSync(process.execPath, [path.join(repoRoot, "scripts", "install-codex-local.js"), ...args], {
    cwd: home,
    env: {
      PATH: process.env.PATH, HOME: root, AGENT_HARNESS_HOME: harnessHome,
      CODEX_HOME: codexHome, XDG_CONFIG_HOME: path.join(root, ".config"),
      XDG_CACHE_HOME: path.join(root, ".cache"),
    },
    encoding: "utf8",
  });
  assert.ifError(result.error);
  assert.equal(result.status, expected, result.stderr || result.stdout);
  assert.ok(result.stdout || result.stderr, "missing child output");
  return result.stdout + result.stderr;
}

function real(target) {
  return fs.realpathSync(target);
}

try {
  // Missing parents must not be inspected as existing links or created on preview.
  const preview = install(home, ["--dry-run"]);
  assert.match(preview, /dry-run/);
  assert.doesNotMatch(preview, /activation complete|Admin Installed/);
  assert.deepEqual(fs.readdirSync(home), [], "dry-run must not create parents");

  // AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
  // CODEX_HOME may be a sibling of HOME. Keep links in the user namespace,
  // and put only Codex files in the chosen location, preserving local settings.
  const splitHome = path.join(home, "split-home");
  const splitCodex = path.join(home, "custom", "codex");
  fs.mkdirSync(splitHome);
  const split = { codexHome: splitCodex };
  const splitPreview = install(splitHome, ["--dry-run"], 0, split);
  assert.ok(splitPreview.includes(path.join(splitCodex, "hooks.json")));
  assert.deepEqual(fs.readdirSync(splitHome), []);
  assert.equal(fs.existsSync(path.dirname(splitCodex)), false);
  fs.mkdirSync(splitCodex, { recursive: true });
  const settings = path.join(splitCodex, "config.toml");
  const customInstructions = path.join(splitCodex, "AGENTS.md");
  fs.writeFileSync(settings, "# local settings");
  fs.writeFileSync(customInstructions, "personal instructions");
  for (let run = 0; run < 2; run++) {
    const output = install(splitHome, [], 0, split);
    assert.match(output, /skip.*AGENTS\.md/);
    assert.equal(read(settings), "# local settings");
    assert.equal(read(customInstructions), "personal instructions");
    assert.ok(fs.existsSync(path.join(splitCodex, "hooks.json")));
    assert.ok(fs.existsSync(path.join(splitCodex, "agents/harness-reviewer.toml")));
    assert.ok(fs.existsSync(path.join(splitHome, ".agents/skills/research-critic/SKILL.md")));
    assert.equal(fs.existsSync(path.join(splitHome, ".codex")), false);
    assert.equal(fs.existsSync(path.join(splitCodex, ".agents")), false);
  }

  // A misspelled preview flag or ambiguous target must never trigger installation.
  const invalidOptions = path.join(home, "invalid-options");
  fs.mkdirSync(invalidOptions);
  for (const flag of ["--dryrun", "--dry-run=false", "--links", "--forcee"]) {
    assert.match(install(invalidOptions, [flag], 1), /unknown option/i);
    assert.deepEqual(fs.readdirSync(invalidOptions), []);
  }
  assert.match(install(invalidOptions, [], 1, { codexHome: "relative-config" }), /absolute/i);
  assert.deepEqual(fs.readdirSync(invalidOptions), []);

  // Inspect components above the configured roots too. Neither a forced
  // install nor a preview can be redirected into an unrelated directory.
  const external = path.join(home, "external");
  const aliasParent = path.join(home, "linked-parent");
  fs.mkdirSync(external);
  fs.symlinkSync(external, aliasParent, "dir");
  const linkedRoot = path.join(aliasParent, "missing");
  for (const flags of [["--dry-run"], [], ["--force"]]) {
    const result = install(linkedRoot, flags, 0, { codexHome: path.join(aliasParent, "other") });
    assert.match(result, /skip.*unsafe parent/);
    assert.deepEqual(fs.readdirSync(external), []);
  }

  // When a test explicitly redirects only the harness home, an inherited
  // login home must not receive the installer's files.
  const login = path.join(home, "login");
  const stage = path.join(home, "stage");
  fs.mkdirSync(login);
  fs.mkdirSync(stage);
  assert.match(install(login, [], 0, { harnessHome: stage }), /skip.*CODEX_HOME/);
  assert.deepEqual(fs.readdirSync(login), []);
  assert.ok(fs.existsSync(path.join(stage, ".agents/skills/doc-writing/SKILL.md")));

  // AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
  // Single-channel modes do not activate the second channel or user hooks.
  const selection = path.join(home, "selection");
  fs.mkdirSync(selection);
  install(selection, ["--links-only"]);
  assert.ok(fs.existsSync(path.join(selection, ".agents/skills/doc-writing/SKILL.md")));
  assert.equal(fs.existsSync(path.join(selection, "plugins")), false);
  assert.equal(fs.existsSync(path.join(selection, ".codex")), false);
  const pluginOnly = path.join(home, "plugin-only");
  fs.mkdirSync(pluginOnly);
  const pluginOutput = install(pluginOnly, ["--plugin-only"]);
  // A fresh CLI saw an available plugin with installed=false, enabled=false.
  assert.match(pluginOutput, /registration alone does not confirm activation/i);
  assert.match(pluginOutput, /codex plugin list --available --json/);
  assert.equal(real(path.join(pluginOnly, "plugins", "agent-harness")), repoRoot);
  assert.equal(fs.existsSync(path.join(pluginOnly, ".agents/skills")), false);
  assert.equal(fs.existsSync(path.join(pluginOnly, ".codex")), false);
  const invalid = path.join(home, "invalid");
  fs.mkdirSync(invalid);
  assert.match(install(invalid, ["--links-only", "--plugin-only"], 1), /choose/i);
  assert.deepEqual(fs.readdirSync(invalid), []);

  const output = install(home);
  assert.match(output, /duplicate/i);
  for (const [name, relativeSource] of Object.entries(skillSources)) {
    const target = path.join(home, ".agents", "skills", name);
    assert.equal(real(target), path.join(repoRoot, relativeSource), `skill link ${name}`);
  }
  assert.deepEqual(fs.readdirSync(path.join(home, ".agents", "skills")).sort(), Object.keys(skillSources).sort());
  // Resolve symlinks before joining sibling references. A lexical ".." from
  // the link would point outside the package and hide a broken wrapper.
  const critic = real(path.join(home, ".agents", "skills", "research-critic"));
  assert.equal(real(path.join(critic, "../general/research-critic/SKILL.md")),
    path.join(repoRoot, "skills/general/research-critic/SKILL.md"));

  assert.equal(real(path.join(home, "plugins", "agent-harness")), repoRoot, "plugin link");
  const marketplace = JSON.parse(fs.readFileSync(path.join(home, ".agents", "plugins", "marketplace.json"), "utf8"));
  const plugin = marketplace.plugins.find((item) => item.name === "agent-harness");
  assert.equal(plugin.policy.installation, "INSTALLED_BY_DEFAULT");
  assert.match(output, /INSTALLED_BY_DEFAULT/);
  const market = path.join(home, ".agents/plugins/marketplace.json");
  const stamp = fs.statSync(market).mtimeMs;
  const again = install(home);
  assert.match(again, /symlink already correct/);
  assert.equal(fs.statSync(market).mtimeMs, stamp, "rerun must leave matching marketplace untouched");

  assert.equal(fs.readFileSync(path.join(home, ".codex", "AGENTS.md"), "utf8"), fs.readFileSync(path.join(repoRoot, "codex", "AGENTS.md"), "utf8"));
  for (const role of profiles) {
    const filename = `harness-${role}.toml`;
    assert.equal(read(path.join(home, ".codex", "agents", filename)),
      read(path.join(repoRoot, "codex", "agents", filename)), "preserve profile and permissions");
  }

  const hooks = JSON.parse(fs.readFileSync(path.join(home, ".codex", "hooks.json"), "utf8"));
  const commands = Object.values(hooks.hooks)
    .flat()
    .flatMap((entry) => entry.hooks || [])
    .map((hook) => hook.command);
  // AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
  // Capture before a Bash write and after a structured edit without disabling the Stop guard.
  for (const [event, tools] of [["PreToolUse",["Bash"]],["PostToolUse",["Bash","apply_patch","Edit","Write"]],["Stop",[""]]]) {
    const groups = (hooks.hooks[event] || []).filter(g=>g.hooks.some(h=>h.command.endsWith("/scripts/codex_review_gate.sh")));
    assert.equal(groups.length,1,"expected one review entry for "+event);
    // AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
    if (event === "PostToolUse") {
      const checks = hooks.hooks.PostToolUse[0];
      assert.ok(!new RegExp(checks.matcher).test("WriteComment"), "local checks should ignore other tools");
      assert.ok(checks.hooks.every(h => h.statusMessage.startsWith("Checking")));
    }
    for (const tool of tools) assert.ok(new RegExp(groups[0].matcher || ".*").test(tool), tool);
    if (event !== "Stop") assert.ok(!new RegExp(groups[0].matcher).test("Read"));
  }
  assert.ok(commands.length > 0);
  assert.deepEqual(commands, Object.values(JSON.parse(read(path.join(repoRoot, "hooks.json"))).hooks)
    .flat().flatMap((group) => group.hooks.map((hook) => path.resolve(repoRoot, hook.command))));
  for (const command of commands) {
    assert.ok(path.isAbsolute(command), `hook command is absolute: ${command}`);
    assert.ok(command.startsWith(repoRoot), `hook command stays in repo: ${command}`);
  }

  const globalAgentsPath = path.join(home, ".codex", "AGENTS.md");
  const sentinelPath = path.join(home, "outside-agents.md");
  const sentinelContents = "must not be overwritten\n";
  fs.rmSync(globalAgentsPath);
  fs.writeFileSync(sentinelPath, sentinelContents);
  fs.symlinkSync(sentinelPath, globalAgentsPath);

  install(home, ["--force"]);
  assert.equal(fs.readFileSync(sentinelPath, "utf8"), sentinelContents, "force install must not follow a user-file symlink");
  assert.equal(fs.lstatSync(globalAgentsPath).isSymbolicLink(), false, "force install replaces the symlink itself");
  assert.equal(fs.readFileSync(globalAgentsPath, "utf8"), fs.readFileSync(path.join(repoRoot, "codex", "AGENTS.md"), "utf8"));
  const backups = fs
    .readdirSync(path.join(home, ".codex"))
    .filter((filename) => filename.startsWith("AGENTS.md.bak."));
  assert.equal(backups.length, 1, "force install creates one user-file backup");
  assert.equal(fs.readFileSync(path.join(home, ".codex", backups[0]), "utf8"), sentinelContents);

  const danglingTarget = path.join(home, "must-not-be-created.md");
  fs.rmSync(globalAgentsPath);
  fs.symlinkSync(danglingTarget, globalAgentsPath);
  install(home, ["--force"]);
  assert.equal(fs.existsSync(danglingTarget), false, "force install must not follow a dangling user-file symlink");
  assert.equal(fs.lstatSync(globalAgentsPath).isSymbolicLink(), false, "force install replaces a dangling symlink");

  // AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
  // A dangling entry still occupies its name. Preserve every conflict,
  // including the plugin path, and do not advertise a skipped activation.
  const other = path.join(home, "conflicts");
  const target = path.join(other, ".agents/skills/agent-config-adapter");
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.symlinkSync("missing", target);
  const directory = path.join(other, ".agents/skills/doc-writing");
  fs.mkdirSync(directory);
  fs.mkdirSync(path.join(other, "plugins/agent-harness"), {recursive: true});
  fs.mkdirSync(path.join(other, ".codex"));
  for (const filename of ["AGENTS.md", "hooks.json"]) {
    fs.writeFileSync(path.join(other, ".codex", filename), "private " + filename);
  }
  const conflicts = install(other);
  assert.equal(fs.readlinkSync(target), "missing");
  assert.ok(fs.lstatSync(directory).isDirectory());
  for (const filename of ["AGENTS.md", "hooks.json"]) {
    assert.equal(read(path.join(other, ".codex", filename)), "private " + filename);
    assert.ok(conflicts.includes(filename));
  }
  assert.match(conflicts, /skip.*agent-config-adapter/);
  assert.match(conflicts, /skip.*doc-writing/);
  assert.doesNotMatch(conflicts, /activation complete|INSTALLED_BY_DEFAULT|Admin Installed/);
  assert.equal(fs.existsSync(path.join(other, ".agents/plugins/marketplace.json")), false);

  // Never traverse symlink parents, even if the final child is missing and
  // --force is set. A marketplace symlink can redirect writes independently.
  const outside = path.join(home, "outside");
  fs.mkdirSync(outside);
  for (const parent of [".agents", ".agents/skills", ".codex", ".codex/agents", "plugins", ".agents/plugins", ".agents/plugins/marketplace.json"]) {
    const area = fs.mkdtempSync(path.join(home, "redirect-"));
    const link = path.join(area, parent);
    fs.mkdirSync(path.dirname(link), { recursive: true });
    fs.symlinkSync(parent.endsWith("json") ? path.join(outside, "file") : outside, link);
    for (const args of [[], ["--force"]]) {
      assert.match(install(area, args), /skip/);
      assert.ok(fs.lstatSync(link).isSymbolicLink());
      assert.deepEqual(fs.readdirSync(outside), [], parent);
    }
  }

  // AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
  // Never open a redirected user file by default, even if it points to a
  // directory. Never rewrite a multiply linked marketplace through its alias.
  const redirected = path.join(home, "user-links");
  fs.mkdirSync(path.join(redirected, ".codex"), {recursive: true});
  const redirect = path.join(redirected, ".codex/hooks.json");
  fs.symlinkSync(outside, redirect);
  const alias = path.join(redirected, ".agents/plugins/marketplace.json");
  const original = path.join(outside, "config");
  fs.writeFileSync(original, '{"plugins":[]}');
  fs.mkdirSync(path.dirname(alias), {recursive: true});
  fs.linkSync(original, alias);
  const kept = install(redirected);
  assert.match(kept, /skip.*hooks.json/);
  assert.match(kept, /skip.*marketplace/);
  assert.equal(fs.readlinkSync(redirect), outside);
  assert.equal(read(original), '{"plugins":[]}');

  // A different marketplace policy belongs to the user. Keep it byte for byte.
  const custom = JSON.stringify({ name: "personal", plugins: [{ name: "agent-harness", policy: { installation: "AVAILABLE" } }] });
  fs.writeFileSync(market, custom);
  assert.match(install(home), /skip.*marketplace/);
  assert.equal(read(market), custom);

  // Permission errors are not absence. ELOOP also exercises the error path
  // on hosts where a privileged test process can bypass permission bits.
  const denied = path.join(home, ".agents/skills");
  if (process.getuid && process.getuid() !== 0) {
    fs.chmodSync(denied, 0);
    try {
      assert.match(install(home, ["--dry-run"], 1), /EACCES/);
    } finally {
      fs.chmodSync(denied, 0o700);
    }
  }
  const cycle = path.join(denied, "loop");
  fs.symlinkSync("loop", cycle);
  const link = path.join(denied, "autopilot");
  fs.unlinkSync(link);
  fs.symlinkSync("loop", link);
  assert.match(install(home, ["--dry-run"], 1), /ELOOP/);

  console.log(`install-codex-local: isolated ${Object.keys(skillSources).length}-skill/user-surface install PASS`);
} finally {
  fs.rmSync(home, { recursive: true, force: true });
}
