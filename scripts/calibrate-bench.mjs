#!/usr/bin/env node
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Trusted local runner only. Keep the answer key and write permission outside the evaluated agent.
import { existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { score } from './capability-bench.mjs';
import { recordHistory } from './capability-history.mjs';

const seed = 20261228;
const context = ['model','host','hostVersion','effort','release','date'];

function check(ok) {
  if (!ok) throw new TypeError('Invalid local calibration input.');
}

function fields(value, required, optional = []) {
  check(value && typeof value === 'object' && !Array.isArray(value) &&
    [Object.prototype,null].includes(Object.getPrototypeOf(value)) &&
    required.every(k=>Object.hasOwn(value,k)) &&
    Object.keys(value).every(k=>required.includes(k) || optional.includes(k)));
}

function prepare(input, protocol, transfer, rotate) {
  fields(input,[...context,'records']);
  check(context.every(k=>typeof input[k]==='string'));
  const { records } = input;
  check(Array.isArray(records) && records.length>0);
  for (const row of records) {
    fields(row,['id'],['answer','truncated','infra']);
    if (Object.hasOwn(row,'answer')) check(typeof row.answer==='string' && row.answer.length<=8192);
    else check(row.infra===true || row.truncated===true);
  }
  // Reconstruct the paper locally. All task metadata and decisions come from
  // the fixed scorer, never from the submitted answers or a supplied score.
  const paper = score(records,seed,transfer,rotate);
  // Three positions measure one choice. Never fall back to individual rounds.
  const results = rotate ? paper.consensus : paper.results;
  check(Array.isArray(results) && results.length>0);
  const run = Object.fromEntries(context.map(k=>[k,input[k]]));
  return results.map(({id,trialId,domain,language,level,simple,status})=>{
    const event = {
      ...run, protocol, trialId, domain, language, level,
      validator:'exact', source:'local', verified:true,
    };
    // History validates even an abstention but performs no I/O for it.
    // Finish preflight of the entire batch before attempting any write.
    recordHistory({...event,outcome:'infra'});
    const outcome = simple ? null : status==='correct' ? 'pass' : status==='incorrect' ? 'miss' : null;
    const skip = simple ? 'simple' : outcome ? null : status;
    check((!skip && outcome) || ['simple','infra','format','truncated','unstable','incomplete'].includes(skip));
    return { id, skip, event:{...event,outcome} };
  });
}

/**
 * Preview by default. The trusted caller supplies the actual runtime metadata,
 * UTC run date and execution flags. Paired levels share a case ID. Storage is
 * atomic per eligible observation. Stop on I/O failure and replay unchanged
 * input safely. Return no prompts, answers, answer keys or runtime identifiers.
 */
export function calibrateBench(input, options = {}) {
  fields(options,[],['apply','transfer','rotate']);
  const { apply = false, transfer = false, rotate = false } = options;
  check(typeof apply==='boolean' && typeof transfer==='boolean' && typeof rotate==='boolean');
  const protocol = (transfer ? 'transfer' : 'selection') + (rotate ? '-rotated-v1' : '-v1');
  const jobs = prepare(input, protocol, transfer, rotate);
  let failed = false;
  const rows = jobs.map(({id,skip,event})=>{
    const {domain,language,level,outcome} = event;
    const row = {id,domain,language,level,outcome,recorded:false};
    if (skip) return {...row,reason:skip};
    if (!apply) return {...row,reason:'preview'};
    if (failed) return {...row,reason:'not-attempted'};
    try { return {...row,...recordHistory(event)}; }
    catch {
      failed = true;
      return {...row,reason:'write-failed'};
    }
  });
  const skipped = rows.filter(r=>r.outcome===null).length;
  return {
    dryRun:!apply, protocol, total:rows.length, eligible:rows.length-skipped,
    recorded:rows.filter(r=>r.recorded).length,
    duplicates:rows.filter(r=>r.reason==='duplicate').length, skipped, failed, rows,
  };
}

const entry = process.argv[1];
if (entry && entry!=='-' && existsSync(entry) && realpathSync(entry)===fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    check(new Set(args).size===args.length && args.every(k=>['--apply','--transfer','--rotate'].includes(k)));
    const chunks = [];
    let bytes = 0;
    for await (const chunk of process.stdin) {
      bytes += chunk.length;
      check(bytes<=4*1024*1024);
      chunks.push(chunk);
    }
    const report = calibrateBench(JSON.parse(Buffer.concat(chunks).toString('utf8')), {
      apply:args.includes('--apply'), transfer:args.includes('--transfer'), rotate:args.includes('--rotate'),
    });
    console.log(JSON.stringify(report));
    if (report.failed) process.exitCode = 1;
  } catch {
    console.error('Invalid benchmark batch. Supply local runtime fields and fixed-paper replies on stdin.');
    process.exitCode = 2;
  }
}
