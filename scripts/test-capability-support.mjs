#!/usr/bin/env node
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { selectSupport } from "./capability-support.mjs";

const context = {
  model: "local/sample", host: "fixture", hostVersion: "1", effort: "low",
  release: "2026-11-01", domain: "research",
};
const asOf = "2026-12-28";
const assess = (events, options) => selectSupport({ ...context, asOf, events, ...options });
function batch(count, outcome = "pass", level = "native", date = asOf) {
  return Array.from({ length: count }, (_, index) => ({
    ...context, date, outcome, level, trialId: date + "-" + index,
  }));
}
const passes = batch(4);
const misses = batch(3, "miss");
const earlier = "2026-12-27";

test("respect explicit choices and keep simple tasks light even after misses", () => {
  for (const level of ["native", "hint", "guided"]) {
    assert.equal(assess(misses, { simple: true, preference: level }).level, level);
  }
  assert.equal(assess(misses, { simple: true }).level, "native");
  assert.equal(assess(misses, { preference: "auto" }).level, "guided");
  assert.throws(() => assess(misses, { preference: "invalid" }));
});

test("sparse or unavailable evidence calls for a lightweight hint", () => {
  for (const events of [undefined, [], batch(1), batch(3), batch(2, "miss")]) {
    assert.equal(assess(events).level, "hint");
  }
  for (const field of Object.keys(context)) {
    for (const missing of ["", null, "unknown", "auto", undefined]) {
      const result = assess(passes.map(e => ({ ...e, [field]: missing })), { [field]: missing });
      assert.equal(result.level, "hint", field);
      assert.equal(result.samples, 0);
      assert.ok(result.retest);
    }
  }
});

test("each model, host, version, effort, release and task domain has its own evidence", () => {
  for (const field of Object.keys(context)) {
    const result = assess(passes, { [field]: "changed" });
    assert.equal(result.samples, 0, field);
    assert.equal(result.level, "hint");
  }
  for (const model of ["provider/compact", "国产/新型号", "provider/flagship"]) {
    const local = events => assess(events.map(e => ({ ...e, model })), { model });
    assert.equal(local(passes).level, "native");
    assert.equal(local(misses).level, "guided");
  }
  const noReasoning = passes.map(e => ({ ...e, effort: "none" }));
  assert.equal(assess(noReasoning, { effort: "none" }).level, "native");
  assert.equal(assess(noReasoning).samples, 0);
});

test("distinguish native performance from success with assistance", () => {
  assert.deepEqual(assess(passes.map(({ level, ...event }) => event)), assess(passes));
  assert.equal(assess(passes).level, "native");
  assert.equal(assess(batch(4, "pass", "hint")).level, "hint");
  assert.equal(assess(misses).level, "guided");
  assert.equal(assess(batch(2, "miss", "hint")).level, "guided");
  const fails = batch(2, "miss", "hint", earlier);
  assert.equal(assess([...fails, ...batch(4, "pass", "guided")]).level, "guided");
  assert.equal(assess([...fails, ...batch(3, "pass", "hint")]).level, "hint");
  assert.equal(assess([...fails, ...passes]).level, "native");
});

test("recent regression, recovery and same-day ties are order independent", () => {
  const old = batch(10, "pass", "native", earlier);
  assert.equal(assess([...old, ...batch(1, "miss")]).level, "hint");
  assert.equal(assess([...old, ...misses]).level, "guided");
  const competing = [...passes, ...misses.map(e => ({ ...e, trialId: "other-" + e.trialId }))];
  assert.deepEqual(assess(competing), assess([...competing].reverse()));
  assert.equal(assess(competing).level, "guided");
  assert.equal(assess([...batch(8, "miss", "native", earlier), ...passes]).level, "native");
});

test("a few misses in a large tied batch do not force a full workflow", () => {
  const mostlyPassing = batch(100);
  const minority = misses.map(e => ({ ...e, trialId: "other-" + e.trialId }));
  for (const level of ["native", "hint"]) {
    const failures = minority.map(e => ({ ...e, level }));
    assert.equal(assess([...mostlyPassing, ...failures]).level, "hint");
    assert.equal(assess([...failures, ...mostlyPassing]).level, "hint");
  }
});

test("deduplicate cases, discard disputed votes and give paired trials one vote", () => {
  assert.equal(assess(Array(10).fill(passes[0])).samples, 1);
  assert.equal(assess([...passes, misses[0]]).samples, 3);
  assert.equal(assess([...misses, ...batch(3, "pass", "hint")]).level, "hint");
  assert.equal(assess([...passes, ...batch(4, "miss", "hint")]).level, "native");
  const prior = passes.map(e => ({ ...e, date: earlier, outcome: "miss" }));
  assert.deepEqual(assess([...prior, ...passes]), assess(passes));
});

