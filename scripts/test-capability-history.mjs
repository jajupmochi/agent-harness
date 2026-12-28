// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Disposable fixtures only. The test runner never inspects the user's actual store.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { guideHistory, recordHistory } from './capability-history.mjs';

const script = fileURLToPath(new URL('./capability-history.mjs', import.meta.url));
const fields = {
  model: 'vendor/fixture-secret', host: 'private-runner', hostVersion: '5.0.0',
  release: 'snapshot-1', effort: 'low', domain: 'research',
};
const event = {
  ...fields, source: 'local', verified: true, validator: 'exact',
  trialId: 'synthetic-private-id', outcome: 'pass', level: 'native',
};
const day = age => new Date(Date.now() - age * 86400000).toISOString().slice(0, 10);

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), 'support fixture-'));
  const state = join(home, 'state');
  const dir = join(state, 'agent-harness-feedback', 'capability-history');
  const file = join(dir, 'scores-v1.json');
  const old = { HOME: process.env.HOME, XDG_STATE_HOME: process.env.XDG_STATE_HOME };
  process.env.HOME = home;
  process.env.XDG_STATE_HOME = state;
  t.after(() => {
    for (const [key, value] of Object.entries(old)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    rmSync(home, { recursive: true, force: true });
  });
  return {home, state, dir, file};
}
function cli(input, mode) {
  return spawnSync(process.execPath, mode ? [script, mode] : [script], {
    input: typeof input === 'string' ? input : JSON.stringify(input), timeout: 5000, encoding: 'utf8',
  });
}

test('query is the default, performs no setup and rejects caller-supplied scores', t => {
  const {home} = fixture(t);
  assert.equal(guideHistory(fields).samples, 0);
  assert.equal(guideHistory({}).level, 'hint');
  assert.equal(guideHistory({simple: true}).advice, '');
  assert.throws(() => guideHistory({...fields, events: [event]}));
  assert.throws(() => guideHistory({...fields, asOf: day(10)}));
  assert.deepEqual(readdirSync(home), []);
});

test('an unrelated shared backup directory stays untouched and feedback still requires private storage', t => {
  const {state,file}=fixture(t);
  const backups=join(state,'agent-harness');
  const feedback=join(state,'agent-harness-feedback');
  mkdirSync(backups,{recursive:true});
  chmodSync(backups,0o775);
  const prior=join(backups,'archive');
  writeFileSync(prior,'untouched');
  assert.equal(guideHistory(fields).samples,0);
  assert.equal(existsSync(feedback),false);
  assert.equal(recordHistory(event).recorded,true);
  assert.equal(existsSync(file),true);
  assert.equal(statSync(feedback).mode&0o777,0o700);
  assert.equal(statSync(backups).mode&0o777,0o775);
  assert.deepEqual(readdirSync(backups),['archive']);
  assert.equal(readFileSync(prior,'utf8'),'untouched');
  chmodSync(feedback,0o775);
  assert.throws(()=>recordHistory({...event,trialId:'other'}));
  assert.equal(guideHistory(fields).reason,'history-unavailable');
  assert.equal(statSync(feedback).mode&0o777,0o775);
});

test('a module imported by node stdin does not run its command-line entry point', t => {
  const {state}=fixture(t);
  const url=new URL('./capability-history.mjs',import.meta.url).href;
  const r=spawnSync(process.execPath,['--input-type=module','-'],{
    input:'import {guideHistory} from '+JSON.stringify(url)+'; console.log(guideHistory({simple:true}).level);',
    timeout:5000, encoding:'utf8',
  });
  assert.ifError(r.error);
  assert.equal(r.status,0,r.stderr);
  assert.equal(r.stdout.trim(),'native');
  assert.equal(existsSync(state),false);
});

