// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// The consuming workspace supplies changed files only. Locate the shared Bash
// core relative to the installed helper, including when the plugin is symlinked.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const noReview = { review: "", block: false };
const warn = message => console.warn("[review-gate] " + message + " Review changes manually.");

function git(root, args) {
  const run = spawnSync("git", ["-c", "core.fsmonitor=false", ...args], {
    cwd: root, encoding: "utf8", env: { ...process.env, LC_ALL: "C", GIT_OPTIONAL_LOCKS: "0" },
  });
  if (run.error) throw run.error;
  if (run.status !== 0) {
    if (args[0] === "rev-parse" && run.stderr.includes("not a git repository")) return "";
    throw new Error("Git failed");
  }
  return run.stdout;
}

export function gitChangedFiles(repoRoot) {
  // Use the actual worktree even if OpenCode was launched in a subdirectory.
  const top = git(repoRoot, ["rev-parse", "--show-toplevel"]).replace(/\n$/, "");
  if (!top) return [];
  const root = realpathSync(top);
  const paths = new Set();
  let invalid = false;
  for (const args of [
    ["diff", "--cached", "--no-ext-diff", "--no-textconv", "--name-only", "-z"],
    ["diff", "--no-ext-diff", "--no-textconv", "--name-only", "-z"],
    ["ls-files", "--others", "--exclude-standard", "-z"],
  ]) {
    for (const name of git(root, args).split("\0")) {
      if (!name) continue;
      const path = join(root, name);
      // The core accepts one filename per line. Skip unsafe entries without
      // suppressing review of the other files. Deleted files have no contents.
      if (/[\r\n]/.test(path)) { invalid = true; continue; }
      if (lstatSync(path, { throwIfNoEntry: false })?.isFile() && realpathSync(path) === path) paths.add(path);
    }
  }
  if (invalid) warn("Some file names contain line breaks and were skipped.");
  return [...paths];
}

function prepareState(stateDir, key) {
  if (!isAbsolute(stateDir) || resolve(stateDir) !== stateDir) throw new Error("Invalid state directory");
  // Validate the nearest existing ancestor before recursive mkdir can create
  // directories inside a project through a linked parent.
  let ancestor = stateDir;
  while (!lstatSync(ancestor, { throwIfNoEntry: false })) ancestor = dirname(ancestor);
  if (realpathSync(ancestor) !== ancestor) throw new Error("Linked state parent");
  mkdirSync(stateDir, { recursive: true, mode: 0o700 });
  if (realpathSync(stateDir) !== resolve(stateDir)) throw new Error("Linked state directory");
  for (const ext of [".changed", ".rounds", ".reviewed"]) {
    const info = lstatSync(join(stateDir, key + ext), { throwIfNoEntry: false });
    if (info && (!info.isFile() || info.nlink !== 1)) throw new Error("Unsafe state file");
  }
}

export function runReviewCore({ repoRoot, stateDir, sid }) {
  let stage = "Git change detection";
  try {
    const changed = gitChangedFiles(repoRoot);
    if (!changed.length) return noReview;
    stage = "Installed review core lookup";
    const installed = dirname(realpathSync(fileURLToPath(import.meta.url)));
    const core = resolve(installed, "../../../hooks/review-gate/scripts/core.sh");
    if (realpathSync(core) !== core || !lstatSync(core).isFile()) throw new Error("Unexpected core path");

    stage = "Private review state";
    const key = createHash("sha256").update(JSON.stringify([realpathSync(repoRoot), sid])).digest("hex");
    prepareState(stateDir, key);
    writeFileSync(join(stateDir, key + ".changed"), changed.join("\n") + "\n", { mode: 0o600 });

    stage = "Installed review core execution";
    const run = spawnSync("bash", [core], {
      cwd: dirname(core), encoding: "utf8",
      env: { ...process.env, BASH_ENV: "", RG_BRIEF_FILE: "", RG_STATE_DIR: stateDir, RG_SID: key },
    });
    if (run.error || run.status !== 0) throw new Error("Review failed");
    if (run.stderr) warn("The review core reported a warning.");
    const review = run.stdout.trim();
    return { review, block: review.length > 0 };
  } catch {
    // Git and linter errors can contain code, paths and credentials.
    warn(stage + " failed.");
    return noReview;
  }
}
