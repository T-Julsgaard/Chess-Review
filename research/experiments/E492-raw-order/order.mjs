import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,each,near} from '../E386-order-scale/order.mjs';
import {band,sum} from '../E415-direction-costs/direction.mjs';
import {prepare} from '../E490-supported-reductions/support.mjs';

const orders=['mid','start','end'],groups=[...bands,'general'];
const compare=(a,b)=>a-b;
const abs=Math.abs;
const diff=(a,b)=>Number(a!==b);
const error=(r,a)=>abs(a-r.y);
const low=(r,a)=>Number(a<r.B&&r.B<=r.y);

export function assign(rows){
  const blocks=new Map();
  for(const [i,t] of rows.entries()){
    const start=t.B,end=t.forecasts.original,mid=(start+end)/2;
    const B=display(start),original=display(end),actual=display(t.forecasts.closest);
    assert([B,actual,original,t.y].every(Number.isFinite));
    assert(original<B?actual>=original&&actual<=B:actual===original);
    assert(typeof t.clock==='boolean'&&Number.isInteger(t.fold));
    const key=[t.fold,t.clock,B,original].join('/');
    if(!blocks.has(key))blocks.set(key,[]);
    blocks.get(key).push({i,B,original,actual,start,end,mid,y:t.y,values:{actual}});
  }
  for(const block of blocks.values()){
    const values=block.map(r=>r.actual).sort(compare);
    for(const k of orders){
      const sorted=[...block].sort((a,b)=>a[k]-b[k]||a.i-b.i);
      sorted.forEach((r,j)=>{r.values[k]=values[j];});
      assert.deepEqual(block.map(r=>r.values[k]).sort(compare),values);
    }
  }
  return [...blocks.values()];
}

export function match(blocks){
  const pairs=[];
  for(const block of blocks){
    if(block.every(t=>t.actual===block[0].actual))continue;
    const edges=[];
    for(const [i,a] of block.entries())for(let j=i+1;j<block.length;j++){
      const b=block[j];
      if(a.actual===b.actual)continue;
      const x=abs(a.start-b.start),y=abs(a.end-b.end),d=Math.max(x,y);
      if(d<=12.5)edges.push({a,b,d,total:x+y});
    }
    edges.sort((x,y)=>x.d-y.d||x.total-y.total||x.a.i-y.a.i||x.b.i-y.b.i);
    const used=new Set();
    for(const {a,b} of edges){
      if(used.has(a)||used.has(b))continue;
      pairs.push([a,b]);
      used.add(a);used.add(b);
    }
  }
  return pairs;
}

const rng=()=>{
  let state=492;
  return n=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return Math.floor(state*n/4294967296);
  };
};
const reps=5000;
function interval(draws,n){
  const a=draws.sort(compare);
  return [a[124]/n,a[4874]/n];
}

export function audit(pairs){
  const n=pairs.length;
  if(!n)return {n,supported:false,signal:false};
  const items=pairs.map(([a,b])=>{
    const advantage=error(a,b.actual)+error(b,a.actual)-error(a,a.actual)-error(b,b.actual);
    return {gain:advantage/2,further:low(a,a.actual)+low(b,b.actual),
      swapped:low(a,b.actual)+low(b,a.actual)};
  });
  const pick=rng(),draws=new Float64Array(reps);
  for(let i=0;i<reps;i++)for(let j=0;j<n;j++)draws[i]+=items[pick(n)].gain;
  const limits=interval(draws,n),supported=n>=100;
  const wins=items.filter(t=>t.gain>0).length,losses=items.filter(t=>t.gain<0).length;
  return {n,wins,losses,ties:n-wins-losses,mean:sum(items,t=>t.gain)/n,limits,
    further:sum(items,t=>t.further),swapped:sum(items,t=>t.swapped),supported,
    signal:supported&&limits[0]>0};
}

export function metrics(rows,key){
  const z={gain:0,further:0,cost:0,helpRemoved:0,severe:0};
  for(const r of rows){
    const value=r.values[key],prior=error(r,r.original),base=error(r,r.B),now=error(r,value);
    z.gain+=prior-now;
    z.further+=low(r,value);
    if(low(r,value))z.cost+=r.B-value;
    z.helpRemoved+=Number(r.original<r.B&&prior<base&&value===r.B);
    z.severe+=Number(now-base>=100);
  }
  z.gain/=rows.length;
  return z;
}

function contrast(blocks,reference){
  const rows=blocks.flat().sort((a,b)=>a.i-b.i);
  const subsets=each(groups,g=>g==='general'?rows:rows.filter(r=>band(r.y)===g));
  const table=each(groups,g=>{
    const set=subsets[g],ref=reference.table[g],n=set.length;
    const observed=metrics(set,'actual');
    assert.equal(n,ref.n);
    assert.deepEqual(observed,ref.observed);
    assert.equal(sum(set,r=>diff(r.actual,r.original)),ref.changed);
    return {n,observed,shuffle:ref.expected.gain,orders:{}};
  });
  for(const k of orders){
    const pick=rng(),pooled=new Float64Array(reps);
    for(const g of groups){
      const set=subsets[g],n=set.length;
      const advantages=set.map(r=>error(r,r.values[k])-error(r,r.actual));
      const draws=g==='general'?pooled:new Float64Array(reps);
      if(g!=='general')for(let i=0;i<reps;i++){
        let total=0;
        for(let j=0;j<n;j++)total+=advantages[pick(n)];
        draws[i]=total;
        pooled[i]+=total;
      }
      const m=metrics(set,k),extra=table[g].observed.gain-m.gain;
      near(extra,sum(advantages,t=>t)/n);
      const changed=sum(set,r=>diff(r.actual,r.values[k]));
      const supported=changed>=100,limits=interval(draws,n);
      table[g].orders[k]={...m,extra,changed,supported,limits,signal:supported&&limits[0]>0};
    }
  }
  const pairs=audit(match(blocks));
  const signal=pairs.signal&&orders.every(k=>table.general.orders[k].signal);
  return {table,pairs,signal};
}

export function report(archive,base){
  const analysis=each(['pace','plain'],key=>each(['switch','rank'],stage=>
    contrast(assign(prepare(archive,key,stage)),base.analysis[key][stage])));
  return {analysis,primary:analysis.pace.switch.signal,reps};
}
