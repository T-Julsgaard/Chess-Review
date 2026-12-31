// Artificial UCI sequences only. No human annotations, datasets, or network access.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {JSDOM, VirtualConsole} from 'jsdom';
import {prepare,score} from './engine-blind.mjs';

const line = (side,uci)=>({side,moves:uci.split(' ')});
const packet = {version:1,batch:'hidden-batch',pairs:[
  {id:'hidden-pair-x',a:line('w','a2a3 h7h6 h2h3 a7a6'),b:line('b','b2b3 g7g6 g2g3 b7b6')},
  {id:'hidden-pair-y',a:line('b','b2b4 a7a5 a2a3 b7b6'),b:line('w','b2b3 f7f6 a2a4 h7h5')},
  {id:'hidden-pair-z',a:line('w','g2g4 c7c5 a2a3 f7f6'),b:line('b','d2d3 a7a6 c2c4 h7h5')}
]};
function workspace(t) {
  const parent=mkdtempSync(join(tmpdir(),'blind-synthetic-'));
  t.after(()=>rmSync(parent,{recursive:true,force:true}));
  return join(parent,'prepared');
}
function kit(t,count=2) {
  const dir=workspace(t);
  prepare(packet,dir,count);
  const read=file=>readFileSync(join(dir,file),'utf8');
  return {key:JSON.parse(read('private-key.json')),html:read('reviewer-01.html'),dir};
}

test('schema and chess guards reject invalid input before creating output',t=>{
  const dir=workspace(t);
  for (const change of [
    p=>p.player='name',p=>p.batch='../bad',p=>p.pairs[1].id=p.pairs[0].id,
    p=>p.pairs[0].b.outcome='1-0',p=>p.pairs[1].a.moves[0]='e2e8',
    p=>p.pairs[2].b.moves[0]='e4',p=>p.pairs[0].b.moves.pop(),
    p=>p.pairs[0].b=p.pairs[0].a,
    p=>p.pairs[0].a=line('w','g2g4 e7e5 f2f3 d8h4'),
    p=>p.pairs[0].a=line('w','b1a3 b8a6 a3b1 a6b8 b1a3 b8a6 a3b1 a6b8')
  ]) {
    const input=structuredClone(packet);
    change(input);
    assert.throws(()=>prepare(input,dir,2));
    assert(!existsSync(dir));
  }
  assert.throws(()=>prepare(packet,dir,1));
  assert.throws(()=>prepare(packet,dir,25));
});

