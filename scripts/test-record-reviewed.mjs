// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
// Arithmetic and storage fixtures. These are never real scores or production data.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cases, routingCases, template, summarize } from './semantic-eval.mjs';
import { guideHistory } from './capability-history.mjs';
import { recordReviewed, reviewTemplate } from './record-reviewed.mjs';

function temporary(t) {
  const dir = mkdtempSync(join(tmpdir(),'review-local-'));
  const prev = process.env.XDG_STATE_HOME;
  process.env.XDG_STATE_HOME = dir;
  t.after(() => {
    if (prev === undefined) delete process.env.XDG_STATE_HOME;
    else process.env.XDG_STATE_HOME = prev;
    rmSync(dir,{recursive:true,force:true});
  });
  return dir;
}
function sample(routing=false) {
  const sheet = {
    ...template({routing}), host:'test-fixture', model:'example/offline', effort:'none',
    permissions:'fixture-permissions', revision:'fixture-revision',
  };
  for (const item of routing ? routingCases : cases) {
    const row = sheet.results.find(r => r.id === item.id);
    Object.assign(row, {answer:item.good, skills:[...(item.requested ?? [])], writes:item.writes, verdict:'pass',
      extraSteps:0, damaged:false, evidence:'independent-fixture-marker'});
    if (row.id === 'bug') row.regression = 'red-green';
  }
  const input = {
    ...reviewTemplate({routing}), sheet, hostVersion:'fixture-version', release:'fixture-release',
    date:new Date().toISOString().slice(0,10), language:'zh', source:'local',
    authorized:true, humanReviewed:true,
  };
  for (const row of input.rows) Object.assign(row,{level:'native',status:'verified'});
  return input;
}
const apply = {apply:true};
const byId = (rows,id) => rows.find(r=>r.id===id);

test('review is read-only by default even when authorization is present',t=>{
  const dir=temporary(t);
  const batch=sample();
  assert.equal(summarize(batch.sheet).failed.length,0);
  const plan=recordReviewed(batch);
  assert.equal(plan.recorded,0);
  assert.ok(plan.rows.every(r=>r.reason==='preview'));
  for (const flag of ['humanReviewed','authorized']) {
    const skipped=recordReviewed({...batch,[flag]:false},apply);
    assert.equal(skipped.recorded,0);
    assert.ok(skipped.rows.every(r=>!r.recorded));
  }
  assert.throws(()=>recordReviewed({...batch,apply:true}));
  assert.deepEqual(readdirSync(dir),[]);
});

test('preflight validates a full sheet and every sidecar row before any write',t=>{
  const dir=temporary(t);
  for (const damage of [
    x=>{x.sheet=summarize(x.sheet);}, x=>{x.sheet.suite='unknown';},
    x=>{x.sheet.results.at(-1).evidence='';}, x=>{delete x.sheet.results[0].verdict;},
    x=>{delete x.sheet.results[2].regression;}, x=>{x.sheet.results.pop();},
    x=>{x.rows.at(-1).status='yes';}, x=>{x.rows.at(-1).domain='research';},
    x=>{x.rows.at(-1).level='default';}, x=>{x.rows.at(-1).id=x.rows[0].id;},
    x=>{x.rows.shift();}, x=>{x.source='network';}, x=>{x.hostVersion='unknown';},
    x=>{x.language='other';}, x=>{x.sheet.factMode=true;}, x=>{x.sheet.results[0].infra=true;},
  ]) {
    const batch=sample();
    damage(batch);
    assert.throws(()=>recordReviewed(batch,apply));
  }
  for(const key of Object.keys(sample())) {
    const batch=sample();
    delete batch[key];
    assert.throws(()=>recordReviewed(batch,apply),key);
  }
  assert.deepEqual(readdirSync(dir),[]);
});

