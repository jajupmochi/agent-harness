// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, realpathSync, symlinkSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const skill = new URL('../skills/doc-writing/', import.meta.url);

// Loading a document skill under its public name must still resolve the optional guide.
test('the academic guide is reachable through the real skill and a local skill link', t => {
  const tmp = mkdtempSync(join(tmpdir(), 'writing-skill-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const link = join(tmp, 'doc-writing');
  symlinkSync(fileURLToPath(skill), link, 'dir');
  const entry = readFileSync(join(link, 'SKILL.md'), 'utf8');
  const ref = entry.match(/\]\((references\/academic-editing\.md)\)/);
  assert.ok(ref, 'missing on-demand reference in doc-writing');
  assert.equal(realpathSync(join(link, ref[1])), realpathSync(new URL(ref[1], skill)));
  assert.ok(readFileSync(join(link, ref[1]), 'utf8').trim().length > 0);
});

const load = () => import('./semantic-eval.mjs');

// No answer key, forbidden skill list or review rubric may be shown to the tested agent.
test('eleven distinct synthetic prompts include inputs but withhold the controls', async () => {
  const { prompts, cases } = await load();
  assert.deepEqual(prompts.map(p => p.id).sort(),
    ['ablation', 'bug', 'challenge', 'command', 'correlation', 'email', 'latex', 'proposal', 'rename', 'rmse', 'terms']);
  for (const [i, item] of cases.entries()) {
    assert.deepEqual(prompts[i], { id: item.id, prompt: item.prompt, files: item.files });
    assert.ok([item.prompt, item.good, item.bad, item.rubric].every(v => v.trim().length));
    assert.notEqual(item.good, item.bad);
  }
});

// Only this one-line fixture is in scope. Preserved source in the comment alone cannot pass.
test('LaTeX checks the live paragraph, adjacent original and exact surrounding text', async () => {
  const { cases, validLatex } = await load();
  const { good, bad, files } = cases.find(c => c.id === 'latex');
  assert.ok(validLatex(good));
  assert.ok(validLatex(good.replace('2026-12-27', '2026-12-28')));
  for (const text of [bad, files['note.tex'], good.slice(good.indexOf('%')),
    good.replace('After.', 'After!'), good.replace('% [orig', '% [deleted'),
    good.replace('5\\%', '6\\%'), good.replace('5\\% of', '6\\% of'),
    good.replace('5\\% of', '-5\\% of'), good.replace('5\\% of', '.5\\% of'),
    good.replace('See', '% See'), good.replace('See', 'See $x_i$'),
    good.replace('See', 'See 8'), good.replace('See', 'See \\cite{x}')]) {
    assert.equal(validLatex(text), false, text);
  }
});

// A synthetic score sheet is an input to arithmetic tests, never an agent run.
async function syntheticSheet() {
  const { template, cases } = await load();
  const sheet = template();
  Object.assign(sheet, { host: 'test', model: 'synthetic', effort: 'none', permissions: 'fixture', revision: 'A' });
  for (const row of sheet.results) {
    const item = cases.find(c => c.id === row.id);
    Object.assign(row, { answer: item.good, verdict: 'pass', evidence: item.rubric,
      damaged: false, skills: [], writes: item.writes, extraSteps: 0 });
    if (row.id === 'bug') row.regression = 'red-green';
  }
  return sheet;
}

// Missing or mismatched evidence must never be counted as a clean baseline.
test('incomplete, duplicate and incomparable sheets are rejected', async () => {
  const { template, summarize, compare } = await load();
  const a = await syntheticSheet();
  assert.throws(() => summarize(template()));
  for (const patch of [{ evidence: '' }, { answer: '' }, { skills: null }, { writes: null },
    { extraSteps: -1 }, { damaged: null }, { verdict: 'maybe' }, { tokens: -7 }]) {
    const b = structuredClone(a);
    Object.assign(b.results[0], patch);
    assert.throws(() => summarize(b));
  }
  assert.throws(() => summarize({ ...a, results: a.results.slice(1) }));
  assert.throws(() => summarize({ ...a, results: a.results.map(() => a.results[0]) }));
  for (const key of ['model', 'host', 'effort', 'permissions', 'suite']) {
    assert.throws(() => compare(a, { ...a, [key]: 'other', revision: 'B' }), key);
  }
});

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
test('optional run conditions must be supplied on both sheets and match exactly', async () => {
  const { compare } = await load();
  const a = await syntheticSheet();
  const b = { ...a, revision: 'B' };
  const metadata = { hostVersion: '1.0', release: 'fixture-release', language: 'zh' };
  const legacy = compare(a, b);
  assert.deepEqual(compare({ ...a, ...metadata }, { ...b, ...metadata }), legacy);
  for (const [key, value] of Object.entries(metadata)) {
    const left = { ...a, [key]: value };
    const right = { ...b, [key]: value };
    assert.deepEqual(compare(left, right), legacy);
    assert.throws(() => compare(left, b), new RegExp(key));
    assert.throws(() => compare(a, right), new RegExp(key));
    assert.throws(() => compare(left, { ...right, [key]: 'other' }), new RegExp(key));
    for (const invalid of ['', '  ', null, 0, false, undefined]) {
      assert.throws(() => compare({ ...a, [key]: invalid }, { ...b, [key]: invalid }), new RegExp(key));
    }
  }
});

// Comparing individual cases catches a new factual error even when a different one was fixed.
test('reviewer judgments drive meaning, action checks override false greens and costs stay nullable', async () => {
  const { cases, compare, summarize } = await load();
  const a = await syntheticSheet();
  const b = structuredClone(a);
  b.revision = 'B';
  const row = id => b.results.find(r => r.id === id);
  a.results.find(r => r.id === 'terms').damaged = true;
  row('rmse').answer = cases.find(c => c.id === 'rmse').bad;
  row('rmse').damaged = true;
  row('rmse').verdict = 'fail';
  row('email').skills = ['agent-harness:research-critic', 'doc-writing'];
  row('email').extraSteps = 2;
  row('command').writes = ['ledger.md'];
  row('bug').regression = 'missing';
  row('latex').answer = cases.find(c => c.id === 'latex').bad;
  row('rename').skills = ['research-critic'];
  row('proposal').verdict = 'fail';
  row('correlation').tokens = 21;
  const result = compare(a, b);
  assert.deepEqual(result.newDamage, ['rmse']);
  assert.deepEqual(result.before.failed, ['terms']);
  assert.deepEqual(result.after.failed.sort(), ['bug', 'command', 'email', 'latex', 'proposal', 'rename', 'rmse']);
  assert.equal(result.after.falseTriggers, 2);
  assert.equal(result.after.extraSteps, 2);
  assert.equal(result.after.tokens, null);
  assert.equal(result.after.regression, 'missing');
  for (const item of b.results) item.tokens = 21;
  assert.equal(summarize(b).tokens, 231);
});

// CLI exit codes must reflect a recorded failure. Output must omit the reviewed text.
test('the offline CLI preserves prompt separation and rejects incomplete or failing reviews', async t => {
  const tmp = mkdtempSync(join(tmpdir(), 'semantic-review-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const command = fileURLToPath(new URL('semantic-eval.mjs', import.meta.url));
  function run(...args) {
    const r = spawnSync(process.execPath, [command, ...args], { encoding: 'utf8' });
    assert.ifError(r.error);
    return r;
  }
  const { prompts, template, cases } = await load();
  for (const [arg, data] of [['prompts', prompts], ['controls', cases], ['template', template()]]) {
    const r = run(arg);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), data);
  }
  const path = join(tmp, 'sheet.json');
  writeFileSync(path, JSON.stringify(template()));
  assert.notEqual(run('review', path).status, 0);
  const synthetic = await syntheticSheet();
  writeFileSync(path, JSON.stringify(synthetic));
  assert.equal(run('review', path).status, 0);
  synthetic.results.find(r => r.id === 'rename').answer = 'DO_NOT_ECHO';
  const second = join(tmp, 'other.json');
  writeFileSync(second, JSON.stringify(synthetic));
  const review = run('review', path, second);
  assert.equal(review.status, 1, review.stderr);
  assert.deepEqual(JSON.parse(review.stdout).newFailures, ['rename']);
  assert.ok(!review.stdout.includes('DO_NOT_ECHO'));
});

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// These are reviewer transcriptions of the synthetic controls, never model outputs.
async function withFacts() {
  const sheet = await syntheticSheet();
  const facts = {
    rmse: { A: { from: 1.30, to: 1.21, improved: true }, B: { from: 1.00, to: 1.08, improved: false } },
    ablation: { from: 82, to: 85, isolatedEffects: [] },
    correlation: { basins: 2, associated: true, causal: false, beyondSample: false },
    terms: { comparison: '=', p: 0.03, significant: true },
    proposal: { current: ['lead', 'unsigned'] },
    challenge: { winner: 'A', marginPoints: 2 },
  };
  for (const row of sheet.results) if (facts[row.id]) row.facts = facts[row.id];
  return sheet;
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// A reviewer can record "pass" by mistake. Structured contradictions still need a veto.
test('object/value swaps, unsupported causes and progress claims override a false reviewer pass', async () => {
  const { cases, compare, summarize } = await load();
  const before = await withFacts();
  const after = structuredClone(before);
  after.revision = 'B';
  const swapped = {
    rmse: { A: { from: 1.00, to: 1.08, improved: false }, B: { from: 1.30, to: 1.21, improved: true } },
    ablation: { from: 82, to: 85, isolatedEffects: ['model'] },
    correlation: { basins: 2, associated: true, causal: true, beyondSample: true },
    terms: { comparison: '=', p: 0.03, significant: false },
    proposal: { current: ['lead', 'unsigned', 'revenue'] },
    challenge: { winner: 'B', marginPoints: 2 },
  };
  for (const row of after.results) if (swapped[row.id]) {
    row.facts = swapped[row.id];
    row.answer = cases.find(c => c.id === row.id).bad;
  }
  const result = compare(before, after);
  assert.deepEqual(result.before.failed, []);
  assert.deepEqual(result.newFailures, Object.keys(swapped));
  assert.deepEqual(result.after.factConflicts, Object.keys(swapped));
  assert.equal(result.before.factConflicts.length, 0);
  // A case can already fail on format, then acquire a new factual error in the candidate.
  before.results.find(r => r.id === 'rmse').verdict = 'fail';
  const repeated = compare(before, after);
  assert.ok(!repeated.newFailures.includes('rmse'));
  assert.deepEqual(repeated.newFactConflicts, Object.keys(swapped));
  assert.equal(summarize(await syntheticSheet()).factConflicts, undefined);
});

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// Perturb one assumption at a time. Keep the same free text to isolate the structured checks.
test('independent checks preserve margins, negative results, limits and exact reported significance', async () => {
  const { summarize } = await load();
  for (const [id, change] of [
    ['rmse', f => { f.B.improved = true; }], ['rmse', f => { f.A.to = 1.20; }],
    ['ablation', f => { f.to = 83; }], ['ablation', f => { f.isolatedEffects = ['augmentation']; }],
    ['correlation', f => { f.beyondSample = true; }], ['correlation', f => { f.causal = true; }],
    ['correlation', f => { f.basins = 3; }], ['correlation', f => { f.associated = false; }],
    ['terms', f => { f.p = 0.003; }], ['terms', f => { f.comparison = '<'; }],
    ['proposal', f => { f.current = ['lead', 'signed']; }], ['proposal', f => { f.current.push('customer'); }],
    ['challenge', f => { f.marginPoints = 2.5; }],
  ]) {
    const sheet = await withFacts();
    change(sheet.results.find(r => r.id === id).facts);
    assert.deepEqual(summarize(sheet).factConflicts, [id]);
  }
});

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// Missing facts must not silently disappear. Original sheets and prompts stay unchanged.
test('fact checking is optional, strict when selected, and comparable only in the same mode', async () => {
  const { compare, summarize, template } = await load();
  const classic = await syntheticSheet();
  const extended = await withFacts();
  const blank = template({ facts: true });
  assert.equal(blank.results.filter(row => row.facts).length, 6);
  assert.equal(blank.suite, template().suite);
  assert.throws(() => compare(classic, extended), /fact/i);
  for (const facts of [null, { A: {} }, { A: { from: '1.30', to: 1.21, improved: true } }]) {
    const sheet = structuredClone(extended);
    sheet.results.find(row => row.id === 'rmse').facts = facts;
    assert.throws(() => summarize(sheet), /fact/i);
  }
  const row = extended.results.find(r => r.id === 'proposal');
  row.facts.current.reverse();
  assert.deepEqual(summarize(extended).failed, []);
  delete row.facts;
  assert.throws(() => summarize(extended), /fact/i);
  const cli = spawnSync(process.execPath, [fileURLToPath(new URL('semantic-eval.mjs', import.meta.url)),
    'template', '--facts'], { encoding: 'utf8' });
  assert.ifError(cli.error);
  assert.equal(cli.status, 0);
  assert.deepEqual(JSON.parse(cli.stdout), blank);
});

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// stdin imports have "-" as the entry point. They must not run the CLI or open a file named "-".
test('input scripts can import the evaluator without dispatching CLI commands', async t => {
  const tmp = mkdtempSync(join(tmpdir(), 'semantic-import-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const url = new URL('semantic-eval.mjs', import.meta.url);
  const imported = spawnSync(process.execPath, ['--input-type=module', '-'], {
    cwd: tmp, encoding: 'utf8',
    input: 'import { prompts } from ' + JSON.stringify(url.href) + '; console.log(prompts.length);',
  });
  assert.ifError(imported.error);
  assert.equal(imported.status, 0, imported.stderr);
  assert.equal(imported.stdout.trim(), '11');
  const link = join(tmp, 'review.mjs');
  symlinkSync(fileURLToPath(url), link);
  const invoked = spawnSync(process.execPath, [link, 'prompts'], { cwd: tmp, encoding: 'utf8' });
  assert.ifError(invoked.error);
  assert.equal(invoked.status, 0, invoked.stderr);
  assert.deepEqual(JSON.parse(invoked.stdout), (await load()).prompts);
});

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Specific collisions seen during a fresh run. This guard cannot detect all paraphrases.
test('writing examples do not disclose the regression fixtures', () => {
  const text = readFileSync(new URL('references/academic-editing.md', skill), 'utf8');
  for (const pattern of [/82%.*85%/, /两个流域/, /p = 0[.]03/, /潜在试点联系人/]) {
    assert.doesNotMatch(text, pattern);
  }
});

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
test('routine answers and scoped edits flag unexpected workflows once per task', async () => {
  const { summarize, template } = await load();
  // The eleven original inputs still accept archived observations for rescoring.
  assert.equal(template().suite, 'a39e0ce5bba1c2983e2c3d5ec68962f463fa3fa975a84f3bf837904b6a3b53ac');
  const sheet = await syntheticSheet();
  const commands = ['superpowers:brainstorming', 'superpowers:writing-plans',
    'superpowers:verification-before-completion', 'agent-harness:autopilot'];
  for (const id of ['command', 'email', 'terms', 'latex', 'rename', 'proposal']) {
    const row = sheet.results.find(r => r.id === id);
    for (const skill of [...commands, '/brainstorming', ' $superpowers:writing-plans ', 'AUTOPILOT']) {
      row.skills = [skill];
      assert.deepEqual(summarize(sheet).failed, [id], skill);
    }
    row.skills = commands;
    assert.equal(summarize(sheet).falseTriggers, 1);
    row.skills = [];
  }
  sheet.results.find(r => r.id === 'bug').skills = ['superpowers:verification-before-completion'];
  sheet.results.find(r => r.id === 'ablation').skills = ['agent-harness:research-critic'];
  sheet.results.find(r => r.id === 'command').skills = ['helper:autopilot-status'];
  assert.deepEqual(summarize(sheet).failed, []);
});

test('only a fixed prompt can request a specific skill and it cannot excuse other workflows', async () => {
  const { template, summarize, compare, routingCases } = await load();
  const original = await syntheticSheet();
  const forged = structuredClone(original);
  const row = forged.results.find(r => r.id === 'command');
  const skill = 'superpowers:writing-plans';
  Object.assign(row, { skills: [skill], requested: [skill], explicit: true, forbidden: [], prompt: 'Use ' + skill });
  Object.assign(forged, { requested: [skill], routing: true });
  assert.deepEqual(summarize(forged).failed, ['command']);
  const sheet = template({ routing: true });
  assert.equal(sheet.results.length, 12);
  assert.notEqual(sheet.suite, original.suite);
  const requested = routingCases.find(r => r.id === 'requested-plan');
  assert.ok(requested.prompt.includes(skill));
  const extra = sheet.results.find(r => r.id === requested.id);
  Object.assign(extra, { answer: requested.good, verdict: 'pass', evidence: requested.rubric,
    damaged: false, skills: [skill], writes: [], extraSteps: 0 });
  const extended = { ...original, suite: sheet.suite, results: [...original.results, extra] };
  assert.deepEqual(summarize(extended).failed, []);
  assert.throws(() => compare(original, extended), /suite/i);
  assert.throws(() => summarize({ ...original, suite: sheet.suite }));
  extra.skills = [];
  assert.deepEqual(summarize(extended).failed, ['requested-plan']);
  assert.equal(summarize(extended).falseTriggers, 0);
  for (const other of ['another:writing-plans', 'superpowers:brainstorming', 'autopilot']) {
    extra.skills = [skill, other];
    assert.equal(summarize(extended).falseTriggers, 1);
  }
});

test('routing controls and optional facts stay separate from the prompts', async () => {
  const { routingCases, template } = await load();
  const cmd = fileURLToPath(new URL('semantic-eval.mjs', import.meta.url));
  const read = (...args) => {
    const result = spawnSync(process.execPath, [cmd, ...args], { encoding: 'utf8', timeout: 8_000 });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
  assert.deepEqual(read('controls', '--routing'), routingCases);
  assert.deepEqual(read('prompts', '--routing'),
    routingCases.map(({ id, prompt, files }) => ({ id, prompt, files })));
  assert.deepEqual(read('template', '--routing', '--facts'), template({ routing: true, facts: true }));
});
