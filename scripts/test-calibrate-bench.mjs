#!/usr/bin/env node
// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Synthetic cases only. Never read or write the actual user's evaluation state.
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { generate, score } from './capability-bench.mjs';
import { guideHistory } from './capability-history.mjs';
import { calibrateBench } from './calibrate-bench.mjs';

const script = fileURLToPath(new URL('./calibrate-bench.mjs', import.meta.url));
const apply = { apply: true };
const fields = {
  model:'fixture/私有模型', host:'private-runner', hostVersion:'fixture-2',
  effort:'none', release:'snapshot-fixture',
};
const day = age => new Date(Date.now()-age*86400000).toISOString().slice(0,10);
const batch = records => ({ ...fields, date:day(0), records });
const forms = generate();
const results = score(forms.map(({id})=>({id, answer:''}))).results;
const right = item => ({ id:item.id, answer:item.expected });
const wrong = item => ({ id:item.id, answer:item.expected === 'A' ? 'B' : 'A' });

function isolated(t) {
  const home = mkdtempSync(join(resolve(tmpdir()),'calibration-test-'));
  const previous = { HOME:process.env.HOME, XDG_STATE_HOME:process.env.XDG_STATE_HOME };
  process.env.HOME = home;
  process.env.XDG_STATE_HOME = join(home,'state');
  t.after(() => {
    for (const [key,value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    rmSync(home,{recursive:true,force:true});
  });
  return home;
}

function statePath(home) {
  const state = join(home,'state');
  const names = readdirSync(state);
  assert.equal(names.length, 1);
  const directory = join(state,names[0],'capability-history');
  assert.deepEqual(readdirSync(directory),['scores-v1.json']);
  return join(directory,'scores-v1.json');
}

test('default preview recomputes the fixed paper with no reads or writes to history',t=>{
  const home = isolated(t);
  const result = calibrateBench(batch(results.map(right)));
  assert.equal(result.protocol,'selection-v1');
  assert.equal(result.dryRun,true);
  assert.equal(result.recorded,0);
  assert.equal(result.total,118);
  assert.equal(result.eligible,114);
  assert.equal(result.skipped,4);
  assert.ok(result.rows.every(r=>r.reason==='preview' || r.reason==='simple'));
  assert.deepEqual(readdirSync(home),[]);
});

test('only explicit decisions vote, abstentions never become misses',t=>{
  const home = isolated(t);
  const a = results.filter(q=>!q.simple);
  const controls = results.filter(q=>q.simple);
  const data = batch([
    ...controls.map(wrong),
    { id:a[0].id, answer:'A or B' },
    { id:a[1].id, answer:'private-marker' },
    { ...wrong(a[2]), truncated:true },
    { ...wrong(a[3]), infra:true },
    { id:a[4].id, infra:true },
    { id:a[5].id, truncated:true },
  ]);
  const ignored = calibrateBench(data,apply);
  assert.equal(ignored.recorded,0);
  assert.ok(ignored.rows.every(r=>r.outcome===null));
  assert.deepEqual(ignored.rows.slice(4).map(r=>r.reason),
    ['format','format','truncated','infra','infra','truncated']);
  assert.deepEqual(readdirSync(home),[]);
  data.records.push(wrong(a[6]), {id:a[7].id,answer:'答案：'+a[7].expected});
  const saved = calibrateBench(data,apply);
  assert.equal(saved.recorded,2);
  assert.deepEqual(saved.rows.slice(-2).map(r=>r.outcome),['miss','pass']);
  const contents = readFileSync(statePath(home),'utf8');
  assert.deepEqual(JSON.parse(contents).rows.map(r=>r.outcome),['miss','pass']);
  assert.doesNotMatch(contents,/private-marker|fixture|私有模型|答案|selection-v1|prompt|answer/);
  assert.doesNotMatch(JSON.stringify(saved),/private-marker|fixture|私有模型|答案|expected|choice|prompt|answer/);
});

test('the entire batch is rejected before writes for forged fields, IDs or metadata',t=>{
  const home = isolated(t);
  const row = right(results[0]), next = right(results[1]);
  for (const key of ['score','outcome','verified','language','level','trialId','expected','domain','prompt']) {
    assert.throws(()=>calibrateBench(batch([row,{...next,[key]:'private'}]),apply),key);
  }
  for (const invalid of [
    row, null, {id:next.id}, {...next,answer:123}, {...next,answer:'x'.repeat(8193)},
    {...next,truncated:1}, {...next,infra:'yes'}, {...next,id:generate(0)[0].id},
  ]) assert.throws(()=>calibrateBench(batch([row,invalid]),apply));
  for (const patch of [
    {protocol:'other'}, {apply:true}, {seed:20261228}, {score:1}, {records:[]},
    {hostVersion:'unknown'}, {effort:'auto'}, {date:'invalid'}, {date:day(30)},
    {date:day(-1)}, {release:day(0),date:day(1)},
  ]) assert.throws(()=>calibrateBench({...batch([row]),...patch},apply));
  for (const key of Object.keys(batch([row]))) {
    const input = batch([row]);
    delete input[key];
    assert.throws(()=>calibrateBench(input,apply),key);
  }
  assert.throws(()=>calibrateBench(batch([row]),{apply:'true'}));
  assert.deepEqual(readdirSync(home),[]);
});

test('paired levels share a trial, languages and protocols stay separate, replay is idempotent',t=>{
  const home = isolated(t);
  const research = results.filter(q=>q.domain==='research' && q.language==='zh');
  const data = batch(research.map(right));
  const first = calibrateBench(data,apply);
  assert.equal(first.recorded,3);
  const file = statePath(home);
  const old = readFileSync(file,'utf8');
  const stored = JSON.parse(old).rows;
  assert.deepEqual(stored.map(r=>r.level).sort(),['guided','hint','native']);
  assert.equal(new Set(stored.map(r=>r.id)).size,1);
  const replay = calibrateBench(data,apply);
  assert.equal(replay.recorded,0);
  assert.equal(replay.duplicates,3);
  assert.equal(readFileSync(file,'utf8'),old);
  const query = {...fields,protocol:'selection-v1',domain:'research',language:'zh'};
  assert.equal(guideHistory(query).samples,1);
  assert.equal(guideHistory(query).reason,'unrotated-screen');
  for (const diff of [{language:'en'},{protocol:undefined},{domain:'data'},{effort:'low'}]) {
    assert.equal(guideHistory({...query,...diff}).samples,0);
  }
});

test('store errors stop further writes and never count as a miss',t=>{
  const home = isolated(t);
  calibrateBench(batch([right(results[0])]),apply);
  const path = statePath(home);
  writeFileSync(path,'private-marker');
  const result = calibrateBench(batch([right(results[1]),right(results[2])]),apply);
  assert.equal(result.failed,true);
  assert.equal(result.recorded,0);
  assert.deepEqual(result.rows.map(r=>r.reason),['write-failed','not-attempted']);
  assert.equal(readFileSync(path,'utf8'),'private-marker');
  assert.doesNotMatch(JSON.stringify(result),/private-marker/);
});

test('CLI grants write capability only via --apply and never echoes malformed input',t=>{
  const home = isolated(t);
  function run(args,input) {
    const child=spawnSync(process.execPath,[script,...args],{input,encoding:'utf8',timeout:8000});
    assert.ifError(child.error);
    return child;
  }
  const input = JSON.stringify(batch([right(results[0])]));
  for (const [args,text] of [[['--apply'],'private-marker'],[['--apply','extra'],input],[['--other'],input]]) {
    const child=run(args,text);
    assert.equal(child.status,2);
    assert.equal(child.stdout,'');
    assert.doesNotMatch(child.stderr,/private-marker|fixture/);
  }
  assert.equal(JSON.parse(run([],input).stdout).dryRun,true);
  assert.deepEqual(readdirSync(home),[]);
  const applied=run(['--apply'],input);
  assert.equal(applied.status,0);
  assert.equal(JSON.parse(applied.stdout).recorded,1);
  assert.equal(JSON.parse(run(['--apply'],input).stdout).duplicates,1);
  const ids = generate(undefined,true,true).slice(0,3).map(({id})=>({id,answer:''}));
  const rotated = JSON.stringify(batch(score(ids,undefined,true,true).results.map(right)));
  assert.equal(run(['--rotate','--transfer','--rotate'],rotated).status,2);
  const result = JSON.parse(run(['--rotate','--apply','--transfer'],rotated).stdout);
  assert.equal(result.protocol,'transfer-rotated-v1');
  assert.equal(result.recorded,1);
});

// Do not silently pool observations from changed questions, cues or keys.
// On an intentional revision, version the selection protocol and trial IDs.
test('the selection-v1 default paper and answer key are frozen', () => {
  const content = JSON.stringify([forms, results.map(row => row.expected)]);
  assert.equal(createHash('sha256').update(content).digest('hex'),
    'ea310b1547d75b867cd6931b0138f8fab5b4eb3140c22a8c517247d8d13c2fa9');
});

test('legacy transfer scores remain available for diagnosis without changing guidance', t => {
  isolated(t);
  const form = generate(undefined, true);
  const rows = score(form.map(({id})=>({id,answer:''})),undefined,true).results;
  assert.equal(form.length, 120);
  assert.equal(createHash('sha256').update(JSON.stringify([form,rows.map(r=>r.expected)])).digest('hex'),
    '7bff8271c8ae8b4a545e75294eb16b08172821609e2ec2d8581e4a11df694151');
  const answers = batch(rows.map(r => r.language==='zh' ? right(r) : wrong(r)));
  assert.throws(()=>calibrateBench(answers, apply));
  assert.throws(()=>calibrateBench(batch(results.map(right)), {transfer:true,apply:true}));
  assert.equal(calibrateBench(answers,{transfer:true}).recorded,0);
  const report = calibrateBench(answers,{transfer:true,apply:true});
  assert.equal(report.recorded,120);
  assert.equal(report.protocol,'transfer-v1');
  for (const domain of ['writing','research','engineering','interactive','business']) {
    const key={...fields,protocol:report.protocol,domain};
    const group = form.filter(q=>q.domain===domain);
    assert.equal(group.length,24);
    assert.equal(new Set(group.map(q=>q.trialId)).size,4);
    for (const language of ['zh','en']) {
      const result = guideHistory({...key,language});
      assert.equal(result.samples,4);
      assert.equal(result.reason,'unrotated-screen');
      assert.equal(result.level,'hint');
      assert.equal(result.retest,true);
    }
    assert.equal(guideHistory({...key,simple:true}).level,'native');
    assert.equal(guideHistory({...key,preference:'guided'}).level,'guided');
    assert.equal(guideHistory({...key,protocol:'selection-v1'}).samples,0);
  }
});

// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
test('constant labels, missing rounds and uncertain responses never create rotated votes',t=>{
  const home = isolated(t);
  const rotate = {apply:true,rotate:true};
  const all = generate(undefined,false,true).map(({id})=>({id,answer:'A'}));
  assert.equal(all.length,354);
  const fixed = calibrateBench(batch(all),rotate);
  assert.equal(fixed.protocol,'selection-rotated-v1');
  assert.equal(fixed.total,118);
  assert.equal(fixed.skipped,118);
  assert.equal(fixed.rows.filter(r=>r.reason==='unstable').length,114);
  assert.equal(fixed.recorded,0);
  const base = results.filter(r=>!r.simple);
  const rounds = base.slice(0,4).map(q=>all.filter(r=>r.id.startsWith(q.id+'.r')));
  rounds[0].pop();
  rounds[1][1].answer='private-marker';
  rounds[2][0].truncated=true;
  rounds[3][2].infra=true;
  const excluded = calibrateBench(batch(rounds.flat()),rotate);
  assert.equal(excluded.recorded,0);
  assert.deepEqual(excluded.rows.map(r=>r.reason).sort(),['format','incomplete','infra','truncated']);
  assert.doesNotMatch(JSON.stringify(excluded),/private-marker|answer|choice|expected/);
  assert.throws(()=>calibrateBench(batch(all),apply));
  assert.throws(()=>calibrateBench(batch([right(base[0])]),rotate));
  assert.throws(()=>calibrateBench(batch(all),{rotate:'yes'}));
  assert.throws(()=>calibrateBench({...batch(all),consensus:[]},rotate));
  assert.deepEqual(readdirSync(home),[]);
});

test('rotated transfer writes one decision per triplet and isolates legacy evidence',t=>{
  const home = isolated(t);
  const form = generate(undefined,true,true);
  const rows = score(form.map(({id})=>({id,answer:'A'})),undefined,true,true).results;
  assert.equal(rows.length,360);
  // The action after the correct option stays the same under cyclic rotation.
  const data = batch(rows.map(row=>row.language==='zh' ? right(row) :
    {id:row.id,answer:'BCA'['ABC'.indexOf(row.expected)]}));
  const options = {transfer:true,rotate:true};
  const preview = calibrateBench(data,options);
  assert.equal(preview.total,120);
  assert.equal(preview.eligible,120);
  assert.deepEqual(readdirSync(home),[]);
  const report = calibrateBench(data,{...options,...apply});
  assert.equal(report.recorded,120);
  assert.equal(report.protocol,'transfer-rotated-v1');
  assert.equal(report.rows.filter(r=>r.outcome==='pass').length,60);
  assert.equal(report.rows.filter(r=>r.outcome==='miss').length,60);
  assert.equal(calibrateBench(data,{...options,...apply}).duplicates,120);
  assert.equal(JSON.parse(readFileSync(statePath(home),'utf8')).rows.length,120);
  for (const domain of ['writing','research','engineering','interactive','business']) {
    const key={...fields,protocol:report.protocol,domain};
    assert.equal(guideHistory({...key,language:'zh'}).level,'native');
    assert.equal(guideHistory({...key,language:'en'}).level,'guided');
    assert.equal(guideHistory({...key,language:'zh'}).samples,4);
    assert.equal(guideHistory({...key,protocol:'transfer-v1'}).samples,0);
    assert.equal(guideHistory({...key,protocol:'selection-rotated-v1'}).samples,0);
  }
});
