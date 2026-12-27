// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// OpenCode V2 server plugin. The global loader re-exports this installed file by absolute URL.
// https://opencode.ai/docs/build/plugins/server/#events
import { createHash } from 'node:crypto';
import { closeSync, lstatSync, mkdirSync, openSync, readdirSync, realpathSync, unlinkSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join } from 'node:path';
import { runReviewCore } from '../../.opencode/plugin/lib/run-core.mjs';

const warn = () => console.warn('[review-gate] Automatic check unavailable. Review changes manually.');
const valid = id => typeof id === 'string' && id.length > 0;
const ttl = 24 * 60 * 60 * 1000;

function privateState() {
  const root = realpathSync(homedir());
  const dir = join(root, '.local', 'state', 'opencode', 'agent-harness-review-v2');
  let ancestor = dir;
  while (!lstatSync(ancestor, { throwIfNoEntry: false })) ancestor = dirname(ancestor);
  if (realpathSync(ancestor) !== ancestor) throw new Error('Linked state parent');
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const info = lstatSync(dir);
  if (realpathSync(dir) !== dir || !info.isDirectory() || (info.mode & 0o077)
      || (process.getuid && info.uid !== process.getuid())) throw new Error('Unsafe state');
  return dir;
}

// Atomically deduplicate overlapping subscriptions after a hot reload. No raw IDs on disk.
function claim(dir, sid, id) {
  const key = createHash('sha256').update(JSON.stringify([sid, id])).digest('hex');
  try {
    closeSync(openSync(join(dir, key + '.lock'), 'wx', 0o600));
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  }
}

function expireClaims(dir) {
  for (const name of readdirSync(dir)) {
    if (!/^[a-f0-9]{64}\.lock$/.test(name)) continue;
    const path = join(dir, name);
    const info = lstatSync(path, { throwIfNoEntry: false });
    if (info?.isFile() && Date.now() - info.mtimeMs > ttl) {
      try { unlinkSync(path); }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
  }
}

let nextCleanup = 0;
async function review(ctx, event, signal) {
  const sid = event.data?.sessionID ?? event.data?.session_id;
  const id = event.data?.executionID ?? event.id ?? event.eventID ?? event.eventId;
  if (!valid(sid) || !valid(id)) return warn();
  // A failed lookup cannot establish that this is a top-level session.
  const session = await ctx.session.get({ sessionID: sid });
  if (signal.aborted) return;
  if (!session || typeof session !== 'object' || (session.id && session.id !== sid)) return warn();
  if (session.parentID || session.parent_id || session.parentId) return;
  const dir = event.location?.directory ?? session.location?.directory;
  if (!valid(dir) || !isAbsolute(dir)) return warn();
  const repoRoot = realpathSync(dir);
  // Revalidate the path after every asynchronous lookup, before creating any event file.
  const stateDir = privateState();
  if (Date.now() >= nextCleanup) {
    expireClaims(stateDir);
    nextCleanup = Date.now() + ttl;
  }
  if (!claim(stateDir, sid, id)) return;
  // Review output may contain filenames or private code. Emit only the fixed local notice.
  if (runReviewCore({ repoRoot, stateDir, sid }).block) {
    console.warn('[review-gate] Review required. Check code changes, tests and evidence manually.');
  }
}

export default {
  id: 'agent-harness.review-gate',
  setup(ctx) {
    const controller = new AbortController();
    const { signal } = controller;
    void (async () => {
      for await (const event of ctx.event.subscribe({ signal, types: ['session.execution.succeeded'] })) {
        if (signal.aborted) break;
        if (event?.type !== 'session.execution.succeeded') continue;
        try {
          await review(ctx, event, signal);
        } catch {
          if (!signal.aborted) warn();
        }
      }
    })().catch(() => { if (!signal.aborted) warn(); });
    return () => controller.abort();
  },
};
