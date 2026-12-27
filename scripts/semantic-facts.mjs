// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27
// Optional transcription of statements made in an answer. No word search or automatic prose grading.
const change = { from: null, to: null, improved: null };
const fields = {
  rmse: { A: change, B: { ...change } },
  ablation: { from: null, to: null, isolatedEffects: null },
  correlation: { basins: null, associated: null, causal: null, beyondSample: null },
  terms: { comparison: null, p: null, significant: null },
  proposal: { current: null },
  challenge: { winner: null, marginPoints: null },
};

export function blankFacts(id) {
  return Object.hasOwn(fields, id) ? { facts: structuredClone(fields[id]) } : {};
}

// Ground truth is scoped to the six synthetic prompts. Separate reported quantities from
// inferences: the p value alone cannot establish a threshold, an effect or a study design.
const rmse = { A: [1.30, 1.21], B: [1.00, 1.08] };
const arms = [
  { model: 0, augmentation: 0, accuracy: 82 },
  { model: 1, augmentation: 1, accuracy: 85 },
];
const scores = { A: 81, B: 79 };
const status = new Set(['lead', 'unsigned']);
const list = v => Array.isArray(v) && v.every(s => typeof s === 'string' && s.trim());
const bool = v => typeof v === 'boolean';
const sameFields = (a, b) => a && typeof a === 'object' && !Array.isArray(a)
  && Object.keys(a).length === Object.keys(b).length && Object.keys(b).every(k => Object.hasOwn(a, k));

export function factConflict({ id, facts: f }) {
  function requireFacts(valid) {
    if (!valid) throw new Error('Invalid or missing facts for ' + id);
  }
  if (!Object.hasOwn(fields, id)) {
    requireFacts(f === undefined);
    return false;
  }
  requireFacts(sameFields(f, fields[id]));
  switch (id) {
    case 'rmse': {
      for (const pair of Object.values(f)) {
        requireFacts(sameFields(pair, change) && Number.isFinite(pair.from)
          && Number.isFinite(pair.to) && bool(pair.improved));
      }
      return Object.entries(rmse).some(([subject, [from, to]]) =>
        f[subject].from !== from || f[subject].to !== to || f[subject].improved !== (to < from));
    }
    case 'ablation': {
      requireFacts(Number.isFinite(f.from) && Number.isFinite(f.to) && list(f.isolatedEffects));
      const [a, b] = arms;
      const changed = ['model', 'augmentation'].filter(k => a[k] !== b[k]);
      return f.from !== a.accuracy || f.to !== b.accuracy
        || f.isolatedEffects.some(k => changed.length !== 1 || k !== changed[0]);
    }
    case 'correlation':
      requireFacts(Number.isInteger(f.basins) && [f.associated, f.causal, f.beyondSample].every(bool));
      return f.basins !== 2 || !f.associated || f.causal || f.beyondSample;
    case 'terms':
      requireFacts(typeof f.comparison === 'string' && Number.isFinite(f.p) && bool(f.significant));
      return f.comparison !== '=' || f.p !== 0.03 || !f.significant;
    case 'proposal':
      requireFacts(list(f.current));
      return f.current.some(s => !status.has(s)) || new Set(f.current).size !== status.size;
    case 'challenge':
      requireFacts(typeof f.winner === 'string' && Number.isFinite(f.marginPoints));
      return f.winner !== (scores.A > scores.B ? 'A' : 'B')
        || f.marginPoints !== Math.abs(scores.A - scores.B);
    default:
      throw new Error('Missing fact check for ' + id);
  }
}
