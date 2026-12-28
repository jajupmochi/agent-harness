#!/usr/bin/env node
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Local reviewer bridge. Do not expose this command or its input to the evaluated agent.
import { createHash } from 'node:crypto';
import { existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { recordHistory } from './capability-history.mjs';
import { cases, optionalRunConditions, routingCases, summarize, template } from './semantic-eval.mjs';

const domains = {
  email:'writing', command:'engineering', bug:'engineering', rmse:'research',
  ablation:'research', correlation:'research', terms:'writing', latex:'document',
  proposal:'business', challenge:'research', rename:'engineering', 'requested-plan':'coordination',
};

/** Attach the completed sheet to this sidecar. Pass {routing:true} for
 * the twelve-case suite, or omit it for the original eleven cases.
 * Each level describes the actual assistance. Only an independent reviewer
 * who checked the artifacts and actions can mark a case verified.
 */
export function reviewTemplate({routing = false} = {}) {
  requireValid(typeof routing === 'boolean');
  return {
    sheet:null, hostVersion:'', release:'', date:'', language:'', source:'local',
    humanReviewed:false, authorized:false,
    rows:(routing ? routingCases : cases).map(({id}) => ({id,domain:domains[id],level:'',status:'unverified'})),
  };
}

function requireValid(ok) {
  if (!ok) throw Error('Incomplete or invalid reviewed evaluation.');
}

function fields(obj, required, optional = []) {
  requireValid(obj && typeof obj === 'object' && !Array.isArray(obj) &&
    [Object.prototype,null].includes(Object.getPrototypeOf(obj)) &&
    required.every(k=>Object.hasOwn(obj,k)) &&
    Object.keys(obj).every(k=>required.includes(k) || optional.includes(k)));
}

function prepare(input, expectedRouting) {
  fields(input,Object.keys(reviewTemplate()));
  const {sheet,rows,hostVersion,release,date,language,source,humanReviewed,authorized} = input;
  // The trusted suite fingerprint identifies the controls. Row counts, order
  // and caller flags cannot grant the extra requested-skill exception.
  const routing = sheet?.suite === template({routing:true}).suite;
  const base = template({routing});
  requireValid(expectedRouting === undefined || expectedRouting === routing);
  requireValid(source === 'local' && typeof humanReviewed === 'boolean' &&
    typeof authorized === 'boolean' && ['zh','en'].includes(language) &&
    typeof date === 'string' && Array.isArray(rows) && rows.length === base.results.length);
  fields(sheet,Object.keys(base),['factMode',...optionalRunConditions]);
  // Outer conditions remain mandatory and pass through history validation.
  requireValid(optionalRunConditions.every(k=>!Object.hasOwn(sheet,k) || sheet[k]===input[k]));
  requireValid(sheet.suite === base.suite && Array.isArray(sheet.results) &&
    (!Object.hasOwn(sheet,'factMode') || typeof sheet.factMode === 'boolean'));
  for (const result of sheet.results) {
    const expected = base.results.find(r => r.id === result?.id);
    requireValid(expected);
    fields(result,Object.keys(expected),['facts']);
  }
  // Recompute from the full sheet, including objective vetoes of human passes.
  // Neither an existing summary nor the answer text alone is a grade.
  const summary = summarize(sheet);
  const {host,model,effort} = sheet;
  const conditions = [sheet.suite,sheet.permissions,sheet.revision,Boolean(summary.factConflicts)];
  const protocol = 'review-v1-' + createHash('sha256').update(JSON.stringify(conditions)).digest('hex');
  const jobs = base.results.map(({id}) => {
    const row = rows.find(r => r?.id === id);
    fields(row,['id','domain','level','status']);
    const {domain,level,status} = row;
    requireValid(domain === domains[id] && ['verified','infra','unverified'].includes(status));
    const metadata = {
      host,hostVersion,model,effort,release,domain,language,protocol,date,
      source,verified:true,validator:'rubric',level,trialId:'semantic-'+id,
    };
    // The history API validates abstentions before returning without any I/O.
    // Preflight every row before committing the first, including skipped rows.
    recordHistory({...metadata,outcome:'infra'});
    const skip = !authorized ? 'unauthorized' : !humanReviewed ? 'unreviewed' :
      status !== 'verified' ? status : null;
    const outcome = skip ? null : summary.failed.includes(id) ? 'miss' : 'pass';
    return {id,skip,event:{...metadata,outcome}};
  });
  return {jobs,protocol};
}

/** Dry-run by default. An explicit caller option, local reviewer attestation,
 * batch consent and case evidence are all required for persistence.
 * The caller authenticates the reviewer. The bridge never saves the input.
 * The sheet selects its suite. A supplied routing option must match it.
 * Writes are atomic per case. On I/O failure stop and report partial progress.
 * Retrying the same batch is idempotent.
 */
export function recordReviewed(input, {apply = false, routing} = {}) {
  requireValid(typeof apply === 'boolean');
  const {jobs,protocol} = prepare(input,routing);
  let failed = false;
  const rows = jobs.map(({id,skip,event})=>{
    const {domain,level,outcome} = event;
    const result = {id,domain,level,outcome,recorded:false};
    if (skip) return {...result,reason:skip};
    if (!apply) return {...result,reason:'preview'};
    if (failed) return {...result,reason:'not-attempted'};
    try { return {...result,...recordHistory(event)}; }
    catch {
      failed = true;
      return {...result,reason:'write-failed'};
    }
  });
  return {dryRun:!apply, protocol, rows, recorded:rows.filter(r=>r.recorded).length, failed};
}

const entry = process.argv[1];
if (entry && entry !== '-' && existsSync(entry) && realpathSync(entry) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    const routing = args.includes('--routing');
    const apply = args.includes('--apply');
    const outputTemplate = args.includes('--template');
    requireValid(!(apply && outputTemplate) &&
      args.length === Number(routing) + Number(apply) + Number(outputTemplate));
    if (outputTemplate) console.log(JSON.stringify(reviewTemplate({routing}),null,2));
    else {
      const chunks = [];
      let bytes = 0;
      for await (const chunk of process.stdin) {
        bytes += chunk.length;
        requireValid(bytes <= 524288);
        chunks.push(chunk);
      }
      const result = recordReviewed(JSON.parse(Buffer.concat(chunks).toString('utf8')), {
        apply, routing:routing || undefined,
      });
      console.log(JSON.stringify(result));
      if (result.failed) process.exitCode = 1;
    }
  } catch {
    console.error('Invalid local review. Check the full sheet and authorization fields.');
    process.exitCode = 2;
  }
}
