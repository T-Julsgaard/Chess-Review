import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {order} from '../E346-choice-habits/logit.mjs';

export const each=(keys,f)=>Object.fromEntries(keys.map(k=>[k,f(k)]));
const names=['risk','midLowBelow','midLowLower','midHighBelow','midHighLower'];
const needs={risk:100,midLowBelow:50,midLowLower:50};
const levels=['half','control','S','B'];
const bands=['below','lower','midLow','midHigh','upper'];
const band=y=>bands[[800,1000,1400,1800].filter(c=>y>=c).length];
const count=(rows,p)=>rows.reduce((s,r)=>s+Number(p(r)),0);

export function classify({S,B,y}){
  assert(Number.isFinite(S)&&Number.isFinite(B)&&Number.isInteger(y)&&y>0&&y<2000);
  const a=display(S),b=display(B);
  if(b>=a)return {side:0};
  const low=S<=y||a<=display(y);
  const raw=Math.abs(B-y)-Math.abs(S-y),shown=Math.abs(b-y)-Math.abs(a-y);
  return {side:low?1:raw<0&&shown<0?-1:0,low,raw,shown,
    harmfulCross:S>y&&B<y&&raw>0,gridCross:a>display(y)&&b<display(y)&&shown>0};
}

function sides(r){
  const g=band(r.y),m=(a,b)=>g===a?1:g===b?-1:0;
  return {risk:classify(r).side,midLowBelow:m('midLow','below'),midLowLower:m('midLow','lower'),
    midHighBelow:m('midHigh','below'),midHighLower:m('midHigh','lower')};
}

export function reductions(rows){
  const events=rows.map(classify).filter(r=>r.low!==undefined);
  return {n:rows.length,cuts:events.length,alreadyLow:count(events,r=>r.low),
    improved:count(events,r=>r.side<0),ambiguous:count(events,r=>r.side===0),
    harmfulCross:count(events,r=>r.harmfulCross),gridCross:count(events,r=>r.gridCross),
    raw100:count(events,r=>r.raw>=100),shown100:count(events,r=>r.shown>=100)};
}

export function cell(r,depth=4){
  assert(r.sample==='general'&&Number.isInteger(r.i)&&r.i>=0);
  assert(typeof r.control==='string'&&r.control.length);
  return JSON.stringify([order(r.i)&1,r.control,Math.floor(r.S/100),Math.floor(r.B/100)].slice(0,depth));
}

function buckets(rows,depth){
  const out=each(names,()=>new Map());
  for(const r of rows){
    const key=cell(r,depth);
    for(const [k,d] of Object.entries(sides(r)))if(d){
      const map=out[k];
      if(!map.has(key))map.set(key,[[],[]]);
      map.get(key)[d>0?0:1].push(r);
    }
  }
  return out;
}

export function capacity(rows){
  assert.equal(new Set(rows.map(r=>r.i)).size,rows.length);
  const candidates=new Set(),counts=each(names,()=>({}));
  for(const [i,name] of levels.entries()){
    const cells=buckets(rows,i+1);
    for(const k of names){
      let positive=0,other=0,maximum=0;
      for(const [a,b] of cells[k].values()){
        positive+=a.length;other+=b.length;
        maximum+=Math.min(a.length,b.length);
        if(i===3&&a.length&&b.length)for(const r of [...a,...b])candidates.add(r.i);
      }
      const c=counts[k];
      c.positive=positive;c.other=other;c[name]=maximum;
      if(i)assert(c[name]<=c[levels[i-1]]);
    }
  }
  const short=Object.keys(needs).filter(k=>counts[k].B<needs[k]);
  const report={n:rows.length,bands:each(bands,b=>count(rows,r=>band(r.y)===b)),
    counts,needs,short,permitted:!short.length,candidates:candidates.size};
  return {report,selected:rows.filter(r=>candidates.has(r.i))};
}

export function matching(rows){
  const cells=buckets(rows,4);
  return each(names,k=>{
    const paired=[],used=new Set();
    for(const [key,[a,b]] of cells[k]){
      if(!a.length||!b.length)continue;
      const edges=[];
      for(const x of a)for(const z of b){
        const gap=Math.abs(x.pace-z.pace);
        assert(Number.isFinite(gap));
        edges.push({x,z,gap});
      }
      edges.sort((u,v)=>u.gap-v.gap||u.x.i-v.x.i||u.z.i-v.z.i);
      const n=paired.length;
      for(const {x,z,gap} of edges){
        if(used.has(x.i)||used.has(z.i))continue;
        assert(x.i!==z.i&&cell(x)===key&&cell(z)===key);
        used.add(x.i);used.add(z.i);
        paired.push({a:x.i,b:z.i,half:order(x.i)&1,gap,band:band(x.y)});
      }
      assert.equal(paired.length-n,Math.min(a.length,b.length));
    }
    return paired;
  });
}

function summarize(pairs){
  const n=pairs.length;
  if(!n)return {n};
  const describe=k=>{
    const wins=count(pairs,p=>p[k]===1),ties=count(pairs,p=>p[k]===.5);
    return {wins,ties,losses:n-wins-ties,concordance:(wins+.5*ties)/n};
  };
  return {n,paceGap:pairs.reduce((s,r)=>s+r.gap,0)/n,
    signal:describe('signal'),rotation:describe('rotation')};
}

export function compare(matches,signals,reps=5000){
  const pairs=matches.map(r=>{
    const winner=k=>{
      const a=signals.get(r.a)[k],b=signals.get(r.b)[k];
      assert([a,b].every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
      return Math.abs(a-b)<=1e-12?.5:Number(a>b);
    };
    return {...r,signal:winner('signal'),rotation:winner('rotation')};
  });
  const result=summarize(pairs);
  if(!pairs.length)return result;
  const strata=[0,1].map(f=>pairs.filter(r=>r.half===f));
  result.halves=strata.map(summarize);
  result.byPositiveBand=each(bands,k=>summarize(pairs.filter(r=>r.band===k)));
  result.difference=result.signal.concordance-result.rotation.concordance;
  if(strata.some(a=>a.length<2))return {...result,pass:false};
  const concordance=new Float64Array(reps),difference=new Float64Array(reps);
  let seed=392;
  for(let i=0;i<reps;i++)for(const a of strata)for(let j=0;j<a.length;j++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const r=a[Math.floor(seed/4294967296*a.length)];
    concordance[i]+=r.signal;difference[i]+=r.signal-r.rotation;
  }
  const interval=a=>{
    a.sort();
    const t=Math.floor(reps*.025);
    return {lower:a[t]/pairs.length,upper:a[reps-t-1]/pairs.length};
  };
  result.limits={signal:interval(concordance),difference:interval(difference)};
  result.pass=result.signal.concordance>=.60&&result.limits.signal.lower>.5&&result.limits.difference.lower>0;
  return result;
}

export function analyze(rows){
  const {report}=capacity(rows);
  assert(report.permitted);
  const signals=new Map(rows.map(r=>[r.i,r]));
  const matches=matching(rows);
  const results=each(names,k=>{
    assert.equal(matches[k].length,report.counts[k].B);
    return compare(matches[k],signals);
  });
  return {matches,results,pass:Object.keys(needs).every(k=>results[k].pass)};
}

export async function screen(rows,extract){
  const {report,selected}=capacity(rows);
  const base={initial:report,reductions:reductions(rows)};
  if(!report.permitted)return {...base,stop:'matching capacity'};
  return {...base,...await extract(selected)};
}
