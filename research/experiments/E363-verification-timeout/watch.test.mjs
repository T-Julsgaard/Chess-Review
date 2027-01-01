import test from 'node:test';
import assert from 'node:assert/strict';
import {virtualClock,legacy,info,evidence,fixture,requests} from './fixture.mjs';
import {held,baseline,cases,continuation,diagnostic} from './diagnostic.mjs';
import {observe,sweep} from './watch.mjs';

test('legacy operation cap is independent of progress and inclusive on this clock',async()=>{
  assert.equal((await legacy(14999)).state,'completed');
  assert.equal((await legacy(15000)).terminated,1);
  assert.equal((await legacy(20000)).state,'SF19 timed out after 15 seconds');
});

test('same-context guard retains a failed background task until reset',async()=>{
  const {failure,same,reset}=await baseline();
  assert.deepEqual(failure.calls,[0]);
  assert(failure.retained&&same.reused);
  assert.deepEqual(same.calls,[0]);
  assert.deepEqual(same.stored,[false,false]);
  assert.equal(same.saving,0);
  assert.deepEqual(reset.calls,[0,0,1]);
  assert.deepEqual(reset.stored,[true,true]);
  assert(failure.unchanged&&same.unchanged&&reset.unchanged);
});

test('soft notices, advancing, idle, spam, cancellation, stale and late outcomes',async()=>{
  const all=await cases();
  assert.equal(all.timely.code,'completed');
  assert.equal(all.timely.slow,false);
  assert.equal(all.progress.code,'completed');
  assert.deepEqual(all.progress.notices,[{nodes:12000,depth:14,ms:15000}]);
  assert.equal(all.progress.depth,16);
  for(const [name,code,ms] of [['silent','idle',15000],['repeated','idle',19000],
    ['endless','deadline',60000],['cancel','cancelled',4000],
    ['stale','stale',4000],['late','idle',22000]]) {
    assert.equal(all[name].code,code);
    assert.equal(all[name].ms,ms);
    assert.equal(all[name].terminations,1);
  }
});

test('new completed depth without a node count renews, failed iterations and repeated noise do not',async()=>{
  const x=held();
  x.clock.advance(5000);
  x.send(info(6,1,null));x.send(info(6,2,null));
  x.clock.advance(8000);
  x.send(info(7,1,null));x.send(info(7,2,null));
  x.clock.advance(12000);
  x.send(info(7,1,null));x.send(info(7,2,null));
  x.send(info(6,1,null));x.send(info(6,2,null));
  x.send(info(8,1,null));x.send(info(8,2,null).replace(' pv ',' lowerbound pv '));
  x.send(info(9,1,null));x.send(info(9,2,null).replace('d2d4','e2e4'));
  x.send(info(10,1,null));x.send(info(9,2,null));
  x.send(info(11,1,10000).replace('multipv 1','multipv 3'));
  x.send(info(12,1,10001).replace('e2e4','a1a8'));
  x.send('info string '+info(13,1,11000));
  x.clock.advance(3000);
  const out=await x.result;
  assert.equal(out.depth,7);
  assert.equal(out.ms,28000);
  assert.equal(out.code,'idle');
  assert.equal(x.clock.size(),0);
});

test('node progress at one depth can extend idle only until the absolute limit',async()=>{
  const x=held();
  for(let i=1;i<=5;i++) {x.clock.advance(10000);x.send(info(13,1,i*1000));}
  x.clock.skip(10000);
  x.pending.resolve(evidence());
  const out=await x.result;
  assert.equal(out.nodes,5000);
  assert.equal(out.code,'deadline');
  assert.equal(out.value,undefined);
});

test('partial exact lines, critical messages and late callbacks cannot publish',async()=>{
  const x=held();
  x.send(info(16,1,15000));x.send(info(16,2,16000));
  x.send('info string CRITICAL ERROR: synthetic detail');
  x.send(info(16,2,17000));x.pending.resolve(evidence());
  const out=await x.result;
  assert.equal(out.code,'failure');
  assert.equal(out.nodes,16000);
  assert(!JSON.stringify(out).includes('synthetic detail'));
  assert.equal(out.value,undefined);
  assert.equal(x.terminated(),1);
});

test('a late successful result during termination cannot enter the cache',async()=>{
  const x=await continuation();
  assert.deepEqual(x.history.map(r=>[r.id,r.code]),[[0,'idle'],[1,'completed'],[0,'completed']]);
  assert.deepEqual(x.stored,[true,true]);
  assert(x.unchanged&&x.opens===3&&!x.unresolved.length);
  const y=await continuation(true);
  assert.deepEqual(y.stored,[false,true]);
  assert(y.unchanged&&y.opens===3);
  assert.deepEqual(y.unresolved,[0]);
});

test('receiver withholds invalid natural evidence without inventing a timeout',async()=>{
  const f=fixture(),clock=virtualClock(),invalid=evidence();
  invalid.lines[1].depth=15;
  const r=await sweep({requests:requests.slice(0,1),clock,current:()=>true,deliver:f.deliver,
    open:()=>({start:()=>invalid,terminate(){assert.fail()},release(){}})});
  assert.equal(r.history[0].code,'completed');
  assert.equal(r.history[0].received,false);
  assert.deepEqual(r.withheld,[0]);
  assert.deepEqual(r.unresolved,[]);
  assert.equal(f.S.bests[0].annotationSearch,undefined);
  assert(f.unchanged());
});

test('do not publish after invalidation while releasing the owner',async()=>{
  let active=true;
  const r=await sweep({requests,clock:virtualClock(),current:()=>active,deliver:()=>assert.fail(),
    open:()=>({start:evidence.bind(null,0),terminate(){},release(){active=false;}})});
  assert.deepEqual(r.unresolved,[0,1]);
  assert.equal(r.history.length,1);
});

test('missing release is bounded and blocks all replacements',async()=>{
  const clock=virtualClock(),release=Promise.withResolvers();
  let attempts=0;
  const result=sweep({requests,clock,current:()=>true,deliver:()=>assert.fail(),
    open:()=>({start(){attempts++;throw Error('failure');},terminate(){},
      release(){release.resolve();return new Promise(()=>{});}})});
  await release.promise;
  clock.advance(2000);
  await assert.rejects(result,{code:'shutdown'});
  assert.equal(attempts,1);
  assert.equal(clock.size(),0);
});

test('synthetic repeated summary and pre-cancelled owner are deterministic',async()=>{
  const c=new AbortController();
  c.abort();
  let terminated=0;
  const out=await observe({clock:virtualClock(),current:()=>true,signal:c.signal,fen:requests[0].fen,
    job:{start:()=>assert.fail(),terminate(){terminated++;}}});
  assert.equal(out.code,'cancelled');
  assert.equal(terminated,1);
  assert.deepEqual(await diagnostic(),await diagnostic());
});
