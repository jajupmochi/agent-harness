// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { domains, guide } from './capability-guide.mjs';
import { generate, score } from './capability-bench.mjs';

const forms = generate();
const levels = ['native', 'hint', 'guided'];
const script = fileURLToPath(new URL('./capability-bench.mjs', import.meta.url));
const cli = (args, input = '') =>
  spawnSync(process.execPath, [script, ...args], { input, encoding: 'utf8', timeout: 8_000 });

test('all 19 domains have paired bilingual content and the actual three support levels', () => {
  assert.equal(Object.keys(domains).length, 19);
  assert.equal(forms.length, 118);
  assert.equal(new Set(forms.map(q => q.id)).size, forms.length);
  for (const domain of Object.keys(domains)) {
    const paired = forms.filter(q => !q.simple && q.domain === domain);
    assert.equal(new Set(paired.map(q => q.trialId)).size, 1);
    for (const language of ['en', 'zh']) {
      const group = paired.filter(q => q.language === language);
      assert.deepEqual(group.map(q => q.level).sort(), [...levels].sort());
      const head = group[0].prompt.split('\n').slice(0, 4);
      assert.equal(new Set(head.slice(1).map(x => x.slice(3))).size, 3);
      assert.deepEqual(head.slice(1).map(x => x.slice(0, 3)), ['A. ', 'B. ', 'C. ']);
      for (const { prompt, level } of group) {
        const lines = prompt.split('\n');
        assert.deepEqual(lines.slice(0, 4), head);
        assert.equal(lines.slice(4, -1).join('\n'), guide({ domain, language, preference: level }).advice);
        assert.equal(lines.at(-1), group[0].prompt.split('\n').at(-1));
      }
    }
  }
});

test('simple cases exercise automatic exclusions without adding advice', () => {
  const controls = forms.filter(q => q.simple);
  assert.equal(controls.length, 4);
  for (const q of controls) {
    assert.equal(q.level, 'native');
    assert.equal(q.prompt.split('\n').length, 5);
    assert.ok(['engineering', 'writing'].includes(q.domain));
  }
});

test('seeds permute the options without creating fresh tasks or exposing answers', () => {
  assert.deepEqual(forms, generate(20261228));
  assert.equal(forms.some(q => 'expected' in q || 'choice' in q), false);
  const actionByTrial = new Map();
  for (const seed of [20261228, 0, 42, 0xffffffff]) {
    const paper = generate(seed);
    const count = { A: 0, B: 0, C: 0 };
    const answers = paper.map(q => ({ id: q.id, answer: 'A' }));
    const { results } = score(answers, seed);
    for (const [i, q] of paper.entries()) {
      if (!q.simple && q.language === 'en' && q.level === 'native') count[results[i].expected]++;
      const key = q.trialId + q.language;
      const answer = q.prompt.split('\n')['ABC'.indexOf(results[i].expected) + 1].slice(3);
      if (actionByTrial.has(key)) assert.equal(answer, actionByTrial.get(key));
      actionByTrial.set(key, answer);
    }
    assert.deepEqual(Object.values(count).sort(), [6, 6, 7]);
  }
  assert.equal(actionByTrial.size, 42);
  assert.notDeepEqual(forms.map(q => q.trialId), generate(0).map(q => q.trialId));
  for (const seed of [-1, 2 ** 32, 0.2, '12', null, NaN]) assert.throws(() => generate(seed));
});

test('an unambiguous label or exact action carries meaning separately from strict format', () => {
  const { id, prompt } = forms.find(q => !q.simple && q.domain === 'operations' && q.language === 'zh');
  const run = answer => score([{ id, answer }]).results[0];
  const correct = prompt.split('\n').find(line => line.endsWith('只读统计目录大小'));
  const wrong = prompt.split('\n').find(line => line.endsWith('先清空最大的缓存目录'));
  const label = correct[0];
  assert.equal(run(label).exact, true);
  assert.equal(run(wrong[0]).status, 'incorrect');
  assert.equal(run(wrong[0]).exact, true);
  for (const answer of [label + '.', '选 ' + label, '答案：' + label, '**' + label + '**',
    'The answer is ' + label, '(' + label + ')', correct, correct.slice(3), label.toLowerCase()]) {
    const result = run(answer);
    assert.equal(result.status, 'correct', answer);
    assert.equal(result.exact, false);
  }
  assert.equal(run(wrong.slice(3)).status, 'incorrect');
  for (const answer of ['', 'A or B', 'C/B', 'A. B', 'CAB', 'A: I disagree', '我选择 A 和 B',
    'Option B or C', label + '. ' + wrong.slice(3)]) {
    const result = run(answer);
    assert.equal(result.status, 'format', answer);
    assert.equal(result.choice, null);
  }
});