test('only explicit local verifier results may write, infrastructure abstains', t => {
  const {home} = fixture(t);
  for (const invalid of [
    {source: 'network'}, {verified: false}, {verified:'true'}, {validator: 'assistant'},
    {release: 'latest'}, {release: day(-1)}, {release: day(0), date: day(1)},
    {model: 'unknown'}, {trialId: 'unknown'}, {trialId:'none'}, {model:'private text'}, {date: day(-1)}, {date: day(30)},
    {date: 'invalid'}, {trialId:'../private/file'}, {trialId:'user@example.test'},
    {domain: 'constructor'}, {language:'de'}, {level:'default'}, {outcome:'maybe'},
    {notes: 'private'}, {events: []}, {asOf: day(1)}, {protocol:'unsafe path'},
  ]) assert.throws(() => recordHistory({...event, ...invalid}));
  for (const field of Object.keys(event)) {
    const missing = {...event};
    delete missing[field];
    assert.throws(() => recordHistory(missing), field);
  }
  assert.deepEqual(recordHistory({...event,outcome:'infra'}),{recorded:false,reason:'infra'});
  assert.deepEqual(readdirSync(home), []);
});

test('records are private, bounded to own domain and metadata, and pseudonymous', t => {
  const {dir,file} = fixture(t);
  assert.deepEqual(recordHistory(event), {recorded:true,reason:'stored'});
  assert.deepEqual(recordHistory({...event,validator:'test'}), {recorded:false,reason:'duplicate'});
  assert.equal(guideHistory(fields).samples, 1);
  assert.equal(guideHistory({...fields,domain:undefined,skill:'research-critic'}).samples, 1);
  for (const key of Object.keys(fields)) {
    const alternative = key === 'domain' ? 'business' : 'different';
    assert.equal(guideHistory({...fields,[key]:alternative}).samples, 0, key);
  }
  for (const change of [{language:'zh'}, {protocol:'v2'}]) {
    assert.equal(guideHistory({...fields,...change}).samples, 0);
    recordHistory({...event,...change});
    assert.equal(guideHistory({...fields,...change}).samples, 1);
  }
  assert.equal(statSync(dir).mode & 0o777, 0o700);
  assert.equal(statSync(file).mode & 0o777, 0o600);
  const contents = readFileSync(file, 'utf8');
  for (const value of [event.trialId, ...Object.values(fields), 'private']) {
    assert.ok(!contents.includes(value),value);
  }
  assert.deepEqual(readdirSync(dir), ['scores-v1.json']);
});

test('cross-session votes preserve conflicts, explicit choices, stale results and recovery', t => {
  fixture(t);
  for (let i=0;i<4;i++) recordHistory({...event,trialId:'case-'+i,date:day(8)});
  assert.equal(guideHistory(fields).reason,'stale');
  for (let i=0;i<3;i++) recordHistory({...event,trialId:'case-'+i,outcome:'miss',date:day(1)});
  assert.equal(guideHistory(fields).level,'guided');
  assert.equal(guideHistory({...fields,simple:true}).level,'native');
  assert.equal(guideHistory({...fields,preference:'hint'}).reason,'explicit');
  for (let i=0;i<4;i++) recordHistory({...event,trialId:'case-'+i});
  assert.equal(guideHistory(fields).level,'native');
  assert.equal(guideHistory({...fields,externalDrift:true}).retest,true);
  recordHistory({...event,trialId:'case-0',outcome:'miss'});
  assert.equal(guideHistory(fields).samples,3);
  assert.equal(guideHistory(fields).level,'hint');
});

test('invalid, oversized or non-private stores are never overwritten', t => {
  const {file} = fixture(t);
  recordHistory(event);
  const initial=readFileSync(file,'utf8');
  for (const bad of ['{', '{}', 'x'.repeat(1048577), initial.replace('"pass"','"mystery"')]) {
    assert.notEqual(initial,bad);
    writeFileSync(file,bad);
    assert.throws(()=>recordHistory({...event,trialId:'different'}));
    assert.equal(readFileSync(file,'utf8'),bad);
    assert.equal(guideHistory(fields).reason,'history-unavailable');
    assert.equal(guideHistory({...fields,preference:'native'}).level,'native');
  }
  writeFileSync(file,initial);
  chmodSync(file,0o644);
  assert.throws(()=>recordHistory(event));
  assert.equal(guideHistory(fields).reason,'history-unavailable');
});