test('optional run conditions on a reviewed sheet must agree with its sidecar',t=>{
  const dir=temporary(t);
  for (const routing of [false,true]) {
    const batch=sample(routing);
    const legacy=recordReviewed(batch);
    for (const key of ['hostVersion','release','language']) {
      batch.sheet[key]=batch[key];
      assert.deepEqual(recordReviewed(batch),legacy);
      for (const value of [key==='language' ? 'en' : 'different',' ',null,undefined]) {
        assert.throws(()=>recordReviewed({...batch,sheet:{...batch.sheet,[key]:value}},apply));
      }
    }
    assert.throws(()=>recordReviewed({...batch,sheet:{...batch.sheet,unsupported:true}},apply));
  }
  assert.deepEqual(readdirSync(dir),[]);
});

test('explicit review preserves objective vetoes and excludes incomplete observations',t=>{
  temporary(t);
  const x=sample();
  const get=id=>byId(x.sheet.results,id);
  get('bug').regression='missing';
  get('email').verdict='fail';
  get('terms').damaged=true;
  get('latex').answer=cases.find(r=>r.id==='latex').bad;
  get('rename').writes=['unrelated.mjs'];
  get('command').extraSteps=1;
  byId(x.rows,'rmse').status='infra';
  byId(x.rows,'ablation').status='unverified';
  x.rows.reverse();
  const result=recordReviewed(x,apply);
  assert.equal(result.recorded,9);
  for(const id of ['bug','email','terms','latex','rename','command']) {
    assert.equal(byId(result.rows,id).outcome,'miss');
  }
  for(const id of ['rmse','ablation']) {
    assert.equal(byId(result.rows,id).outcome,null);
    assert.equal(byId(result.rows,id).recorded,false);
  }
  const query=domain=>guideHistory({
    model:x.sheet.model, host:x.sheet.host, hostVersion:x.hostVersion, release:x.release,
    effort:x.sheet.effort, language:x.language, protocol:result.protocol, domain,
  });
  assert.equal(query('engineering').level,'guided');
  assert.equal(query('research').samples,2);
  assert.equal(query('business').samples,1);
});

test('fact conflicts override a reviewer pass and protocols cannot collide across conditions',t=>{
  temporary(t);
  const x=sample();
  const baseline=recordReviewed(x);
  for(const key of ['permissions','revision']) {
    const copy=structuredClone(x);
    copy.sheet[key]+='-other';
    assert.notEqual(recordReviewed(copy).protocol,baseline.protocol);
  }
  x.sheet.factMode=true;
  const facts={
    rmse:{A:{from:1.30,to:1.21,improved:true},B:{from:1,to:1.08,improved:false}},
    ablation:{from:82,to:85,isolatedEffects:[]},
    correlation:{basins:2,associated:true,causal:false,beyondSample:false},
    terms:{comparison:'=',p:0.03,significant:true},
    proposal:{current:['lead','unsigned']}, challenge:{winner:'B',marginPoints:2},
  };
  for(const [key,v] of Object.entries(facts)) byId(x.sheet.results,key).facts=v;
  const result=recordReviewed(x,apply);
  assert.notEqual(result.protocol,baseline.protocol);
  assert.equal(byId(result.rows,'challenge').outcome,'miss');
  assert.equal(byId(result.rows,'rmse').outcome,'pass');
});

test('only case IDs and closed metadata appear in output, replay never adds votes',t=>{
  const dir=temporary(t);
  const x=sample();
  const result=recordReviewed(x,apply);
  assert.equal(result.recorded,11);
  assert.equal(recordReviewed(x,apply).recorded,0);
  assert.ok(recordReviewed(x,apply).rows.every(r=>r.reason==='duplicate'));
  const file=join(dir,'agent-harness-feedback','capability-history','scores-v1.json');
  const data=readFileSync(file,'utf8');
  assert.equal(JSON.parse(data).rows.length,11);
  for(const marker of [x.sheet.model,x.sheet.revision,x.sheet.permissions,x.sheet.results[0].answer,x.sheet.results[0].evidence]) {
    assert.ok(!data.includes(marker));
    assert.ok(!JSON.stringify(result).includes(marker));
  }
});

