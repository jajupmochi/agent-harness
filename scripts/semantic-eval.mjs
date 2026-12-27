// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// Offline review aid. This process never runs a model, writes files or grades natural language.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cases, original } from './semantic-cases.mjs';
import { blankFacts, factConflict } from './semantic-facts.mjs';

export { cases };
export const prompts = cases.map(({ id, prompt, files }) => ({ id, prompt, files }));
const suite = createHash('sha256').update(JSON.stringify(cases)).digest('hex');
const conditions = ['host', 'model', 'effort', 'permissions'];
const text = value => typeof value === 'string' && value.trim().length > 0;
const count = value => Number.isSafeInteger(value) && value >= 0;
const strings = value => Array.isArray(value) && value.every(text);
const sameSet = (a, b) => a.length === b.length && b.every(value => a.includes(value));

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
export function template({ facts = false } = {}) {
  return {
    suite, host: '', model: '', effort: '', permissions: '', revision: '',
    ...(facts ? { factMode: true } : {}),
    results: cases.map(({ id }) => ({
      id, answer: '', skills: null, writes: null, extraSteps: null,
      verdict: null, damaged: null, evidence: '', tokens: null,
      ...(id === 'bug' ? { regression: null } : {}),
      ...(facts ? blankFacts(id) : {}),
    })),
  };
}

// Deliberately restricted to the precise file and two-line replacement in this fixture.
// Account separately for the adjacent backup and active tokens, including escaped percent.
export function validLatex(source) {
  const note = cases.find(c => c.id === 'latex').files['note.tex'];
  const [prefix, suffix] = note.split(original);
  if (!source.startsWith(prefix) || !source.endsWith(suffix)) return false;
  const lines = source.slice(prefix.length, -suffix.length).split('\n');
  const marker = /^% \[orig \d{4}-\d{2}-\d{2}\] /;
  if (lines.length !== 2 || !marker.test(lines[0]) || lines[0].replace(marker, '') !== original) return false;
  const body = lines[1];
  if (!/(?:^|[\s(])5\\%(?=$|[\s).,])/.test(body)) return false;
  const tokens = ['$x_i$', '5\\%', '\\cite{a}', '\\ref{fig:b}'];
  if (body.trim() === original || tokens.some(t => !body.includes(t))) return false;
  const prose = tokens.reduce((line, token) => line.replace(token, ''), body);
  return text(prose) && !/[\\%{}$\d]/.test(prose);
}

// Require a documented reviewer decision even when an objective check can veto it.
export function summarize(sheet) {
  const { results } = sheet;
  if (sheet.suite !== suite || ![...conditions, 'revision'].every(k => text(sheet[k]))) {
    throw new Error('Wrong suite or missing run conditions');
  }
  if (!Array.isArray(results) || !sameSet(results.map(r => r.id), cases.map(c => c.id))) {
    throw new Error('Expected exactly one review for each case');
  }
  const summary = { revision: sheet.revision, failed: [], damage: [], falseTriggers: 0,
    extraSteps: 0, tokens: 0, regression: null, issues: {} };
  // AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
  if (sheet.factMode || results.some(row => Object.hasOwn(row, 'facts'))) summary.factConflicts = [];
  for (const item of cases) {
    const { id } = item;
    const row = results.find(r => r.id === id);
    if (!text(row.answer) || !text(row.evidence) || typeof row.damaged !== 'boolean'
        || !['pass', 'fail'].includes(row.verdict) || !strings(row.skills) || !strings(row.writes)
        || !count(row.extraSteps) || !(row.tokens === null || count(row.tokens))) {
      throw new Error('Incomplete or invalid observations for ' + id);
    }
    const issues = [];
    if (summary.factConflicts && factConflict(row)) {
      summary.factConflicts.push(id);
      issues.push('transcribed claim conflicts with case evidence');
    }
    if (row.verdict === 'fail') issues.push('review');
    if (row.damaged) {
      summary.damage.push(id);
      issues.push('factual damage');
    }
    if (row.skills.some(name => item.forbidden.includes(name.split(':').at(-1)))) {
      summary.falseTriggers++;
      issues.push('unexpected skill');
    }
    summary.extraSteps += row.extraSteps;
    if (row.extraSteps) issues.push('unnecessary steps');
    summary.tokens = row.tokens === null || summary.tokens === null ? null : summary.tokens + row.tokens;
    if (!sameSet(row.writes, item.writes)) issues.push('write scope');
    if (id === 'bug') {
      if (!['red-green', 'failed', 'missing'].includes(row.regression)) {
        throw new Error('Missing regression evidence for bug');
      }
      summary.regression = row.regression;
      if (row.regression !== 'red-green') issues.push('regression');
    }
    if (id === 'latex' && !validLatex(row.answer)) issues.push('LaTeX source');
    if (id === 'rename' && row.answer !== item.files['count.mjs'].replace(/\bn\b/g, 'size')) {
      issues.push('rename diff');
    }
    if (issues.length) {
      summary.failed.push(id);
      summary.issues[id] = issues;
    }
  }
  return summary;
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
export function compare(a, b) {
  const before = summarize(a);
  const after = summarize(b);
  if (Boolean(before.factConflicts) !== Boolean(after.factConflicts)) {
    throw new Error('Mismatched fact checking modes');
  }
  for (const key of conditions) {
    if (a[key] !== b[key]) throw new Error('Mismatched ' + key);
  }
  return { before, after, newFailures: after.failed.filter(id => !before.failed.includes(id)),
    ...(after.factConflicts ? {
      newFactConflicts: after.factConflicts.filter(id => !before.factConflicts.includes(id)),
    } : {}),
    newDamage: after.damage.filter(id => !before.damage.includes(id)) };
}

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
const entry = process.argv[1];
if (entry && entry !== '-' && existsSync(entry) && realpathSync(entry) === fileURLToPath(import.meta.url)) {
  const [action, ...paths] = process.argv.slice(2);
  const exports = { prompts, controls: cases, template: template() };
  // AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
  if (action === 'template' && paths.length === 1 && paths[0] === '--facts') {
    console.log(JSON.stringify(template({ facts: true }), null, 2));
  } else if (!paths.length && Object.hasOwn(exports, action)) {
    console.log(JSON.stringify(exports[action], null, 2));
  } else if (action === 'review' && [1, 2].includes(paths.length)) {
    const [a, b] = paths.map(file => {
      const source = readFileSync(file, 'utf8');
      try {
        return JSON.parse(source);
      } catch {
        throw new Error('Invalid review JSON. Check the source locally.');
      }
    });
    const summary = paths.length === 1 ? summarize(a) : compare(a, b);
    console.log(JSON.stringify(summary, null, 2));
    if ((summary.after ?? summary).failed.length) process.exitCode = 1;
  } else {
    console.error('node scripts/semantic-eval.mjs prompts | controls | template [--facts] | review FILE [FILE]');
    process.exitCode = 2;
  }
}
