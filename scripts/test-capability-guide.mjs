// AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-28
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
import {spawnSync} from 'node:child_process';
import {test} from 'node:test';
import {guide,domains} from './capability-guide.mjs';
test('every harness entry has a method, a simple exclusion and bounded help',()=>{
  const manifest=JSON.parse(readFileSync(new URL('../.codex-plugin/plugin.json', import.meta.url)));
  const skills=manifest.skills.map(path=>basename(path)).concat('init-agent-config');
  const offered=Object.values(domains).flatMap(([,,names])=>names?.split(' ')??[]);
  assert.deepEqual(offered.sort(),skills.sort());
  for(const skill of skills) {
    const {domain,advice}=guide({skill});
    assert.notEqual(domain,'generic');
    assert.ok(advice.length>25 && advice.length<170);
    assert.equal(guide({skill,simple:true}).advice,'');
    assert.ok(guide({skill,preference:'guided'}).advice.length>advice.length);
  }
});
test('every domain can remove and restore scaffolding without changing execution',()=>{
  for (const domain of Object.keys(domains)) {
    const key={domain,host:'test',hostVersion:'1',model:'test/local',release:'snap-a',effort:'low'};
    const asOf='2026-12-28';
    const events=[0,1,2,3].map(id=>({...key,date:asOf,trialId:'trial'+id,outcome:'pass'}));
    const result=guide({...key,asOf,events});
    assert.equal(result.level,'native');
    assert.equal(result.advice,'');
    assert.equal(guide({...key,asOf,events,release:'snap-b'}).level,'hint');
    assert.equal(guide({...key,asOf,events:events.map(e=>({...e,outcome:'miss'}))}).level,'guided');
    assert.equal(guide({...key,asOf,events:events.map(e=>({...e,outcome:'infra'}))}).level,'hint');
  }
});
test('the CLI does not echo untrusted metadata or pick a vendor by name',()=>{
  for (const model of ['local/tiny','local/large','local/测试']) {
    const r=guide({model,skill:'untrusted',domain:'interactive'});
    assert.equal(r.level,'hint');
    assert.match(r.advice,/WebGL/);
    assert.ok(!JSON.stringify(r).includes(model));
  }
  for(const input of ['{"domain":"__proto__"}','{"domain":"constructor"}','sensitive']) {
    const r=spawnSync(process.execPath,['scripts/capability-guide.mjs'],{input,encoding:'utf8',timeout:5000});
    assert.equal(r.status,2);
    assert.equal(r.stdout,'');
    assert.ok(!r.stderr.includes(input));
  }
});

test('all domains have localized optional guidance without changing selection',()=>{
  for (const domain of Object.keys(domains)) {
    for (const preference of ['hint','guided','native']) {
      const en=guide({domain,preference,language:'en'});
      const zh=guide({domain,preference,language:'zh'});
      assert.deepEqual({...en,advice:zh.advice},zh);
      if(preference==='native') assert.equal(zh.advice,'');
      else assert.match(zh.advice,/[\u3400-\u9fff]/u);
    }
  }
  assert.throws(()=>guide({language:'__proto__'}));
});
