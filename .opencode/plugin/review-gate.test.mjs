// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// Run the actual event handler, Git and shared review core in disposable directories.
import { execFileSync } from "node:child_process";
import {
  copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  realpathSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gitChangedFiles, runReviewCore } from "./lib/run-core.mjs";

const source = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const entry = ".opencode/plugin/review-gate.js";
const helper = ".opencode/plugin/lib/run-core.mjs";
const script = "hooks/review-gate/scripts/core.sh";
const temp = mkdtempSync(join(realpathSync(tmpdir()), "og-"));
const repo = join(temp, "消费 项目");
const install = join(temp, "安装 目录");
const home = join(temp, "home");
const git = (...args) => execFileSync("git", args, { cwd: repo });
let pass = 0, fail = 0;
function check(label, value) {
  if (value) { console.log("  ok: " + label); pass++; }
  else { console.error("  FAIL: " + label); fail++; }
}

// Load the shipped JavaScript as an installed ESM plugin, including on Node 18.
async function plugin(root, files) {
  mkdirSync(root);
  writeFileSync(join(root, "package.json"), '{"type":"module"}');
  for (const path of files) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    copyFileSync(join(source, path), join(root, path));
  }
  return (await import(pathToFileURL(join(root, entry)))).ReviewGate;
}

