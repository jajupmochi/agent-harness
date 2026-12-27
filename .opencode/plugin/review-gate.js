// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// OpenCode idle events are advisory. Keep the full review local and return it
// to hosts that consume the hook result. Never start a model or chat turn.
import { homedir } from "node:os";
import { join } from "node:path";
import { runReviewCore } from "./lib/run-core.mjs";

export const ReviewGate = async (ctx = {}) => {
  const repoRoot = ctx.directory || ctx.project?.path || process.cwd();
  return {
    event: async ({ event } = {}) => {
      if (event?.type !== "session.idle") return;
      try {
        const stateDir = join(homedir(), ".opencode", "review-state");
        const sid = event.properties?.sessionID || event.sessionID || event.session_id || "opencode";
        const { review, block } = runReviewCore({ repoRoot, stateDir, sid });
        if (!block) return;
        console.warn("[review-gate] Review required. Check changed code, tests and evidence before finishing.");
        return { block: true, reason: review };
      } catch {
        console.warn("[review-gate] Idle hook failed. Review changes manually.");
      }
    },
  };
};

export default ReviewGate;
