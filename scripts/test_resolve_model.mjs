#!/usr/bin/env node
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// Run node scripts/test_resolve_model.mjs. All named models below are synthetic.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { resolveModel, resolveEffort } from "./resolve_model.mjs";
import { render } from "../adapters/opencode.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const read = (file) => readFileSync(join(root, file), "utf8");
const config = JSON.parse(read("adapters/models.config.json"));
const local = structuredClone(config);
local.agents.codex.mid = { provider: "local", model: "basic", effort: "low" };
const catalog = {
  agent: "codex", provider: "local", inherit: true, currentModel: "selected",
  models: { selected: ["medium"], basic: ["low"], other: [] },
};
const forced = { ...catalog, inherit: false };
function cli(...args) {
  const result = spawnSync(process.execPath, [join(root, "scripts/resolve_model.mjs"), ...args],
                           { encoding: "utf8" });
  assert.ifError(result.error);
  return result;
}

test("every host, tier and task leaves both fields unset by default", () => {
  for (const agent of ["codex", "claude", "opencode"]) {
    for (const key of [...config.tiers, ...Object.keys(config.task_tier)]) {
      assert.equal(resolveModel(config, agent, key), null, agent + "/" + key);
      assert.equal(resolveEffort(config, agent, key), null);
    }
  }
});

test("a verified explicit choice wins over inheritance and the configured fallback", () => {
  for (const capabilities of [catalog, forced]) {
    const opts = { capabilities, model: "selected", effort: "medium" };
    assert.equal(resolveModel(local, "codex", "implement", opts), "selected");
    assert.equal(resolveEffort(local, "codex", "implement", opts), "medium");
    assert.equal(resolveEffort(local, "codex", "mid", { capabilities, model: "other" }), null);
  }
});

test("effort alone follows the current model and must be supported", () => {
  const opts = { capabilities: catalog, effort: "medium" };
  assert.equal(resolveModel(local, "codex", "mid", opts), null);
  assert.equal(resolveEffort(local, "codex", "mid", opts), "medium");
  assert.throws(() => resolveEffort(local, "codex", "mid", { ...opts, effort: "low" }), /effort/);
});

test("use compatibility mapping only when this host cannot inherit", () => {
  assert.equal(resolveModel(local, "codex", "mid", { capabilities: catalog }), null);
  assert.equal(resolveModel(local, "codex", "verify", { capabilities: forced }), "basic");
  assert.equal(resolveEffort(local, "codex", "mid", { capabilities: forced }), "low");
  assert.throws(() => resolveModel(local, "codex", "research", { capabilities: forced }), /compatibility/);
});

test("never substitute unavailable models or unsupported effort levels", () => {
  const run = (opts) => resolveModel(local, "codex", "mid", opts);
  assert.throws(() => run({ model: "selected" }), /capabilities/);
  assert.throws(() => run({ capabilities: forced, model: "missing" }), /unavailable/);
  assert.throws(() => run({ capabilities: catalog, model: "other", effort: "medium" }), /effort/);
  assert.throws(() => run({ capabilities: { ...forced, models: {} } }), /unavailable/);
  assert.throws(() => run({ capabilities: { ...forced, models: { basic: [] } } }), /effort/);
  assert.throws(() => run({ capabilities: { ...catalog, currentModel: "missing" } }), /unavailable/);
});

test("reject mismatched providers, host inventories and malformed explicit flags", () => {
  const run = (opts) => resolveModel(local, "codex", "mid", opts);
  assert.throws(() => run({ capabilities: { ...forced, provider: "external" } }), /provider/);
  assert.throws(() => run({ capabilities: { ...catalog, agent: "claude" } }), /agent/);
  assert.throws(() => run({ capabilities: { ...forced, inherit: "false" } }), /inherit/);
  assert.throws(() => run({ capabilities: catalog, model: "" }), /model/);
  assert.throws(() => run({ capabilities: catalog, effort: "" }), /effort/);
  const oc = { ...catalog, agent: "opencode", models: { "remote/foo": [], "local/foo": [] } };
  assert.throws(() => resolveModel(config, "opencode", "high", {
    capabilities: oc, model: "remote/foo",
  }), /provider/);
  assert.equal(resolveModel(config, "opencode", "high", {
    capabilities: oc, model: "local/foo",
  }), "local/foo");
});

test("unknown agents, tiers and prototype keys cannot become choices", () => {
  for (const key of ["bogus", "__proto__", "constructor", "toString"]) {
    assert.throws(() => resolveModel(config, key, "high"), /unknown agent/);
    assert.throws(() => resolveModel(config, "claude", key), /unknown tier/);
    assert.throws(() => resolveModel(config, "codex", "mid", {
      capabilities: catalog, model: key,
    }), /unavailable/);
  }
});

test("the CLI distinguishes inherited fields, explicit overrides and rejected requests", () => {
  const temp = mkdtempSync(join(tmpdir(), "routes-"));
  try {
    const file = join(temp, "catalog.json");
    const map = join(temp, "map.json");
    writeFileSync(file, JSON.stringify(forced));
    writeFileSync(map, JSON.stringify(local));
    for (const flags of [[], ["--effort"]]) {
      const inherited = cli("claude", "research", ...flags);
      assert.equal(inherited.status, 0, inherited.stderr);
      assert.equal(inherited.stdout, "\n");
    }
    const args = ["codex", "implement", "--capabilities", file, "--config", map];
    const chosen = cli(...args, "--model", "selected", "--set-effort", "medium", "--json");
    assert.equal(chosen.status, 0, chosen.stderr);
    assert.deepEqual(JSON.parse(chosen.stdout), { source: "explicit", model: "selected", effort: "medium" });
    const fallback = cli(...args);
    assert.equal(fallback.status, 0, fallback.stderr);
    assert.equal(fallback.stdout, "basic\n");
    for (const invalid of [["--bad"], ["extra"], ["--model"], ["--model", "missing"],
                           ["--set-effort", "max"], ["--model", "other", "--model", "basic"]]) {
      const result = cli(...args, ...invalid);
      assert.equal(result.status, 1, invalid.join(" "));
      assert.equal(result.stdout, "");
      assert.match(result.stderr, /\S/);
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test("Codex examples and profiles defer to the parent sandbox and host model", () => {
  for (const file of ["config.toml.example", ...["reviewer", "worker", "explorer", "mechanical"]
    .map(role => "agents/harness-" + role + ".toml")]) {
    assert.doesNotMatch(read("codex/" + file),
      /^\s*(?:sandbox_mode|model|model_reasoning_effort|model_provider|multi_agent|max_threads|max_depth)\s*=/m, file);
  }
  const role = read("codex/agents/harness-reviewer.toml");
  assert.match(role, /Do not edit/);
  assert.match(role, /parent/i);
});

test("regenerating OpenCode cannot pin a provider, even with a local model map", () => {
  const source = JSON.parse(read("adapters/manifest.source.json"));
  const output = JSON.parse(render({ ...source, models: local }));
  assert.deepEqual(output, JSON.parse(read("opencode.json")));
  assert.ok(!Object.hasOwn(output, "model"));
  assert.ok(!Object.hasOwn(output, "small_model"));
  assert.deepEqual(output.instructions, source.opencode.instructions);
});