const warnings = [];
const warn = console.warn;
try {
  for (const dir of [repo, home]) mkdirSync(dir);
  // A developer may run tests from a Git hook. Never inherit its index or worktree.
  for (const name of Object.keys(process.env)) if (name.startsWith("GIT_")) delete process.env[name];
  process.env.HOME = home;
  process.env.GIT_CEILING_DIRECTORIES = temp;
  process.env.GIT_CONFIG_NOSYSTEM = "1";
  process.env.GIT_CONFIG_GLOBAL = "/dev/null";
  console.warn = (...args) => warnings.push(args.join(" "));
  const ReviewGate = await plugin(install, [entry, helper, script]);
  const noCore = await plugin(join(temp, "incomplete"), [entry, helper]);
  const idle = { event: { type: "session.idle", properties: { sessionID: "sensitive-id" } } };
  const stateDir = join(home, "state");
  const options = { repoRoot: repo, stateDir, sid: "s1" };

  // Without a Git worktree there is nothing to review. Avoid creating state or logging Git usage.
  const empty = runReviewCore({ ...options, coreSh: join(source, script) });
  check("non-git directory is quiet and nonblocking", !empty.block && !empty.review && !warnings.length);
  check("non-git directory leaves no state", !existsSync(stateDir));

  // Use a real staged file, an unstaged edit to it and an untracked Unicode name.
  git("init", "-q");
  writeFileSync(join(repo, "a.go"), "package p\nfunc F() int { return 1 }\n");
  git("add", "a.go");
  writeFileSync(join(repo, "a.go"), "package p\nfunc F() int { return 2 }\n");
  const name = " 中文 文件.js";
  writeFileSync(join(repo, name), "export function changed() {}\n");
  symlinkSync(join(repo, "a.go"), join(repo, "linked.go"));
  const changed = gitChangedFiles(repo);
  check("Git reports staged + unstaged exactly once", changed.filter(f => f === join(repo, "a.go")).length === 1);
  check("Unicode, leading and internal spaces survive", changed.includes(join(repo, name)));
  check("symlinks are excluded", !changed.includes(join(repo, "linked.go")));
  const real = runReviewCore({ ...options, coreSh: join(source, script) });
  check("shared review blocks for staged code", real.block && real.review.includes("review-gate: automatic review"));
  check("review includes both real paths", real.review.includes("a.go") && real.review.includes(name));
  check("function change includes form 12", real.review.includes("Per-function/module AI review"));

  // The consuming project must never choose what Bash runs. A harmless marker proves execution.
  const marker = join(home, "wrong-core");
  mkdirSync(dirname(join(repo, script)), { recursive: true });
  writeFileSync(join(repo, script), '#!/bin/bash\n: > "$HOME/wrong-core"\necho wrong-core\n');
  let messages = 0;
  const ctx = { directory: repo, client: { session: { message() { messages++; } } } };
  const hooks = await ReviewGate(ctx);
  check("other events ignored", await hooks.event({ event: { type: "session.created" } }) === undefined && !existsSync(marker));
  const first = await hooks.event(idle);
  check("idle uses the installed core", first?.block && first.reason.includes("review-gate: automatic review"));
  check("idle preserves the Unicode path", first?.reason.includes(name));
  check("idle does not send a chat message", messages === 0);
  check("consumer core was never executed", !existsSync(marker));
  check("local review warning omits paths and session IDs", warnings.some(s => s.includes("Review required")) &&
    warnings.every(s => !s.includes(temp) && !s.includes("sensitive-id")));
  check("same session reaches the shared loop guard", await hooks.event(idle) === undefined);
  const second = await hooks.event({ event: { type: "session.idle", properties: { sessionID: "other" } } });
  check("different sessions review independently", second?.reason.includes("automatic review"));
  const state = join(home, ".opencode", "review-state");
  check("state contains no raw session identifier", existsSync(state) && readdirSync(state).every(f => !f.includes("sensitive-id")));

  // A missing installation cannot fall back to the consumer, even with a matching filename.
  warnings.length = 0;
  const missing = await (await noCore(ctx)).event(idle);
  check("missing core fails open with a local diagnostic", !missing && warnings.some(s => s.includes("core")));
  check("no fallback to consumer core", !existsSync(marker));
  const override = runReviewCore({ ...options, coreSh: join(repo, script), sid: "s3" });
  check("helper ignores caller-supplied script", override.review.includes("automatic review") && !existsSync(marker));
  const leaf = join(temp, "incomplete", script);
  mkdirSync(dirname(leaf), { recursive: true });
  symlinkSync(join(repo, script), leaf);
  const linked = await (await noCore(ctx)).event(idle);
  check("symlinked core is never run", !linked && !existsSync(marker));

  // The shared file list is line based. Never let a crafted name inject another review target.
  warnings.length = 0;
  writeFileSync(join(repo, "line\nbreak.go"), "package p\n");
  const unsafe = runReviewCore({ ...options, coreSh: join(source, script), sid: "s4" });
  check("unsafe name is diagnosed while valid code is reviewed", warnings.length && unsafe.review.includes("a.go") && !unsafe.review.includes("break.go"));
  check("diagnostics contain no path or session data", warnings.every(s => !s.includes(temp) && !s.includes("sensitive-id")));

  // Existing state symlinks must not redirect the .changed writer.
  const victim = join(home, "victim");
  writeFileSync(victim, "unchanged");
  const oldLog = readdirSync(stateDir).find(f => f.endsWith(".changed"));
  if (oldLog) {
    // Replace every existing log so the check cannot depend on directory enumeration order.
    for (const file of readdirSync(stateDir).filter(f => f.endsWith(".changed"))) {
      rmSync(join(stateDir, file));
      symlinkSync(victim, join(stateDir, file));
    }
  }
  runReviewCore({ ...options, coreSh: join(source, script) });
  check("state symlink cannot redirect writes", oldLog && readFileSync(victim, "utf8") === "unchanged");

  // Detect redirected state before creating any nested directory under the target.
  const redirected = join(home, "linked-parent");
  symlinkSync(repo, redirected);
  const unsafeDir = runReviewCore({ ...options, stateDir: join(redirected, "state") });
  check("linked state parent cannot create a directory in the project", !unsafeDir.block && !existsSync(join(repo, "state")));
} finally {
  console.warn = warn;
  rmSync(temp, { recursive: true, force: true });
}
console.log(fail ? "\nopencode review helper: " + fail + " FAIL / " + pass + " pass" : "\nopencode review helper: all " + pass + " checks PASS");
process.exitCode = fail ? 1 : 0;
