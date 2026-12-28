// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Pure advice for a host that has already identified the task. Never run a tool by its name.
import {realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {selectSupport} from './capability-support.mjs';

// The keys describe deliverables. A known skill may narrow an ambiguous task,
// but never selects a provider or authorizes a side effect.
export const domains = {
  'setup': ['Check the effective host, existing entry points and ownership before changing setup.',
    'Preview only the requested merge in a disposable home. Test discovery, opt-outs and idempotence. Preserve local edits and explicit trust decisions.',
    'init-agent-config init-codex-config agent-config-adapter'],
  'discovery': ['Look up only the relevant host features, available tools or trusted version snapshots.',
    'Compare one capability with its installed version. Label missing or stale evidence. Confirm an executable route with a small safe check before relying on it.',
    'agent-harness-general agent-update-watcher autoresearch-toolfinder tui-installer'],
  'continuity': ['Use existing, authorized state only when a handoff or recurrence needs it.',
    'Identify the exact work, stable ID and stopping condition. Verify a preview. Require separate authority for persistent data, timers and transfers.',
    'autopilot claude-desktop-sessions long-running-tasks memory-flywheel end-of-turn-marker'],
  'coordination': ['Identify dependencies and isolate independent work only where it helps.',
    'Start with the blocking input and a verifiable milestone. Use permitted parallelism only for independent pieces and reconcile conflicting results.',
    'task-orchestrator task-relationship-analysis'],
  'engineering': ['Use the project’s test runner, compiler or profiler for the change at hand.',
    'Reproduce one failure, isolate its cause, run a focused regression and inspect the changed output and skipped tests. Expand checks when impact is broad.',
    'code-verifier verify-template'],
  'research': ['Match the claim to the study design, primary evidence and independent unit.',
    'Trace one result back to inputs, test leakage or a rival explanation and compare like with like. Preserve uncertainty and negative results.',
    'research-critic'],
  'writing': ['Use the original structure, audience and source evidence to choose the edit.',
    'Protect figures, examples, history, citations, units and the author’s deletions. Compare the diff and rendered text. Limit a field answer to that field.',
    'doc-writing prompt-library'],
  'operations': ['Identify the actual target using read-only system evidence.',
    'Check scope and recent state from two independent signals. Identify reversible options and verify the result. Separate diagnosis from deletion, repair or privileged changes.',
    'system-cleanup linux-freeze-triage'],
  'privacy': ['Minimize disclosure, including diagnostics and previews.',
    'Check destinations and the exact diff locally. Report categories and locations without secret values. Verify a synthetic positive and a clean control.',
    'privacy-redact'],
  'design': ['Match the source and target medium. Consider design variables, SVG, live layout or a scene renderer.',
    'Read just the requested node or state. For implementation, test fidelity, keyboard access, layout and intended motion on the target. Keep intentional overlays.',
    'figma-authoring-constraints figma-design-fetch verify-visual preview-template'],
  'render': ['For physical geometry and optics, consider a scene renderer such as Blender. For encoding, consider FFmpeg.',
    'Check available renderers, prototype one representative view and inspect lighting, occlusion and materials. For motion, check timing and continuity. Reopen the requested source or export.'],
  'interactive': ['For real-time interaction, consider the project stack, SVG, Canvas, Three.js, WebGL or WebGPU.',
    'Test one actual interaction, rendering and frame budget on the target. Verify input alternatives and a fallback when a dependency or GPU is unavailable.'],
  'data': ['Choose a scoped query, local SQL or a dataframe operation that preserves data semantics.',
    'Check keys, nulls, time zones and denominators on a small sample. Reconcile a result independently. Avoid persistent copies or whole-warehouse scans by default.'],
  'business': ['Use authoritative evidence and a reproducible calculation in the audience’s currency.',
    'Check a source date, unit and formula. Separate assumptions and sensitivity from observed facts. Exclude unconfirmed funding from the base case.'],
  'document': ['Choose an editable native format, a typesetter or a renderer according to the requested output.',
    'Inspect one representative table, figure and page. Verify equations, links, overflow and editability in the final format.'],
  'ml': ['Match model interfaces, memory and evaluation constraints to the local stack.',
    'Confirm a minimal input and expected output on synthetic data. Check resource costs and baselines before scaling. Do not execute untrusted code.'],
  'media': ['Consider source-native editing, a timeline or a suitable authorized generation tool for the target medium.',
    'Verify rights, permitted providers and costs. Test a small excerpt or storyboard for continuity and fidelity, then check the requested export.'],
  'integration': ['Prefer an existing scoped connector or a documented interface when it adds access or accuracy.',
    'Check the exact resource, authorization and schema with a minimal read. Separate preview from external action. Verify the resulting state without repeating a write.'],
  'generic': ['Choose an available capability only if it materially improves the deliverable.',
    'Identify the acceptance criterion. Check one representative result, diagnose any gap and try a suitable alternative within scope.']
};
const skillDomains = new Map(Object.entries(domains).flatMap(([key,[,,names]]) =>
  names ? names.split(' ').map(name=>[name,key]) : []));
export function guide(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('invalid input');
  const domain = input.domain ?? skillDomains.get(input.skill) ?? 'generic';
  if (typeof domain !== 'string' || !Object.hasOwn(domains,domain)) throw Error('invalid domain');
  const support = selectSupport({...input,domain});
  const [cue, check] = domains[domain];
  return {...support, domain, advice: support.level === 'native' ? '' :
    support.level === 'hint' ? cue : cue + ' ' + check};
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.stdin.setEncoding('utf8');
    let input = '';
    for await (const chunk of process.stdin) {
      input += chunk;
      if (input.length > 2_000_000) throw new RangeError();
    }
    console.log(JSON.stringify(guide(JSON.parse(input))));
  }
  catch { console.error('Invalid capability request. Check the domain and calibration fields.'); process.exitCode=2; }
}
