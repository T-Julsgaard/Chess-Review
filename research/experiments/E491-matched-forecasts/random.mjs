import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,each,near} from '../E386-order-scale/order.mjs';
import {band,sum} from '../E415-direction-costs/direction.mjs';
import {prepare} from '../E490-supported-reductions/support.mjs';

const names=[...bands,'general'];
const empty=()=>({gain:0,further:0,cost:0,helpRemoved:0,severe:0});
const zeros=()=>Array(names.length).fill(0);
const overall=bands.length;

export function partition(rows){
  const blocks=new Map();
  for(const t of rows){
    const B=display(t.B),end=display(t.forecasts.original),a=display(t.forecasts.closest);
    assert([B,end,a].every(Number.isFinite));
    assert(end<B?a>=end&&a<=B:a===end);
    assert(Number.isFinite(t.y)&&typeof t.clock==='boolean'&&Number.isInteger(t.fold));
    const key=[B,end,t.fold,t.clock].join('/');
    if(!blocks.has(key))blocks.set(key,[]);
    blocks.get(key).push({B,end,a,y:t.y,b:bands.indexOf(band(t.y))});
  }
  return [...blocks.values()];
}

function add(s,t,a,w){
  const base=Math.abs(t.B-t.y),prior=Math.abs(t.end-t.y),now=Math.abs(a-t.y);
  s.gain+=w*(prior-now);
  s.further+=w*Number(t.B<=t.y&&a<t.B);
  s.cost+=w*(t.B<=t.y?Math.max(0,t.B-a):0);
  s.helpRemoved+=w*Number(t.end<t.B&&prior<base&&a===t.B);
  s.severe+=w*Number(now-base>=100);
}

export function assign(indices,random){
  for(let i=indices.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1)),v=indices[j];
    indices[j]=indices[i];indices[i]=v;
  }
}

function simulate(active,draws,totals){
  let seed=491;
  const random=()=>{
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    return (seed>>>0)/4294967296;
  };
  const series=names.map(()=>[]);
  for(let d=0;d<draws;d++){
    const gains=zeros();
    for(const {rows,indices} of active){
      assign(indices,random);
      for(let j=0;j<indices.length;j++){
        const t=rows[j],a=rows[indices[j]].a;
        gains[t.b]+=Math.abs(t.end-t.y)-Math.abs(a-t.y);
      }
    }
    gains[overall]=sum(gains,x=>x);
    gains.forEach((v,i)=>series[i].push(v+totals[i].fixedGain));
  }
  return series;
}

export function analyze(rows,draws=5000){
  const blocks=partition(rows),active=[];
  const totals=names.map(()=>({n:0,movable:0,changed:0,movableChanged:0,fixedGain:0,
    observed:empty(),expected:empty()}));
  const counts={singleton:0,constant:0,variable:0};
  for(const block of blocks){
    const movable=block.some(t=>t.a!==block[0].a);
    counts[movable?'variable':block.length===1?'singleton':'constant']++;
    if(movable)active.push({rows:block,indices:block.map((_,j)=>j)});
    for(const t of block){
      for(const i of [t.b,overall]){
        const s=totals[i];
        s.n++;
        s.movable+=Number(movable);
        s.changed+=Number(t.a!==t.end);
        s.movableChanged+=Number(movable&&t.a!==t.end);
        add(s.observed,t,t.a,1);
        if(movable){
          for(const u of block)add(s.expected,t,u.a,1/block.length);
        }else{
          add(s.expected,t,t.a,1);
          s.fixedGain+=Math.abs(t.end-t.y)-Math.abs(t.a-t.y);
        }
      }
    }
  }
  const series=simulate(active,draws,totals);
  const table={};
  for(const [i,s] of totals.entries()){
    if(!s.n)continue;
    const dist=series[i].sort((a,b)=>a-b);
    const tail=(1+sum(dist,v=>Number(v>=s.observed.gain)))/(draws+1);
    const at=q=>dist[Math.ceil(q*draws)-1]/s.n;
    const range=[at(.025),at(.975)];
    for(const v of [s.observed,s.expected])v.gain/=s.n;
    const extra=s.observed.gain-s.expected.gain;
    const supported=s.movable>=100&&s.movableChanged>=100;
    const signal=supported&&s.observed.gain>range[1]&&s.observed.further<s.expected.further&&
      s.observed.cost<s.expected.cost;
    table[names[i]]={...s,extra,range,tail,supported,signal};
  }
  assert.equal(table.general.n,rows.length);
  return {counts,table};
}

export function verify(result,ref){
  for(const k of names){
    const {observed:o,n,changed}=result.table[k],r=ref[k];
    assert.equal(n,r.n);
    near(o.gain,r.fromOriginal.gain);
    assert.equal(changed,r.fromOriginal.changed);
    assert.equal(o.further,r.fromB.further);
    assert.equal(o.cost,r.history.harmAfter);
    assert.equal(o.helpRemoved,r.history.helpRemoved);
    assert.equal(o.severe,r.fromB.severe);
  }
}

export function report(archive,base){
  const analysis=each(['pace','plain'],key=>each(['switch','rank'],stage=>{
    const ref=base.analysis[key][stage].candidates.closest.scales.grid.table;
    const result=analyze(prepare(archive,key,stage));
    verify(result,ref);
    return result;
  }));
  return {analysis,draws:5000,primary:analysis.pace.switch.table.general.signal};
}
