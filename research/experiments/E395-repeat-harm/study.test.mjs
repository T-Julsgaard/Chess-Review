import assert from 'node:assert/strict';
import test from 'node:test';
import {display} from '../E285-engine-performance/performance.mjs';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {check,command} from './proof.mjs';
import {summarize} from './metrics.mjs';
const game=(y=1000,sf18=1000,sf19=900,direct=950)=>({y,sf18,sf19,direct});
test('literals, ties and per-game account changes define separate cuts',()=>{
  const games=[game(999),game(),game(1010)];
  const r=summarize([games],display);
  assert.deepEqual(r.combined.cuts.n,[0,0,1,0]);
  assert.equal(r.switch.harm100.repeated,1);
  assert.equal(r.combined.harm100.repeated,0);
  assert.equal(r.repeated.both,1);
  assert.equal(r.formula.better.repeated,1);
});
test('new and resolved repeated cuts count players, not games',()=>{
  const triple=r=>[r,r,r];
  const r=summarize([triple(game()),triple(game(1100,1000,1050,900)),
    triple(game(1100,1000,900,1100)),triple(game(700))],display);
  assert.deepEqual(r.repeated,{both:1,neither:1,newOnly:1,resolved:1});
  assert.equal(r.models.sf18.over300.repeated,1);
  assert.equal(r.combined.over300.resolved,1);
  assert.equal(r.combined.recovered.repeated,1);
});
test('raw before display, average before rounding, first target only for history',()=>{
  const g=[game(1000,1000,900,999),game(975,1000,900,974),game(975,1000,900,974)];
  const a=summarize([g],display),b=summarize([g],x=>x);
  assert.equal(a.models.direct.history,0);
  assert.equal(a.models.direct.mae,50/3);
  assert.equal(a.combined.cuts.n[0],1);
  assert.equal(b.combined.cuts.n[1],1);
  assert.throws(()=>summarize([g.slice(1)],display));
  assert.throws(()=>summarize([[...g.slice(1),game(800,NaN)]],display));
});
test('stage proof rejects broken receipts, substituted archives or changed output',()=>{
  const ref='d'.repeat(40),receipt=json({purpose:'test'}),results=json({ok:true});
  const artifacts=Object.fromEntries(['a','b','c'].map(x=>[x+'/models.json.gz','a']).concat(
    ['','-nodes18','-nodes19'].map(x=>['D018-independent-ranks/test'+x+'.json.gz','b'])));
  const run=json({artifacts,revision:ref,stage:'main',task:'test',command:command('main',ref),
    receipt:hash(receipt),result:hash(results),projections:hash('synthetic')});
  const data={receipt,results,run};
  assert.equal(check(data,'main',ref).task,'test');
  for(const edited of [{receipt:'{}'},{results:'{}'},{run:run.replace('nodes18','other')}])
    assert.throws(()=>check({...data,...edited},'main',ref));
});
