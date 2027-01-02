import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands} from '../E386-order-scale/order.mjs';
import {band,sum,change} from '../E415-direction-costs/direction.mjs';

const count=(rows,f)=>sum(rows,r=>Number(f(r)));
export function pool(games){
  assert.equal(games.length,3);
  const fields=['n','errors','after','opportunities','takes','losses','joint'];
  let expected=0,informative=false;
  for(const g of games){
    const {n,errors,after,opportunities:o,takes:t,losses:l,joint:j}=g;
    assert(fields.every(k=>Number.isSafeInteger(g[k])&&g[k]>=0));
    assert(n>0&&n>=errors&&n>=after&&after>=o&&errors>=l&&n-o>=errors-l);
    assert(o>=t+l-j&&Math.min(t,l)>=j);
    if(o)expected+=t*l/o;
    if(t&&t<o&&l&&l<o)informative=true;
  }
  const c=each(fields,k=>sum(games,r=>r[k])),o=c.opportunities;
  return {...c,expected,informative,overall:c.errors/c.n,rate:o?c.joint/o:null,
    excess:o?(c.joint-expected)/o:null};
}

export function link(rows){
  const pool=rows.filter(t=>t.opportunities).sort((a,b)=>a.i-b.i);
  const edges=[];
  for(const [i,a] of pool.entries())for(let j=i+1;j<pool.length;j++){
    const b=pool[j];
    if(a.fold!==b.fold||a.clock!==b.clock||a.drop!==b.drop)continue;
    const d=['B','R','H'].map(k=>Math.abs(a[k]-b[k])/100);
    d.push(Math.abs(a.overall-b.overall)/.05,Math.abs(a.opportunities-b.opportunities));
    if(d.every(x=>x<=1+1e-12))edges.push({a,b,d:sum(d,t=>t)});
  }
  edges.sort((x,y)=>x.d-y.d||x.a.i-y.a.i||x.b.i-y.b.i);
  const pairs=[],used=new Set();
  for(const {a,b} of edges){
    if(used.has(a.i)||used.has(b.i))continue;
    used.add(a.i);used.add(b.i);
    pairs.push([a,b]);
  }
  return pairs;
}

export function audit(pairs){
  const items=[];
  for(const [a,b] of pairs){
    if(a.gain*b.gain>=0)continue;
    const [x,y]=a.gain>0?[a,b]:[b,a];
    const t=each(['rate','excess','overall'],k=>{
      const v=x[k]-y[k];
      return Math.abs(v)<1e-12?.5:Number(v>0);
    });
    items.push({...t,advantage:t.rate-t.overall});
  }
  const n=items.length;
  if(!n)return {pairs:pairs.length,n,signal:false};
  const keys=['rate','excess','overall','advantage'];
  let state=495;
  const draws=each(keys,()=>[]);
  for(let i=0;i<5000;i++){
    const sums=each(keys,()=>0);
    for(let j=0;j<n;j++){
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      const t=items[Math.floor(n*state/4294967296)];
      for(const k of keys)sums[k]+=t[k];
    }
    for(const k of keys)draws[k].push(sums[k]/n);
  }
  const estimates=each(keys,k=>{
    const d=draws[k].sort((a,b)=>a-b);
    return {mean:sum(items,t=>t[k])/n,lower:d[124],upper:d[4874]};
  });
  const signal=n>=100&&estimates.rate.lower>.5&&estimates.excess.lower>.5&&estimates.advantage.lower>0;
  return {pairs:pairs.length,n,tiedRate:count(items,t=>t.rate===.5),estimates,signal};
}

export function describe(rows){
  const info=count(rows,r=>r.informative);
  return {n:rows.length,helped:count(rows,r=>r.gain>0),hurt:count(rows,r=>r.gain<0),
    tied:count(rows,r=>r.gain===0),further:count(rows,r=>r.further),info,
    exposed:count(rows,r=>r.opportunities>0),affected:count(rows,r=>r.joint>0),
    ...each(['errors','after','opportunities','takes','losses','joint','expected'],k=>sum(rows,r=>r[k]))};
}

export function analyze(subset,get,reference){
  return each(['pace','plain'],key=>{
    const rows=subset[key].map(t=>{
      const c=pool(get(t.i)),v=change({B:t.R,y:t.y},t.values.full,true);
      assert(v.cut);
      return {...t,...c,drop:display(t.R)-display(t.values.full),gain:v.gain,further:v.further};
    });
    const table=each([...bands,'general'],g=>{
      const set=g==='general'?rows:rows.filter(r=>band(r.y)===g);
      const ref=reference.analysis[key].scales.grid.actions[g][4],d=describe(set);
      for(const k of ['n','helped','hurt'])assert.equal(d[k],ref[k]);
      assert.equal(d.further,ref.after);
      assert.equal(sum(set,r=>r.gain),ref.total);
      return d;
    });
    const byOutcome=each(['helped','hurt','tied','further'],k=>describe(rows.filter(r=>
      ({helped:r.gain>0,hurt:r.gain<0,tied:r.gain===0,further:r.further})[k])));
    const matched=audit(link(rows));
    const supported=byOutcome.helped.info>=40&&byOutcome.hurt.info>=40&&
      table.below.info+table.lower.info>=20&&table.midLow.info>=20&&matched.n>=100;
    return {table,byOutcome,matched,supported,pass:supported&&matched.signal};
  });
}
