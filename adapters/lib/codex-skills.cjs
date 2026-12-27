// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// One projection for plugin packaging and local links. Other hosts keep the
// source paths in inventory.skills. The catalog and desktop helper are plugin
// extras. The Claude setup entry remains available via user links only.
module.exports = function skillPaths({ inventory, codex }, channel) {
  const plugin = channel === "plugin";
  if (!plugin && channel !== "user") throw new Error(`Unknown skill channel: ${channel}`);
  const paths = inventory.skills
    .filter((dir) => !plugin || !dir.startsWith("setup/"))
    .map((dir) => {
      const name = dir.split("/").at(-1);
      // Existing user links use the scheduler's full source and bundled scripts.
      if (!plugin && name === "autopilot") return dir;
      return codex.skillWrappers.includes(name) ? `skills/${name}` : dir;
    });
  if (plugin) paths.push(...codex.pluginOnlySkills);
  const names = new Set();
  for (const dir of paths) {
    const name = dir.split("/").at(-1);
    if (!/^(?:skills|setup)\/(?:general\/)?[a-z0-9-]+$/.test(dir) || names.has(name)) {
      throw new Error(`Invalid or duplicate Codex skill: ${dir}`);
    }
    names.add(name);
  }
  return paths;
};