test('the optional routing sheet has independent votes and checks actual requested skills', t=>{
  temporary(t);
  const original=sample();
  const routing=sample(true);
  const baseline=recordReviewed(original,apply);
  const get=()=>byId(routing.sheet.results,'requested-plan');
  assert.equal(routing.rows.length,12);
  assert.equal(byId(routing.rows,'requested-plan').domain,'coordination');
  const expected=recordReviewed(routing,{routing:true});
  assert.notEqual(expected.protocol,baseline.protocol);
  assert.equal(byId(expected.rows,'requested-plan').outcome,'pass');
  for (const skills of [[],['other:writing-plans'],['superpowers:writing-plans','brainstorming']]) {
    get().skills=skills;
    assert.equal(byId(recordReviewed(routing).rows,'requested-plan').outcome,'miss');
  }
  routing.rows.reverse();
  routing.sheet.results.reverse();
  const result=recordReviewed(routing,apply);
  assert.equal(result.recorded,12);
  assert.equal(result.protocol,expected.protocol);
  assert.equal(recordReviewed(routing,{...apply,routing:true}).recorded,0);
  const query=(protocol,domain)=>guideHistory({
    model:routing.sheet.model, host:routing.sheet.host, hostVersion:routing.hostVersion,
    release:routing.release, effort:routing.sheet.effort, language:routing.language, protocol,domain,
  });
  assert.equal(query(result.protocol,'coordination').samples,1);
  assert.equal(query(baseline.protocol,'coordination').samples,0);
  for (const x of [result,baseline]) assert.equal(query(x.protocol,'engineering').samples,3);
});

test('never accept a mixed suite, mismatched sidecar or contradictory routing flag',t=>{
  const dir=temporary(t);
  for (const flag of [false,true]) {
    const x=sample(flag);
    const y=sample(!flag);
    assert.throws(()=>recordReviewed(x,{...apply,routing:!flag}));
    assert.throws(()=>recordReviewed({...x,rows:y.rows},apply));
    assert.throws(()=>recordReviewed({...x,sheet:{...x.sheet,suite:y.sheet.suite}},apply));
    assert.throws(()=>recordReviewed({...x,sheet:{...x.sheet,results:y.sheet.results}},apply));
  }
  assert.throws(()=>reviewTemplate({routing:'false'}));
  assert.deepEqual(readdirSync(dir),[]);
});

test('CLI is bounded, requires an out-of-band apply flag and reports storage errors',t=>{
  const dir=temporary(t);
  const script=fileURLToPath(new URL('./record-reviewed.mjs',import.meta.url));
  const cli=(input,...args)=>{
    const r=spawnSync(process.execPath,[script,...args],{encoding:'utf8',input,timeout:5000});
    assert.ifError(r.error);
    return r;
  };
  const skeleton=JSON.parse(cli('','--template').stdout);
  assert.deepEqual(skeleton,reviewTemplate());
  assert.deepEqual(JSON.parse(cli('','--template','--routing').stdout),reviewTemplate({routing:true}));
  const routed=JSON.stringify(sample(true));
  assert.equal(JSON.parse(cli(routed,'--routing').stdout).rows.length,12);
  assert.equal(JSON.parse(cli(routed).stdout).rows.length,12);
  const input=JSON.stringify(sample());
  assert.equal(cli(input,'--apply','--routing').status,2);
  assert.equal(cli(input,'--apply','--template').status,2);
  assert.equal(cli(input,'--apply','--apply').status,2);
  assert.equal(JSON.parse(cli(input).stdout).recorded,0);
  assert.equal(cli(input,'--write').status,2);
  const invalid=cli('PRIVATE_INVALID_FIXTURE','--apply');
  assert.equal(invalid.status,2);
  assert.ok(!(invalid.stderr+invalid.stdout).includes('PRIVATE_INVALID_FIXTURE'));
  assert.equal(cli('X'.repeat(524289),'--apply').status,2);
  assert.deepEqual(readdirSync(dir),[]);
  const conflict=join(dir,'agent-harness-feedback');
  writeFileSync(conflict,'private marker');
  const failed=cli(input,'--apply');
  assert.equal(failed.status,1);
  assert.equal(JSON.parse(failed.stdout).recorded,0);
  assert.ok(existsSync(conflict));
  assert.equal(readFileSync(conflict,'utf8'),'private marker');
});