test('balanced, isolated assignments for odd and even counts',t=>{
  for (const count of [2,3,4,7]) {
    const {key,html,dir}=kit(t,count);
    assert.throws(()=>prepare(packet,dir,count),/EEXIST/);
    assert(!html.includes(packet.batch) && !html.includes('hidden-pair'));
    assert(!html.includes(key.reviewers[1].token) && !html.includes('"swap"'));
    assert(!/https?:|<script src|fetch\(|localStorage|XMLHttpRequest/.test(html));
    assert(html.includes("default-src 'none'"));
    assert.equal(new Set(key.reviewers.map(r=>r.token)).size,count);
    for(const reviewer of key.reviewers) {
      assert.deepEqual(reviewer.pairs.map(x=>x.id).sort(),key.ids);
      assert(Math.abs(reviewer.pairs.filter(x=>x.swap).length*2-key.ids.length)<=1);
    }
    for(const id of key.ids) {
      const swaps=key.reviewers.filter(r=>r.pairs.find(x=>x.id===id).swap);
      assert(Math.abs(swaps.length*2-count)<=1);
    }
  }
});

test('key material with invalid order, slot or decision lists fails closed',t=>{
  const {key}=kit(t);
  const valid=response(key.reviewers[0]);
  for(const change of [
    k=>k.reviewers[0].token=k.reviewers[1].token,
    k=>k.reviewers[0].pairs[0].swap=!k.reviewers[0].pairs[0].swap,
    k=>k.reviewers[0].pairs[0].a.eligible=[32],
    k=>k.reviewers[0].pairs.pop()
  ]) {
    const invalid=structuredClone(key);
    change(invalid);
    assert.throws(()=>score(invalid,[valid]));
  }
});

// Synthetic assertions below are deterministic unit tests of the mapping.
function response(slot) {
  return {version:1,token:slot.token,level:'experienced',independent:true,
    answers:slot.pairs.map(({swap,a,b,id})=>({
      cleaner:id.endsWith('y')?'tie':swap?'b':'a',a:swap?'bad':'good',b:swap?'good':'bad',
      aPly:a.eligible[0],bPly:b.eligible[0],recognized:false
    }))};
}
const insufficient=()=>({cleaner:'insufficient',a:'insufficient',b:'insufficient',
  aPly:null,bPly:null,recognized:false});

test('canonical scoring, no duplicate votes, chance agreement and no-variation handling',t=>{
  const {key}=kit(t);
  const responses=key.reviewers.map(response);
  const result=score(key,responses.slice().reverse());
  assert.deepEqual(score(key,responses),result);
  assert.equal(result.qualified,2);
  assert.equal(result.overview.bothOrders,3);
  assert.equal(result.overview.cleaner.a,2);
  assert.equal(result.overview.cleaner.tie,1);
  assert.equal(result.overview.exceptional.good,3);
  assert.equal(result.overview.exceptional.bad,3);
  assert.equal(result.agreement.cleaner.oppositeOrder.comparisons,3);
  assert.equal(result.agreement.exceptional.comparisons,6);
  assert.equal(result.agreement.dyads[0].cleaner.kappa,1);
  assert.equal(result.agreement.dyads[0].exceptional.kappa,1);
  assert.equal(result.agreement.exceptional.good.positiveAgreement,1);
  for(const [i,row] of result.pairs.entries()) {
    assert.deepEqual(row.consensus,{cleaner:i===1?'tie':'a',a:'good',b:'bad'});
    assert(row.ratings.every(r=>r.aPly===(i===1?2:1) && r.bPly===(i===1?1:2)));
  }
  const labels=structuredClone(responses);
  for (const r of labels) r.answers=r.answers.map(insufficient);
  const uncertain=score(key,labels);
  assert.equal(uncertain.pairs[0].consensus.a,'insufficient');
  assert.equal(uncertain.agreement.dyads[0].cleaner.kappa,null);
  assert.equal(uncertain.agreement.cleaner.judgedExact,null);
  for (const vote of responses[1].answers) {
    vote.a=vote.a==='good'?'bad':'good';
    vote.b=vote.b==='good'?'bad':'good';
  }
  const conflicts=score(key,responses);
  assert.equal(conflicts.agreement.dyads[0].exceptional.kappa,-1);
  assert.equal(conflicts.agreement.exceptional.good.positiveAgreement,0);
  assert(conflicts.pairs.every(p=>p.consensus.a==='unresolved'));
});

test('standalone CLI prepares pages and scores synthetic inputs without disclosing tokens',t=>{
  const dir=workspace(t);
  const script=fileURLToPath(new URL('./engine-blind.mjs',import.meta.url));
  const cli=(...args)=>spawnSync(process.execPath,[script,...args],{encoding:'utf8',timeout:15000,windowsHide:true});
  const fixture=dir+'-fixture.json';
  writeFileSync(fixture,JSON.stringify(packet));
  const output=cli('prepare',fixture,dir,'2');
  assert.equal(output.status,0,output.stderr);
  const path=join(dir,'private-key.json');
  const key=JSON.parse(readFileSync(path,'utf8'));
  const files=key.reviewers.map((slot,i)=>{
    const file=dir+'-unit-'+i+'.json';
    writeFileSync(file,JSON.stringify(response(slot)));
    return file;
  });
  const scored=cli('score',path,...files);
  assert.equal(scored.status,0,scored.stderr);
  assert.deepEqual(JSON.parse(scored.stdout),score(key,key.reviewers.map(response)));
  assert(!scored.stdout.includes(key.reviewers[0].token));
  const rejected=cli('score',path,files[0],files[0]);
  assert.equal(rejected.status,1);
  assert.equal(rejected.stdout,'');
});

test('prior exposure, practice, recognized items and order-dependent agreement are excluded',t=>{
  const {key}=kit(t,4);
  const responses=key.reviewers.map(response);
  const direct=responses.filter((r,i)=>!key.reviewers[i].pairs.find(x=>x.id===key.ids[0]).swap);
  const reverse=responses.filter(r=>!direct.includes(r));
  assert.equal(score(key,direct).pairs[0].consensus.a,'unresolved');
  const majority=structuredClone(reverse[0]);
  majority.answers=majority.answers.map(insufficient);
  assert.equal(score(key,[...direct,majority]).pairs[0].consensus.a,'unresolved');
  reverse[0].independent=false;
  reverse[1].level='practice';
  direct[0].answers[0]={...insufficient(),recognized:true};
  const result=score(key,responses);
  assert.equal(result.practice,2);
  assert.equal(result.qualified,2);
  assert.equal(result.pairs.filter(p=>p.ratings.length===1).length,1);
  assert.equal(result.agreement.cleaner.comparisons,2);
});

test('reject mixed kits, incomplete responses, duplicate tokens and invalid labels or anchors',t=>{
  const {key}=kit(t);
  const valid=response(key.reviewers[0]);
  assert.throws(()=>score(key,[valid,valid]));
  for (const change of [
    d=>d.token='unknown',d=>d.answers.pop(),d=>d.extra=true,d=>d.answers[0].a='best',
    d=>d.answers[0].aPly=null,d=>d.answers[0].bPly=111,d=>d.answers[0].recognized=true,
    d=>d.answers[0].cleaner='unknown',d=>d.independent='yes'
  ]) {
    const invalid=structuredClone(valid);
    change(invalid);
    assert.throws(()=>score(key,[invalid]));
  }
});

test('offline page requires complete replay and anchors, supports checkpoints and final download',async t=>{
  const {key,html}=kit(t);
  const errors=[],saved=[];
  function page() {
    const log=new VirtualConsole();
    log.on('jsdomError',e=>errors.push(e.message));
    const dom=new JSDOM(html,{runScripts:'dangerously',virtualConsole:log});
    t.after(()=>dom.window.close());
    const w=dom.window;
    w.URL.createObjectURL=blob=>{ saved.push(blob);return 'blob:local'; };
    w.URL.revokeObjectURL=()=>{};
    w.HTMLAnchorElement.prototype.click=()=>{};
    const byId=id=>w.document.getElementById(id);
    const choose=(k,value)=>w.document.querySelector('input[name="'+k+'"][value="'+value+'"]').click();
    return {w,byId,choose};
  }
  const first=page();
  first.choose('level','experienced');
  first.byId('independent').click();
  first.byId('start').click();
  assert(first.byId('questions').disabled);
  assert.equal(first.w.document.querySelectorAll('.sq').length,128);
  assert.equal(first.w.document.querySelectorAll('.glyph').length,64);
  for(const side of ['a','b']) for(let n=0;n<4;n++) first.byId('next-'+side).click();
  assert(!first.byId('questions').disabled);
  first.choose('a','good');first.choose('b','ordinary');first.choose('cleaner','a');
  assert(first.byId('confirm').disabled);
  const pick=first.byId('aPly');
  pick.selectedIndex=1;
  pick.dispatchEvent(new first.w.Event('change',{bubbles:true}));
  assert(!first.byId('confirm').disabled);
  first.byId('confirm').click();
  first.byId('checkpoint').click();
  assert.equal(saved.length,1);
  const checkpoint=JSON.parse(await saved[0].text());
  assert.equal(checkpoint.answers.length,1);
  assert.throws(()=>score(key,[checkpoint]));
  const next=page();
  await next.byId('resume').onchange({target:{files:[saved[0]]}});
  assert.equal(next.byId('pairTitle').textContent,'Pair 2 of 3');
  for(let i=0;i<2;i++) {
    next.byId('recognized').click();
    next.byId('confirm').click();
  }
  assert(!next.byId('done').hidden);
  next.byId('download').click();
  const result=score(key,[JSON.parse(await saved[1].text())]);
  assert.equal(result.reviewers[0].recognized,2);
  const practice=page();
  practice.choose('level','experienced');
  practice.byId('start').click();
  assert.equal(practice.byId('badge').textContent,'Practice only');
  assert.deepEqual(errors,[]);
});