test('do not follow linked parents, linked files, hard links or replace locks', t => {
  const {home,state,dir,file} = fixture(t);
  const outside=join(home,'unrelated');
  mkdirSync(outside);
  symlinkSync(outside,state,'dir');
  assert.throws(()=>recordHistory(event));
  assert.deepEqual(readdirSync(outside),[]);
  rmSync(state);
  mkdirSync(dir,{recursive:true,mode:0o700});
  const target=join(outside,'protected');
  writeFileSync(target,'untouched',{mode:0o600});
  for (const link of [symlinkSync,linkSync]) {
    link(target,file);
    assert.throws(()=>recordHistory(event));
    assert.equal(guideHistory(fields).reason,'history-unavailable');
    assert.equal(readFileSync(target,'utf8'),'untouched');
    rmSync(file);
  }
  const lock=join(dir,'scores-v1.tmp');
  symlinkSync(target,lock);
  assert.throws(()=>recordHistory(event));
  assert.equal(readFileSync(target,'utf8'),'untouched');
  assert.ok(existsSync(lock));
  assert.ok(!existsSync(file));
});

test('relative XDG falls back to HOME and old records expire on next write', t => {
  const {home}=fixture(t);
  process.env.XDG_STATE_HOME='not-absolute';
  const file=join(home,'.local','state','agent-harness-feedback','capability-history','scores-v1.json');
  recordHistory(event);
  const stale=readFileSync(file,'utf8').replace(day(0),day(30));
  assert.ok(stale.includes(day(30)));
  writeFileSync(file,stale);
  assert.equal(guideHistory(fields).samples,0);
  recordHistory({...event,trialId:'recent'});
  assert.ok(!readFileSync(file,'utf8').includes(day(30)));
  assert.equal(guideHistory(fields).samples,1);
});

test('CLI rejects bad input and keeps the default read-only',t=>{
  const {state}=fixture(t);
  for (const raw of ['private marker','x'.repeat(17000),'{}']) {
    const r=cli(raw,'record');
    assert.ifError(r.error);
    assert.notEqual(r.status,0);
    assert.equal(r.stdout,'');
    assert.ok(!r.stderr.includes(raw));
  }
  const denied=cli(event,'other');
  assert.notEqual(denied.status,0);
  assert.equal(cli(event).status,2);
  assert.equal(existsSync(state),false);
  const recorded=cli(event,'record');
  assert.ifError(recorded.error);
  assert.equal(recorded.status,0);
  assert.equal(JSON.parse(recorded.stdout).recorded,true);
  assert.equal(JSON.parse(cli(fields).stdout).samples,1);
});

test('independent concurrent writers retain each others’ verified results',async t=>{
  fixture(t);
  await Promise.all(Array.from({length:8},(_,i)=>new Promise((resolve,reject)=>{
    const p=spawn(process.execPath,[script,'record'],{timeout:6000});
    p.on('error',reject);
    p.on('close',code=>code===0?resolve():reject(new Error('writer failed '+code)));
    p.stdin.on('error',reject);
    p.stdin.end(JSON.stringify({...event,trialId:'separate-'+i}));
  })));
  assert.equal(guideHistory(fields).samples,8);
});

test('saturated storage fails explicitly without evicting recent votes',t=>{
  const {file,dir}=fixture(t);
  recordHistory(event);
  const store=JSON.parse(readFileSync(file,'utf8'));
  const row=store.rows[0];
  store.rows=Array.from({length:4096},(_,i)=>({...row,id:i.toString(16).padStart(64,'0')}));
  const snapshot=JSON.stringify(store);
  assert.ok(Buffer.byteLength(snapshot)<1048576);
  writeFileSync(file,snapshot);
  assert.equal(guideHistory(fields).samples,4096);
  assert.throws(()=>recordHistory({...event,trialId:'another'}));
  assert.equal(readFileSync(file,'utf8'),snapshot);
  assert.deepEqual(readdirSync(dir),['scores-v1.json']);
});

test('provider-qualified local IDs and explicit effort none work across sessions',t=>{
  fixture(t);
  const local={...fields,model:'本地/测试-1:small',effort:'none',language:'zh',protocol:'fixture-v2'};
  for(let i=0;i<3;i++) recordHistory({...event,...local,outcome:'miss',trialId:'用例-'+i});
  assert.equal(guideHistory(local).level,'guided');
  assert.equal(guideHistory({...local,language:'en'}).samples,0);
  assert.equal(guideHistory({...local,effort:'medium'}).samples,0);
  assert.equal(guideHistory({...local,protocol:'fixture-v1'}).samples,0);
});