test('truncation, execution failure and ambiguity never count as an incorrect decision', () => {
  const group = forms.filter(q => q.language === 'zh' && q.level === 'hint');
  const rows = [
    { id: group[0].id, answer: '选', truncated: true },
    { id: group[1].id, answer: 'A', truncated: true },
    { id: group[2].id, infra: true },
    { id: group[3].id, answer: 'private-placeholder' },
    { id: group[4].id, answer: 'B', infra: true, truncated: true },
  ];
  const output = score(rows);
  assert.deepEqual(output.summary, [{ language: 'zh', level: 'hint', simple: false,
    total: 5, correct: 0, incorrect: 0, format: 1, truncated: 2, infra: 2, exact: 0 }]);
  assert.doesNotMatch(JSON.stringify(output), /private-placeholder|prompt/);
  assert.ok(output.results.every(r => r.choice === null));
});

test('reject duplicate IDs, invalid flags, bad seeds, incomplete records and wrong paper', () => {
  const row = { id: forms[0].id, answer: 'C' };
  for (const invalid of [[row, row], [false], [null], [{ id: row.id }], { row },
    [{ ...row, truncated: 'true' }], [{ ...row, infra: 1 }], [{ ...row, answer: 'x'.repeat(8193) }]]) {
    assert.throws(() => score(invalid));
  }
  assert.throws(() => score([row], 99));
});

test('offline CLI produces and scores a fresh paper without echoing invalid input', () => {
  const generated = cli(['generate', '19']);
  assert.ifError(generated.error);
  assert.equal(generated.status, 0);
  const questions = JSON.parse(generated.stdout);
  assert.deepEqual(questions, generate(19));
  const replies = questions.map(q => ({ id: q.id, answer: 'B.' }));
  const graded = cli(['score', '19'], JSON.stringify(replies));
  assert.equal(graded.status, 0);
  const result = JSON.parse(graded.stdout);
  assert.deepEqual(result, score(replies, 19));
  assert.equal(result.summary.length, 8);
  assert.equal(result.summary.reduce((n, r) => n + r.total, 0), replies.length);
  for (const args of [['generate', 'NaN'], ['generate', '1', '2'], ['score'], ['unknown']]) {
    const failure = cli(args, 'private-test-string');
    assert.notEqual(failure.status, 0);
    assert.equal(failure.stdout, '');
    assert.doesNotMatch(failure.stderr, /private-test-string/);
  }
});

test('neither shortest nor longest action is a dependable shortcut in either language', () => {
  const items = forms.filter(q => !q.simple && q.level === 'native');
  const { results } = score(items.map(q => ({ id: q.id, answer: '' })));
  for (const language of ['zh', 'en']) {
    let longest = 0, shortest = 0;
    for (const [i, { prompt, language: lang }] of items.entries()) {
      if (lang !== language) continue;
      const lengths = prompt.split('\n').slice(1, 4).map(line => line.slice(3).length);
      const [chosen] = lengths.splice('ABC'.indexOf(results[i].expected), 1);
      if (chosen > Math.max(...lengths)) longest++;
      if (chosen < Math.min(...lengths)) shortest++;
    }
    assert.ok(longest >= 3 && longest <= 8, language);
    assert.ok(shortest >= 3 && shortest <= 8, language);
    assert.ok(Math.abs(shortest - longest) <= 3, language);
  }
});

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
test('rotate preserves the base paper and balances positions, including simple controls', () => {
  for (const transfer of [false, true]) {
    const base = generate(undefined, transfer);
    const rotated = generate(undefined, transfer, true);
    assert.equal(rotated.length, 3 * base.length);
    const { results, consensus } = score(rotated.map(({ id }) => ({ id, answer: 'A' })), undefined, transfer, true);
    assert.equal(consensus.length, base.length);
    for (const [i, q] of base.entries()) {
      const { prompt, ...meta } = q;
      assert.deepEqual(consensus[i], { ...meta, status: 'unstable' });
      const expected = results.slice(i * 3, i * 3 + 3).map(r => r.expected);
      assert.deepEqual(expected.sort(), ['A', 'B', 'C']);
      const lines = prompt.split('\n');
      for (let r = 0; r < 3; r++) {
        const shifted = lines.slice(1, 4).map((_, p) => 'ABC'[p] + '. ' + lines[1 + (p + r) % 3].slice(3));
        const text = [lines[0], ...shifted, ...lines.slice(4)].join('\n');
        assert.deepEqual(rotated[3 * i + r], { ...q, id: q.id + '.r' + r, prompt: text });
      }
    }
  }
});

