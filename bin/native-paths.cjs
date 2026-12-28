// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
"use strict";
const fs = require("node:fs");
const path = require("node:path");

function entry(file) {
  try { return fs.lstatSync(file); }
  catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

// Reject redirected destinations, including a dangling skills/ link.
// macOS can expose system paths through stable aliases below /private.
function checkedDir(root, ...parts) {
  if (!path.isAbsolute(root)) throw new Error("Use an absolute configuration directory");
  const anchor = path.parse(root).root;
  const components = root.slice(anchor.length).split(path.sep).filter(Boolean);
  if (!components.length || components.includes("..") || path.resolve(root) === anchor) {
    throw new Error("Use a dedicated configuration directory without parent traversal");
  }
  let dir = anchor;
  for (const part of [...components, ...parts]) {
    dir = path.join(dir, part);
    const st = entry(dir);
    if (st?.isSymbolicLink() && process.platform === "darwin" &&
        ["/tmp", "/var"].includes(dir) && fs.realpathSync(dir) === "/private" + dir) continue;
    if (st && !st.isDirectory()) throw new Error("Configuration directory is linked or not a directory");
  }
  return dir;
}

function isSource(src, root) {
  const file = path.join(src, "SKILL.md");
  if (!entry(src)?.isDirectory() || !entry(file)?.isFile()) return false;
  const rel = path.relative(fs.realpathSync(root), fs.realpathSync(file));
  return !path.isAbsolute(rel) && rel !== ".." && !rel.startsWith(".." + path.sep);
}

function destination(src, dst) {
  const st = entry(dst);
  if (!st) return "link";
  if (st.isSymbolicLink()) {
    try {
      if (fs.realpathSync(src) === fs.realpathSync(dst)) return "ok";
    } catch (err) {
      if (!["ENOENT", "ENOTDIR", "ELOOP"].includes(err.code)) throw err;
    }
  }
  return "kept";
}
module.exports = { checkedDir, entry, isSource, destination };
