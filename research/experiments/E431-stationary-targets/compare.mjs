import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,groups} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {band,change,sum} from '../E415-direction-costs/direction.mjs';
import {opportunity} from '../E418-switch-benefit/switch.mjs';
import {evaluate,checks,policy} from '../E418-switch-benefit/score.mjs';

export const flags=['other','strict','repeat','newly','attacked'];
export function summary(games){
  assert.equal(games.length,3);
  const total=k=>sum(games,r=>r[k]);
  const gamesWith=games.filter(g=>g.newly+g.attacked>0).length;
  return {other:total('other'),n:total('n'),costly:total('costly'),loss:total('loss'),
    strict:total('newly')+total('attacked'),newly:total('newly'),attacked:total('attacked'),
    repeat:gamesWith>=2?1:0};
}

export function match(data,key,flag){
  const pool=data.filter(r=>r.stats.other>0);
  const vectors=pool.map(r=>({j:r.j,positive:r.stats[flag]>0,other:r.stats.other,
    v:[display(r[key]),display(r.B),display(r.H),r.stats.costly,r.stats.loss,r.stats.n]}));
  const limits=[100,100,100,3,1.5,30];
  const yes=vectors.filter(r=>r.positive),no=vectors.filter(r=>!r.positive);
  const edges=[];
  for(const a of yes)for(const b of no){
    if(a.other!==b.other)continue;
    let d=0;
    for(let i=0;i<limits.length;i++){
      const gap=Math.abs(a.v[i]-b.v[i])/limits[i];
      if(gap>1){d=Infinity;break;}
      d+=gap;
    }
    if(Number.isFinite(d))edges.push({a:a.j,b:b.j,d});
  }
  edges.sort((x,y)=>x.d-y.d||x.a-y.a||x.b-y.b);
  const used=new Set(),pairs=[];
  for(const {a,b} of edges){
    if(used.has(a)||used.has(b))continue;
    used.add(a);used.add(b);pairs.push([a,b]);
  }
  return {yes:yes.length,no:no.length,edges:edges.length,pairs};
}

function interval(scores){
  if(!scores.length)return null;
  let seed=431;
  const n=scores.length,values=[];
  for(let i=0;i<5000;i++){
    let total=0;
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      total+=scores[Math.floor(seed/4294967296*n)];
    }
    values.push(total/n);
  }
  values.sort((a,b)=>a-b);
  return {mean:sum(scores,x=>x)/n,lower:values[125],upper:values[4874]};
}

export function paired(data,key,flag){
  const {yes,no,edges,pairs}=match(data,key,flag);
  const byId=new Map(data.map(r=>[r.j,r]));
  const delta=j=>{
    const r=byId.get(j);
    return change({B:r[key],y:r.y},r.H,true);
  };
  let correct=0,reversed=0,ties=0;
  const scores=pairs.map(([a,b])=>{
    const p=delta(a),q=delta(b);
    if(p.gain>0&&q.further)correct++;
    if(p.further&&q.gain>0)reversed++;
    if(p.gain===q.gain)ties++;
    return .5+.5*Math.sign(p.gain-q.gain);
  });
  return {yes,no,edges,n:pairs.length,hash:digest(pairs),correct,reversed,ties,ordering:interval(scores)};
}

function score(rows,key,prior){
  const sets=each(Object.keys(groups),b=>rows.filter(r=>groups[b].includes(band(r.y))));
  return each(['grid','raw'],s=>{
    const table=each(Object.keys(sets),b=>evaluate(sets[b],key,s==='grid',prior[s].groups[b]));
    const maximum=each(bands.slice(0,2),b=>{
      const part=sets[b],grid=s==='grid';
      return sum(part,r=>change(r,r[key],grid).gain+
        Math.max(0,change({B:r[key],y:r.y},r.value,grid).gain))/part.length;
    });
    return {table,checks:checks(table),maximum};
  });
}

export function report(held,prior){
  const sparse=bands.filter(b=>prior.grid.groups[b].n<100);
  return each(models,key=>{
    const eligible=held.filter(r=>opportunity(r,r[key]));
    assert(eligible.every(r=>r.stats));
    const total=each(['n','costly','loss','other','strict','newly','attacked'],k=>sum(eligible,r=>r.stats[k]));
    const variants=each(flags,flag=>{
      const pairs=flag==='other'?null:paired(eligible,key,flag);
      const scored=each(['all','gated'],mode=>{
        const rows=held.map(r=>{
          const allowed=opportunity(r,r[key])&&r.stats[flag]>0;
          const value=allowed?(mode==='gated'?policy(r,key,'protected'):r.H):r[key];
          return {...r,value};
        });
        const scales=score(rows,key,prior);
        const passed=!sparse.length&&Object.values(scales).every(({checks:c})=>
          c.averages&&!c.worseThanRank.length&&!c.unsafe.length);
        return {scales,passed};
      });
      return {pairs,...scored};
    });
    const {pairs,all}=variants.strict;
    const {maximum,table}=all.scales.grid;
    const reach=bands.slice(0,2).every(b=>maximum[b]>=table[b].required);
    return {n:eligible.length,total,variants,sparse,reach,
      pursue:key==='pace'&&reach&&pairs.n>=100&&pairs.ordering.lower>.5};
  });
}