test("no effect from infrastructure errors, benchmarks or malformed observations", () => {
  const other = [
    ...batch(8, "infra"), ...batch(8, "miss", "invalid"), null, [],
    ...misses.map(e => ({ ...e, source: "leaderboard" })),
    ...misses.map(e => ({ ...e, trialId: "" })),
  ];
  assert.deepEqual(assess([...passes, ...other]), assess(passes));
  assert.deepEqual(assess(passes, { externalDrift: true }), { ...assess(passes), retest: true });
  assert.equal(assess(passes).retest, false);
  assert.equal(assess(other).samples, 0);
});

test("exclude invalid, future, stale and pre-release data, reprobe after a week", () => {
  for (const date of ["2026-12-29", "2026-11-28", "2026-11-31", "2026-2-01", "garbage"]) {
    assert.equal(assess(batch(4, "pass", "native", date)).samples, 0);
  }
  const older = assess(batch(4, "pass", "native", "2026-12-21"));
  assert.equal(older.level, "hint");
  assert.ok(older.retest);
  assert.equal(assess(batch(4, "pass", "native", "2026-12-22")).level, "native");
  const recent = { release: "2026-12-28" };
  assert.equal(assess(batch(4, "pass", "native", earlier).map(e => ({ ...e, ...recent })), recent).samples, 0);
  assert.throws(() => assess(passes, { asOf: "2026-11-31" }));
});

test("CLI returns only a closed decision and never echoes invalid input", () => {
  const script = fileURLToPath(new URL("./capability-support.mjs", import.meta.url));
  const cli = input => spawnSync(process.execPath, [script], { input, encoding: "utf8" });
  const result = cli(JSON.stringify({ ...context, asOf, events: passes, extra: "fixture-only" }));
  assert.ifError(result.error);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, "");
  const decision = JSON.parse(result.stdout);
  assert.deepEqual(decision, assess(passes));
  assert.deepEqual(Object.keys(decision).sort(), ["level", "reason", "retest", "samples"]);
  assert.doesNotMatch(result.stdout, /fixture|local\/|2026/);
  for (const text of ['{"preference":"fixture-only"}', "fixture-only invalid JSON", "[]", "null"]) {
    const fail = cli(text);
    assert.ifError(fail.error);
    assert.notEqual(fail.status, 0);
    assert.equal(fail.stdout, "");
    assert.doesNotMatch(fail.stderr, /fixture|sample/);
  }
});

test("a disputed guided result never turns into an uncontested miss", () => {
  const good = batch(2,"pass","guided");
  const bad = batch(2,"miss","guided");
  for (const both of [[...good,...bad],[...bad,...good]]) {
    assert.deepEqual(assess(both), assess([]));
  }
  assert.equal(assess(good).samples,0);
  assert.equal(assess([...good, ...batch(2,"miss","hint")]).level,"guided");
  const replay = good.map(e=>({...e,date:earlier,outcome:"miss"}));
  assert.equal(assess([...good,...replay]).level,"guided");
});

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
test("public stateless events stay in the same language and evaluation protocol", () => {
  const key = {language:"zh", protocol:"verified-project-v1"};
  const tagged = passes.map(e => ({...e, ...key}));
  assert.equal(assess(tagged, key).level, "native");
  assert.equal(assess(tagged, {...key, language:"en"}).samples, 0);
  assert.equal(assess(tagged, {...key, protocol:"review"}).samples, 0);
  assert.equal(assess(tagged).samples, 0);
  assert.equal(assess(passes, key).samples, 0);
  assert.equal(assess(passes, {language:"en"}).samples, 4);
});

test("try less help after repeated paired hint regressions, never from replays or ties", () => {
  const losses = batch(3,"miss","hint");
  const paired = [...batch(3), ...losses];
  assert.deepEqual(assess(paired), {level:"native", reason:"hint-regressions", retest:true, samples:3});
  assert.deepEqual(assess(paired.slice().reverse()), assess(paired));
  assert.equal(assess([...batch(2),...losses.slice(0,2),...batch(2)]).level, "hint");
  assert.equal(assess([...paired, {...misses[0], trialId:"other"}]).level, "hint");
  assert.equal(assess([...paired, {...losses[0],outcome:"pass"}]).level, "hint");
  assert.equal(assess([...batch(3),...batch(3,"miss","hint",earlier)]).level, "hint");
});

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
test("fixed-order exercises cannot promote or demote a run, including older history", () => {
  for (const protocol of ["selection-v1", "transfer-v1"]) {
    for (const rows of [passes, misses]) {
      const events = rows.map(e => ({...e, protocol}));
      assert.deepEqual(assess(events,{protocol}), {
        level:"hint", reason:"unrotated-screen", samples:rows.length, retest:true,
      });
      assert.equal(assess(events,{protocol, simple:true}).reason,"simple");
      assert.equal(assess(events,{protocol, preference:"guided"}).reason,"explicit");
    }
    assert.equal(assess([],{protocol}).reason, "no-evidence");
  }
});
