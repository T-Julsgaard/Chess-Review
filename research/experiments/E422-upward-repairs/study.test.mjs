import test from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,groups} from '../E386-order-scale/order.mjs';
import {upper,oracle,impact,minimum,scan,bounds} from './repair.mjs';

const r={B:1250,R:1150,S:950,y:1300,b:'midLow'};
test('even a complete restoration of R can leave a low B cut',()=>{
  const v=oracle(r,'restore','full');
  assert.equal(v,1150);
  assert.equal(impact(r,v,'grid','R').recovered,1);
  assert.equal(impact(r,v,'grid','B').further,1);
  assert.equal(oracle(r,'both','full'),1250);
  assert.equal(oracle(r,'others','full'),950);
});

test('one projection jointly minimizes both losses and avoids avoidable cuts',()=>{
  for(const y of [875,949,976,999,1075,1151,1226,1250,1490]){
    const p={...r,y};
    for(const action of ['restore','both'])for(const cap of ['50','100','full']){
      const x=oracle(p,action,cap),limit=upper(p,action,cap);
      for(const s of ['raw','grid'])for(const k of ['B','R']){
        const a=impact(p,x,s,k);
        for(let v=r.S;v<=limit;v++){
          const b=impact(p,v,s,k);
          assert(a.gain>=b.gain&&a.further<=b.further&&a.tie<=b.tie);
        }
      }
    }
  }
});

test('recovery and new harm are tracked separately',()=>{
  const v=impact(r,1000,'grid','R');
  assert.equal(v.improved,1);assert.equal(v.recovered,0);
  assert.equal(v.remaining,150);assert.equal(v.repairs,50);
  const a=impact({...r,y:900},1200,'grid','R');
  assert.equal(a.newHarm,1);assert.equal(a.repairs,0);
  assert.equal(a.elsewhere,-250);
});

test('minimum count requires enough recoverable points',()=>{
  assert.equal(minimum([25,100,75],0),0);
  assert.equal(minimum([25,100,75],170),2);
  assert.equal(minimum([25,100,75],201),null);
});

const cases=bands.map((b,i)=>{
  const y=[650,900,1100,1500,1900,2100][i],low=i<2;
  return {b,y,B:low?y+250:y,R:low?y+200:y-50,S:low?y:y-150,full:low ? .2 : .8};
});
const prior=each(['grid','raw'],s=>({table:each(Object.keys(groups),b=>{
  const a=cases.filter(r=>groups[b].includes(r.b));
  function from(k){
    const v=a.map(r=>impact(r,r.S,s,k)),total=name=>v.reduce((n,x)=>n+x[name],0);
    return {gain:total('gain')/a.length,further:total('further'),tie:total('tie')};
  }
  return {n:a.length,required:100,fromB:from('B'),fromR:from('R')};
})}));

test('a risk threshold restores tied scores as a block',()=>{
  const v=scan(cases,prior,'full','full');
  assert.equal(v.prefixes,3);
  assert.equal(v.best,null);
  const corrected=cases.map(p=>({...p,B:p.R}));
  const control=structuredClone(prior);
  for(const s of ['grid','raw'])for(const item of Object.values(control[s].table))item.fromB=item.fromR;
  const scan2=scan(corrected,control,'full','full');
  assert.equal(scan2.best.n,4);
  assert.equal(scan2.best.further,0);
  assert.equal(scan2.safe,1);
});

test('joint feasibility can require access to B and R',()=>{
  assert(!bounds(cases,prior,'restore','full').checks.feasible);
  const both=bounds(cases,prior,'both','full');
  assert(both.checks.feasible);
  assert.equal(both.result.grid.midLow.B.recovered,1);
  assert.equal(display(1125),1150);
});
