import {test} from 'node:test';
import assert from 'node:assert/strict';
import {each,near} from '../E386-order-scale/order.mjs';
import {terms,optimum,blend,signal,admits,limits} from './weight.mjs';

const r=(p,yes,no,safe,geometry=p)=>({safe,yes,no,
  input:{group:'a',fold:0},scores:{model:p,votes:(8*p+yes)/(8+yes+no),geometry}});

test('zero votes preserve the prior and add no benefit',()=>{
  const t=r(.61,0,0,false);
  assert.equal(terms(t).q,.61);
  assert.equal(blend([t]).flex.gain,0);
  assert.throws(()=>terms({...t,yes:2}));
});
test('pooled adjacent violators respect count order and clamp both endpoints',()=>{
  const list=[{k:1,d:1,e:1,a:1,h:1},{k:2,d:1,e:0,a:1,h:0}];
  near(optimum(list,'increasing').gain,.25);
  near(optimum(list,'free').gain,.5);
  const a=terms(r(.4,1,1,true));
  near(optimum([a],'global').gain,.36-.25);
  near(optimum([terms(r(.4,1,1,false))],'global').gain,0);
});
test('increasing solution agrees with exhaustive ordered block partitions',()=>{
  for(let seed=0;seed<32;seed++){
    const rows=[1,2,3,4,5].map(k=>terms(r(.31+.04*k,k-1,1,!!(seed&(1<<(k-1))))));
    let best=0;
    for(let cuts=0;cuts<16;cuts++){
      const blocks=[[]];
      rows.forEach((v,i)=>{if(i&&cuts&(1<<(i-1)))blocks.push([]);blocks.at(-1).push(v);});
      const w=blocks.map(c=>Math.min(1,Math.max(0,c.reduce((s,t)=>s+t.h,0)/c.reduce((s,t)=>s+t.a,0))));
      if(w.some((v,i)=>i&&v<w[i-1]))continue;
      let total=0;
      blocks.forEach((c,j)=>c.forEach(t=>{total+=t.e*t.e-(t.e-w[j]*t.d)**2;}));
      best=Math.max(best,total/rows.length);
    }
    near(optimum(rows,'increasing').gain,best);
  }
});
test('conditional direction excludes geometry and does not reward a negative slope',()=>{
  const t=r(.5,4,0,false);
  assert(signal([t]).derivative.mean<0);
  assert.equal(signal([t]).upper,0);
  near(signal([{...t,safe:true}]).upper,.25);
  assert.equal(signal([r(.5,4,0,true,t.scores.votes)]).curvature,0);
});
test('ties block within counts but arbitrary count-specific rules can separate them',()=>{
  const a={k:2,p:.6,q:.5};
  assert(admits(a,{...a}));
  assert(!admits({...a,k:3},a));
  assert(!admits({...a,p:.59},a));
});
test('low starts and overshoots differ, both full beginner denominators are required',()=>{
  const base=each(['below','lower'],()=>({n:10,...each(['grid','raw'],()=>({gain:10,required:20}))}));
  const row={b:0,p:.5,k:0,q:.5,safe:true,low:false,best:{grid:150,raw:160},limit:{grid:140,raw:145}};
  const a=[row,{...row,b:1,k:2},{...row,b:2,safe:false}];
  const strict=limits(a,base,false),loose=limits(a,base,true);
  assert.equal(strict.byBand.below.grid.max,10);
  assert.equal(strict.byBand.lower.grid.max,24);
  assert(!strict.possible&&loose.possible);
  assert.equal(loose.byBand.below.grid.max,25);
  a[2].low=true;
  assert(!limits(a,base,true).possible);
});