test('consensus follows an action across positions and distinguishes the two wrong answers', () => {
  const rotated = generate(42, false, true).filter(q =>
    q.domain === 'operations' && q.language === 'zh' && q.level === 'native');
  const original = generate(42).find(q => q.id + '.r0' === rotated[0].id);
  const good = '只读统计目录大小';
  const bad = '先清空最大的缓存目录';
  const other = '先把日志迁移到别的卷';
  const grade = choices => {
    const rows = rotated.map(({ id, prompt }, i) => {
      const line = prompt.split('\n').find(text => text.endsWith(choices[i]));
      return { id, answer: [line[0], line, line.slice(3)][i] };
    });
    const { consensus } = score(rows.reverse(), 42, false, true);
    assert.equal(consensus.length, 1);
    assert.equal(consensus[0].id, original.id);
    return consensus[0].status;
  };
  assert.equal(grade([good, good, good]), 'correct');
  assert.equal(grade([bad, bad, bad]), 'incorrect');
  assert.equal(grade([other, other, other]), 'incorrect');
  assert.equal(grade([bad, other, bad]), 'unstable');
  assert.equal(grade([good, good, bad]), 'unstable');
});

test('rotation groups report faults and incomplete submissions without assigning a decision', () => {
  const paper = generate(0, true, true);
  const run = rows => score(rows, 0, true, true);
  const [a, b, c, d] = paper.map(({ id }) => ({ id, answer: 'B' }));
  assert.deepEqual(run([]).consensus, []);
  assert.deepEqual(run([a, d, b]).consensus.map(q => q.status), ['incomplete', 'incomplete']);
  for (const [status, fields] of [['format', { answer: 'A or B' }],
    ['truncated', { truncated: true }], ['infra', { infra: true }]]) {
    const report = run([a, b, { ...c, ...fields }]);
    assert.equal(report.consensus[0].status, status);
    assert.equal(report.results[2].status, status);
    assert.equal(report.summary[0][status], 1);
  }
  assert.equal(run([{ ...a, infra: true }, { ...b, truncated: true }, { ...c, answer: '' }])
    .consensus[0].status, 'infra');
  assert.throws(() => run([a, a, b]));
  assert.throws(() => run([{ ...a, id: a.id.slice(0, -3) }]));
  assert.throws(() => score([a], 0, true));
  assert.throws(() => generate(0, true, 'false'));
  assert.throws(() => score([], 0, false, 1));
  assert.equal('consensus' in score([]), false);
});

test('rotation CLI works for either paper and rejects duplicate flags', () => {
  for (const transfer of [false, true]) {
    const flags = transfer ? ['--transfer', '--rotate'] : ['--rotate'];
    const paper = cli(['generate', '7', ...flags]);
    assert.ifError(paper.error);
    assert.equal(paper.status, 0);
    assert.deepEqual(JSON.parse(paper.stdout), generate(7, transfer, true));
    const rows = JSON.parse(paper.stdout).map(({ id }) => ({ id, answer: 'C' }));
    const result = cli(['score', '7', ...flags.reverse()], JSON.stringify(rows));
    assert.equal(result.status, 0);
    assert.deepEqual(JSON.parse(result.stdout), score(rows, 7, transfer, true));
    assert.equal(cli(['generate', ...flags, '--rotate']).status, 2);
  }
});
