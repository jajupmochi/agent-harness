#!/usr/bin/env node
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Offline advice on the amount of help to offer. Host permissions and model selection stay untouched.
import { fileURLToPath } from "node:url";

const fields = ["model", "host", "hostVersion", "effort", "release", "domain"];
const levels = ["native", "hint", "guided"];
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const isId = value => typeof value === "string" && value.length > 0 && value.length <= 256 &&
  value.trim() === value && !/[\x00-\x1f]/.test(value) &&
  !/^(?:unknown|default|auto|latest|none|null|n\/a|\*)$/i.test(value);

function utcDay(value) {
  if (typeof value !== "string" || !datePattern.test(value)) return NaN;
  const date = new Date(value);
  if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== value) return NaN;
  return date.valueOf() / 86400000;
}

// Count each independent case once. A replay, input order or a paired comparison
// with multiple support levels must never multiply the influence of one task.
function caseVotes(input, today, released) {
  const trials = new Map();
  for (const event of input.events ?? []) {
    if (!isRecord(event) || !isId(event.trialId) ||
        (event.source !== undefined && event.source !== "local") ||
        (event.language ?? "en") !== (input.language ?? "en") ||
        (event.protocol ?? null) !== (input.protocol ?? null) ||
        !fields.every(field => event[field] === input[field])) continue;
    const day = utcDay(event.date);
    if (!Number.isFinite(day) || day > today || day < released || today - day >= 30) continue;
    const { level = "native", outcome } = event;
    if (!levels.includes(level) || !["pass", "miss"].includes(outcome)) continue;
    const dates = trials.get(event.trialId) ?? new Map();
    const results = dates.get(day) ?? new Map();
    const seen = results.get(level);
    results.set(level, seen && seen !== outcome ? "conflict" : outcome);
    dates.set(day, results);
    trials.set(event.trialId, dates);
  }
  const votes = [];
  for (const dates of trials.values()) {
    // A paired trial uses a shared UTC batch date. Later repetitions of the
    // same case replace an older vote but cannot increase the case count.
    let day = -Infinity;
    let results;
    for (const [date, group] of dates) {
      // Only unopposed guided successes are inconclusive. Preserve conflicts.
      if (group.get("guided") === "pass") group.delete("guided");
      if (group.size && date > day) {
        day = date;
        results = group;
      }
    }
    if (!results || [...results.values()].includes("conflict")) continue;
    // Keep the least support that worked, or the strongest support that missed.
    const passed = levels.find(level => results.get(level) === "pass");
    const level = passed ?? (results.has("guided") ? "guided" : results.has("hint") ? "hint" : "native");
    votes.push({ day, level, pass: !!passed,
      hintHurt: passed === "native" && results.get("hint") === "miss" });
  }
  return votes.sort((a, b) => b.day - a.day);
}

/**
 * Use provider-qualified model IDs and an immutable release ID or UTC release date.
 * Supply only locally checked outcomes, including the support level actually used.
 * A miss is a failed task criterion. Tool outages, missing access and inconclusive
 * runs use "infra" and do not vote. External reports can only flag a fresh test.
 */
export function selectSupport(input = {}) {
  if (!isRecord(input) || (input.events !== undefined && !Array.isArray(input.events))) {
    throw new TypeError("Expected a context object with optional events array");
  }
  const { preference = "auto", asOf = new Date().toISOString().slice(0, 10) } = input;
  const today = utcDay(asOf);
  if (!Number.isFinite(today)) throw new TypeError("Expected a UTC date");
  const decide = (level, reason, retest = false, samples = 0) => ({
    level, reason, retest: retest || input.externalDrift === true, samples,
  });
  if (preference !== "auto") {
    if (!levels.includes(preference)) throw new TypeError("Unknown support preference");
    return decide(preference, "explicit");
  }
  if (input.simple === true) return decide("native", "simple");
  // "none" may be the explicit reasoning effort of a host.
  if (!fields.every(field => isId(input[field]) || (field === "effort" && input[field] === "none"))) {
    return decide("hint", "unknown-context", true);
  }
  const released = datePattern.test(input.release) ? utcDay(input.release) : -Infinity;
  if (!(released <= today)) return decide("hint", "unknown-release", true);

  const votes = caseVotes(input, today, released);
  const count = votes.length;
  if (!count) return decide("hint", "no-evidence", true);
  // A fixed letter can look expert in a domain whose answer key favors it.
  // Retain those observations for diagnostics. They cannot change assistance.
  if (["selection-v1", "transfer-v1"].includes(input.protocol)) {
    return decide("hint", "unrotated-screen", true, count);
  }
  if (today - votes[0].day >= 7) return decide("hint", "stale", true, count);

  // Initial policy thresholds, not confidence estimates. Keep all ties at the
  // cutoff because UTC dates do not encode order within a day.
  const latest = n => votes.filter(v => v.day >= (votes[n - 1]?.day ?? -Infinity));
  // Repeated matched losses with a hint justify trying less assistance.
  // Require independent paired cases and count all ties. Keep a retest flag.
  if (count >= 3 && latest(3).every(v => v.hintHurt)) {
    return decide("native", "hint-regressions", true, count);
  }
  if (count >= 4 && latest(4).every(v => v.pass && v.level === "native")) {
    return decide("native", "native-passes", false, count);
  }
  if (count >= 3 && latest(3).every(v => v.pass)) {
    return decide("hint", "light-passes", true, count);
  }
  const recent = latest(5);
  const misses = recent.filter(v => !v.pass);
  // Keep a minimum miss fraction of two in five when ties expand a window.
  // Earlier large batches must not mask a newer cluster of misses.
  const cluster = cutoff => {
    if (!cutoff) return false;
    const batch = recent.filter(v => v.day >= cutoff.day);
    return batch.filter(v => !v.pass).length / batch.length >= 0.4;
  };
  if (cluster(misses[2]) || cluster(misses.filter(v => v.level !== "native")[1])) {
    return decide("guided", "recent-misses", true, count);
  }
  return decide("hint", "inconclusive", true, count);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    process.stdin.setEncoding("utf8");
    let text = "";
    for await (const chunk of process.stdin) {
      text += chunk;
      if (text.length > 2_000_000) throw new RangeError();
    }
    console.log(JSON.stringify(selectSupport(JSON.parse(text))));
  } catch {
    // Parser messages may contain input fragments.
    console.error("Invalid support input. Supply one bounded JSON object on stdin.");
    process.exitCode = 1;
  }
}
