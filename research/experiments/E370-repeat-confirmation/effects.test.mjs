import test from 'node:test';
import assert from 'node:assert/strict';
import {predict,evaluate,report} from './effects.mjs';

const triple=x=>[x,x,x];
const row=(y,b,a,l,general=true)=>({ratings:[y],general,direct:[...triple(b),...triple(500)],h:[a,l]});

test('both estimates must be visibly below 1000 and the earlier average',()=>{
  const base=triple(1250);
  assert.equal(predict(base,[820,974.9]).joint,974.9);
  assert.equal(predict(base,[975,820]).joint,1250);
  assert.equal(predict(triple(965),[920,942]).joint,965);
  assert.equal(predict(triple(965),[920,924]).joint,924);
  assert.equal(predict(base,[1040,850]).single,1250);
  assert.throws(()=>predict(base,[820,NaN]));
  assert.throws(()=>predict([...base,400],[850,890]));
});

test('raw ties, grid ties and overshoots use distinct denominators',()=>{
  const r=row(1126,1174,825,950);
  const a=evaluate(r,false),b=evaluate(r,true);
  assert.equal(a.joint.further,false);assert.equal(b.joint.further,true);
  assert.equal(a.joint.gain,-128);assert.equal(a.joint.ceiling,48);
  assert.equal(b.joint.ceiling,0);
  assert(evaluate(row(1200,1200,720,765),false).joint.further);
  assert(evaluate(row(850,1200,670,770),true).joint.newLow);
});

test('actual gain never beats projection even after clipping and rounding',()=>{
  for(const a of [-20,0,650,724,725,860,970,998,1300,5200])
    for(const l of [70,675,900,974,975,1200])
      for(const y of [650,775,800,1025,1350])for(const scale of [false,true]){
        const v=evaluate(row(y,1250,a,l),scale);
        assert(v.single.ceiling>=v.joint.ceiling);
        assert(v.joint.ceiling>=v.joint.gain);
        if(v.joint.cut)assert(v.single.cut);
      }
});

test('gating sees no targets, participant identifiers or later direct estimates',()=>{
  const a=row(700,1070,920,890),b=row(1600,1070,920,890);
  b.direct[3]=4500;
  assert.equal(evaluate(a,false).joint.cut,evaluate(b,false).joint.cut);
  assert(evaluate(a,false).joint.gain>0);
  assert(evaluate(b,false).joint.gain<0);
});

test('a supplement may expose harm but cannot shift the general average',()=>{
  const rows=[700,840,1150,1590,1880,2220].map(y=>row(y,1200,900,1300));
  rows.push(row(600,1200,750,850,false),row(1600,1200,700,780,false));
  const result=report(rows);
  for(const r of [result.raw,result.shown]){
    assert.equal(r.groups.general.n,6);
    assert.equal(r.groups.general.single.cuts,6);
    assert.equal(r.groups.general.joint.cuts,0);
    assert.equal(r.groups.general.removedHelpful,2);
    assert.equal(r.groups.below.n,2);
    assert.equal(r.groups.below.overlap.both,1);
    assert.equal(r.allActions.cuts,2);
    assert.equal(r.allActions.further,1);
    assert(r.failures.includes('further cuts'));
  }
  assert(!result.screen.pass);
});
