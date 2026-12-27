// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';

const succeeded = (sid, id, directory) => ({
  type: 'session.execution.succeeded', id, data: { sessionID: sid }, location: { directory },
});

// Use a real repository, the installed helper and Bash core, with a finite V2 event stream.
test('V2 global wrapper deduplicates review, skips children and never starts a turn', { timeout: 12000 }, async t => {
  const root = mkdtempSync(join(tmpdir(), 'opencode-v2-'));
  const home = join(root, 'home'), repo = join(root, 'private repo'), warnings = [];
  const original = { ...process.env };
  const warn = console.warn;
  t.after(() => {
    console.warn = warn;
    for (const key of Object.keys(process.env)) if (!(key in original)) delete process.env[key];
    Object.assign(process.env, original);
    rmSync(root, { recursive: true, force: true });
  });
  for (const k of Object.keys(process.env)) if (k.startsWith('GIT_')) delete process.env[k];
  Object.assign(process.env, { HOME: home, AGENT_HARNESS_ROOT: repo, GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1', GIT_CEILING_DIRECTORIES: root });
  const plugins = join(home, '.config', 'opencode', 'plugins');
  mkdirSync(plugins, { recursive: true });
  const wrapper = join(plugins, 'agent-harness-review-gate.js');
  writeFileSync(join(plugins, 'package.json'), '{"type":"module"}');
  writeFileSync(wrapper, 'export { default } from ' + JSON.stringify(new URL('./review-gate.mjs', import.meta.url).href) + ';\n');
  const { default: gate } = await import(pathToFileURL(wrapper));
  assert.equal(gate.id, 'agent-harness.review-gate');
  mkdirSync(repo);
  execFileSync('git', ['init', '-q'], { cwd: repo });
  writeFileSync(join(repo, 'private-file.go'), 'package p\nfunc F() {}\n');
  const fake = join(repo, 'hooks', 'review-gate', 'scripts');
  mkdirSync(fake, { recursive: true });
  writeFileSync(join(fake, 'core.sh'), ': > "$HOME/wrong-core"\n');
  console.warn = (...args) => warnings.push(args.join(' '));
  let modelCalls = 0;
  const session = {
    async get({ sessionID }) {
      if (sessionID === 'unknown') throw new Error('private exception');
      if (sessionID === 'child') return { parentID: 'parent' };
      return { id: sessionID, location: { directory: repo } };
    },
    prompt() { modelCalls++; }, generate() { modelCalls++; }, command() { modelCalls++; },
  };
  async function deliver(events) {
    let finish, signal;
    const done = new Promise(resolve => { finish = resolve; });
    const stop = await gate.setup({ session, event: {
      async *subscribe(options) {
        signal = options.signal;
        try { yield* events; } finally { finish(); }
      },
    } });
    await done;
    await stop();
    assert.equal(signal.aborted, true);
  }
  const main = succeeded('private-session', 'private-event', repo);
  const state = join(home, '.local', 'state', 'opencode', 'agent-harness-review-v2');
  await deliver([{ ...main, type: 'session.idle' }, succeeded('child', 'c', repo)]);
  assert.deepEqual(warnings, []);
  assert.ok(!existsSync(state), 'an ignored child must not create any review state');
  await Promise.all([deliver([main]), deliver([main])]);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /review required/i);
  const names = readdirSync(state);
  assert.ok(names.some(n => n.endsWith('.reviewed')), 'a duplicate must not clear the guard');
  assert.ok(names.every(n => !n.includes('private')));
  assert.equal(readFileSync(join(state, names.find(n => n.endsWith('.rounds'))), 'utf8').trim(), '1');
  await deliver([{ ...main, id: 'second' }]);
  assert.equal(warnings.length, 1, 'next event in same session uses core guard');
  await deliver([succeeded('unknown', 'err', repo), succeeded('other', 'fresh', undefined)]);
  assert.equal(warnings.length, 3, 'safe lookup failure and next independent review');
  assert.equal(modelCalls, 0);
  assert.ok(!existsSync(join(home, 'wrong-core')));
  assert.ok(!warnings.join(' ').includes('private'));
  const unsafe = join(root, 'unsafe-home');
  mkdirSync(unsafe);
  symlinkSync(repo, join(unsafe, '.local'), 'dir');
  process.env.HOME = unsafe;
  await deliver([succeeded('linked', 'link', repo)]);
  assert.ok(!existsSync(join(repo, 'state')));
  assert.equal(warnings.length, 4);
});
