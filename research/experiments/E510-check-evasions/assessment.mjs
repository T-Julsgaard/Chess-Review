import assert from 'node:assert/strict';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {change,band,sum} from '../E415-direction-costs/direction.mjs';
import {options} from '../E499-band-cost/cost.mjs';
import {gain} from '../E501-fixed-action/compare.mjs';

const count=(rows,f)=>sum(rows,x=>Number(f(x)));
const fields=['n','errors','checks','opportunities','danger','exposed','costly'];
const scales=['grid','raw'];

export function aggregate(games){
  assert.equal(games.length,3);
  const a=each(fields,key=>sum(games,t=>t[key]));
  assert(fields.every(k=>Number.isFinite(a[k])&&a[k]>=0));
  assert(a.n>0&&a.errors<=a.n&&a.checks<=a.n&&a.checks>=a.opportunities);
  assert(a.danger<=a.opportunities&&a.exposed<=a.opportunities&&a.costly<=Math.min(a.exposed,a.errors));
  assert(a.opportunities?0<a.danger&&a.danger<a.opportunities:a.danger===0);
  return {...a,rate:a.errors/a.n,risk:a.opportunities?a.danger/a.opportunities:null};
}

export function maximum(t){
  const best={grid:0,raw:0};
  for(const {value} of options(t,'down')){
    const grid=gain(t,value,true),raw=gain(t,value,false);
    if(grid.further||grid.tie||raw.further||grid.gain<0||raw.gain<0)continue;
    assert(t.safe);
    best.grid=Math.max(best.grid,grid.gain);
    best.raw=Math.max(best.raw,raw.gain);
  }
  return best;
}

export function match(rows){
  const yes=rows.filter(t=>t.stats.costly>0);
  const no=rows.filter(t=>t.stats.opportunities&&!t.stats.costly);
  const edges=[];
  for(const a of yes)for(const b of no){
    if(a.clock!==b.clock||a.stats.opportunities!==b.stats.opportunities)continue;
    const gaps=[Math.abs(a.p-b.p)/.05,Math.abs(a.stats.rate-b.stats.rate)/.03,
      Math.abs(a.stats.risk-b.stats.risk)/.2];
    if(gaps.every(x=>x<=1))edges.push({a:a.i,b:b.i,d:sum(gaps,x=>x)});
  }
  edges.sort((x,y)=>x.d-y.d||x.a-y.a||x.b-y.b);
  const used=new Set(),pairs=[];
  for(const {a,b} of edges){
    if(used.has(a)||used.has(b))continue;
    used.add(a);used.add(b);pairs.push([a,b]);
  }
  return {positive:yes.length,negative:no.length,edges:edges.length,pairs};
}

function interval(scores){
  const n=scores.length;
  if(!n)return null;
  const mean=sum(scores,x=>x)/n;
  if(n<50)return {mean};
  let seed=510;
  const samples=Array.from({length:5000},()=>{
    let v=0;
    for(let i=0;i<n;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      v+=scores[Math.floor(seed/4294967296*n)];
    }
    return v/n;
  }).sort((a,b)=>a-b);
  return {mean,lo:samples[125],hi:samples[4874]};
}

export function paired(rows){
  const {pairs,...stats}=match(rows),by=new Map(rows.map(t=>[t.i,t]));
  assert.equal(by.size,rows.length);
  const scores=[],prior=[],delta=[];
  let beginners=0;
  for(const [i,j] of pairs){
    const a=by.get(i),b=by.get(j);
    if(a.safe===b.safe)continue;
    beginners+=Number(Math.min(a.y,b.y)<1000);
    const v=Number(a.safe),old=a.p===b.p ? .5 : a.p>b.p ? v : 1-v;
    scores.push(v);prior.push(old);delta.push(v-old);
  }
  const cue=interval(scores),base=interval(prior),gain=interval(delta);
  return {...stats,n:pairs.length,proof:digest(pairs),discordant:scores.length,beginners,
    correct:sum(scores,x=>x),cue,base,gain,pass:beginners>=20&&cue?.lo>.5&&gain?.lo>0};
}

export function report(cases,previous,archive,direction,events,data){
  const byIndex=new Map(events);
  assert.equal(byIndex.size,events.length);
  const analysis=each(['pace','plain'],key=>{
    const rows=cases[key].map(t=>({...t,stats:aggregate(byIndex.get(data[t.i].i)),best:maximum(t)}));
    const groups=each(['general',...bands],b=>{
      const r=b==='general'?rows:rows.filter(t=>band(t.y)===b);
      const n=r.length,safe=count(r,t=>t.safe),old=previous.analysis[key].groups[b];
      assert.equal(n,old.n);assert.equal(safe,old.safe);
      const summary=each(['opportunities','exposed','costly'],field=>{
        const chosen=r.filter(t=>t.stats[field]>0);
        return {players:chosen.length,safe:count(chosen,t=>t.safe),low:count(chosen,t=>t.grid.further)};
      });
      return {n,safe,summary,events:each(fields,k=>sum(r,t=>t.stats[k]))};
    });
    const ceilings=each(bands.slice(0,2),b=>{
      const all=archive.held.filter(t=>band(t.y)===b),n=all.length;
      const eligible=rows.filter(t=>band(t.y)===b);
      return {n,...each(scales,s=>{
        const ref=direction[s].groups[b];
        const start=sum(all,t=>change(t,t[key],s==='grid').gain)/n;
        const required=Math.max(0,sum(all,t=>change(t,t.H,s==='grid').gain)/(2*n));
        assert.equal(n,ref.n);near(start,ref.changes[key].full.gain);near(required,ref.required);
        const ceiling=each(['costly','opportunities','unrestricted'],f=>start+
          sum(eligible,t=>f==='unrestricted'||t.stats[f]>0?t.best[s]:0)/n);
        assert(ceiling.costly<=ceiling.opportunities&&ceiling.opportunities<=ceiling.unrestricted);
        return {start,required,...ceiling};
      })};
    });
    const possible=each(['costly','opportunities','unrestricted'],f=>
      Object.values(ceilings).every(r=>scales.every(s=>r[s][f]>=r[s].required)));
    return {groups,ceilings,possible,paired:paired(rows)};
  });
  return {input:digest(events),selected:events.length,analysis};
}
