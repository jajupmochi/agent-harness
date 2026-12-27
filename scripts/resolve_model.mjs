#!/usr/bin/env node
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// Offline advisory resolver. A null field means omit that parameter when calling the host.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

function tierFor(config, agent, key) {
  if (!Object.hasOwn(config.agents, agent)) throw new Error("unknown agent: " + agent);
  if (config.tiers.includes(key)) return key;
  if (Object.hasOwn(config.task_tier, key) && config.tiers.includes(config.task_tier[key])) {
    return config.task_tier[key];
  }
  throw new Error("unknown tier/task-kind: " + key);
}

function token(value, field) {
  if (typeof value !== "string" || !value || /[\s\x00-\x1f]/u.test(value)) {
    throw new Error("expected a nonempty " + field);
  }
  return value;
}

// Require a caller-supplied snapshot of models and efforts allowed on this provider.
// Never infer account access from a bundled product catalog or query a provider.
export function resolveRoute(config, agent, key, { capabilities: cap, model, effort } = {}) {
  const tier = tierFor(config, agent, key);
  const host = { source: "host", model: null, effort: null };
  if (cap === undefined) {
    if (model === undefined && effort === undefined) return host;
    throw new Error("explicit model or effort requires capabilities");
  }
  if (cap?.agent !== agent) throw new Error("capabilities for the wrong agent");
  if (typeof cap.inherit !== "boolean") throw new Error("inherit must be boolean");
  token(cap.provider, "provider");
  if (!cap.models || typeof cap.models !== "object" || Array.isArray(cap.models)) {
    throw new Error("expected a model inventory for this provider");
  }

  let source = model === undefined ? "host" : "explicit";
  if (model === undefined && !cap.inherit) {
    const choice = config.agents[agent][tier];
    if (!choice) throw new Error("no compatibility route for " + agent + "/" + tier);
    if (choice.provider !== cap.provider) throw new Error("compatibility provider mismatch");
    model = token(choice.model, "model");
    if (effort === undefined) effort = choice.effort;
    source = "compatibility";
  }
  if (model === undefined && effort === undefined && cap.currentModel === undefined) return host;
  const id = token(model === undefined ? cap.currentModel : model, "model");
  if (agent === "opencode" && !id.startsWith(cap.provider + "/")) {
    throw new Error("model provider mismatch");
  }
  if (!Object.hasOwn(cap.models, id) || !Array.isArray(cap.models[id])) {
    throw new Error("model unavailable in provider inventory: " + id);
  }
  if (effort !== undefined && !cap.models[id].includes(token(effort, "effort"))) {
    throw new Error("unsupported effort for model " + id);
  }
  return { source, model: model ?? null, effort: effort ?? null };
}

export const resolveModel = (...args) => resolveRoute(...args).model;
export const resolveEffort = (...args) => resolveRoute(...args).effort;

function main() {
  const { values, positionals, tokens } = parseArgs({
    allowPositionals: true, tokens: true,
    options: {
      effort: { type: "boolean" }, json: { type: "boolean" },
      model: { type: "string" }, "set-effort": { type: "string" },
      capabilities: { type: "string" }, config: { type: "string" },
    },
  });
  const names = tokens.filter(t => t.kind === "option").map(t => t.name);
  if (positionals.length !== 2 || (values.effort && values.json) ||
      new Set(names).size !== names.length) {
    throw new Error("usage: resolve_model.mjs AGENT TIER|TASK [--effort|--json] " +
      "[--config MAP] [--capabilities SNAPSHOT] [--model ID] [--set-effort LEVEL]");
  }
  const load = path => JSON.parse(readFileSync(path, "utf8"));
  const config = load(values.config ?? new URL("../adapters/models.config.json", import.meta.url));
  const route = resolveRoute(config, ...positionals, {
    model: values.model, effort: values["set-effort"],
    capabilities: values.capabilities === undefined ? undefined : load(values.capabilities),
  });
  const field = values.effort ? route.effort : route.model;
  console.log(values.json ? JSON.stringify(route) : field ?? "");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
