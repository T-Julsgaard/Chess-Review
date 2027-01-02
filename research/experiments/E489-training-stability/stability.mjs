import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,groups} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {band,change,sum} from '../E415-direction-costs/direction.mjs';
import {policy,evaluate,checks} from '../E418-switch-benefit/score.mjs';

const count=(a,f)=>a.filter(f).length;
const rules=['original','unanimous','stable'];
const avg=x=>sum(x,t=>t)/x.length;
export function spread(values){
  assert(values.length===4&&values.every(Number.isFinite));
  const mean=avg(values);
  return Math.sqrt(sum(values,t=>(t-mean)**2)/3);
}
export function summary(deletions){
  const benefits=deletions.map(t=>t.gain);
  const mean=avg(benefits),sd=spread(benefits);
  const votes=count(benefits,t=>t>0),unanimous=votes===4;
  return {mean,sd,votes,unanimous,stable:unanimous&&mean>2*sd,
    lost:count(deletions,t=>t.fraction===null),rankSD:spread(deletions.map(t=>t.rank))};
}
export function match(rows){
  const bins=new Map(),pairs=[];
  for(const t of rows){
    const id=[t.fold,t.clock,t.gap,Math.floor(t.margin*10)].join('/');
    if(!bins.has(id))bins.set(id,[]);
    bins.get(id).push(t);
  }
  for(const bin of bins.values()){
    bin.sort((a,b)=>a.margin-b.margin||a.i-b.i);
    for(let i=1;i<bin.length;i+=2)pairs.push([bin[i-1],bin[i]]);
  }
  return pairs;
}
const names=['instability','control','rank','advantage'];
export function compare(pairs,kind){
  const active=pairs.filter(([a,b])=>a[kind]!==b[kind]);
  if(!active.length)return {n:0,pass:false};
  const items=active.map(([x,y])=>{
    const [a,b]=x[kind]?[x,y]:[y,x];
    const credit=v=>.5+.5*Math.sign(v);
    const instability=credit(a.sd-b.sd),control=credit(b.margin-a.margin);
    assert.equal(a.fold,b.fold);
    return {fold:a.fold,instability,control,rank:credit(a.rankSD-b.rankSD),advantage:instability-control};
  });
  const blocks=[0,1,2,3,4].map(f=>items.filter(t=>t.fold===f));
  const draws=each(names,()=>[]);
  let seed=489;
  for(let i=0;i<5000;i++){
    const sums=each(names,()=>0);
    for(const block of blocks)for(let j=0;j<block.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const t=block[Math.floor(seed/4294967296*block.length)];
      for(const k of names)sums[k]+=t[k];
    }
    for(const k of names)draws[k].push(sums[k]/items.length);
  }
  const scores=each(names,k=>{
    const a=draws[k].sort((a,b)=>a-b);
    return {mean:sum(items,t=>t[k])/items.length,low:a[124],high:a[4875]};
  });
  return {n:items.length,byFold:blocks.map(b=>b.length),...scores,
    pass:items.length>=100&&scores.instability.low>.5&&scores.advantage.low>0};
}

function profile(rows){
  return {n:rows.length,unsafe:count(rows,r=>r.unsafe),worse:count(rows,r=>r.worse),
    lost:count(rows,r=>r.lost),unanimous:count(rows,r=>r.unanimous),stable:count(rows,r=>r.stable),
    stableUnsafe:count(rows,r=>r.stable&&r.unsafe),stableWorse:count(rows,r=>r.stable&&r.worse),
    bins:each([0,1,2,3,4],v=>{
      const set=rows.filter(t=>t.votes===v);
      return {n:set.length,unsafe:count(set,r=>r.unsafe),worse:count(set,r=>r.worse)};
    })};
}

export function inherited(rows,key,grid){
  const a=rows.map(t=>({prior:change(t,t[key],grid),after:change(t,t.value,grid)}));
  const base=count(a,r=>r.prior.further),still=count(a,r=>r.prior.further&&r.after.further);
  assert.equal(base,still);
  return {base,still,added:count(a,r=>!r.prior.further&&r.after.further),
    compounded:count(a,r=>r.prior.further&&r.after.end<r.prior.end)};
}

export function report(data,compact,out,prior,baseline){
  assert.equal(out.length,data.length);assert.equal(compact.length,data.length);
  const analysis=each(models,key=>{
    const population=compact.map((r,i)=>{
      const original=policy(r,key,'protected')===r.H&&r.H!==r[key];
      const margin=r.decision[key].protected;
      assert.equal(original,margin>0);
      const stats=summary(out[i].map(t=>t[key]));
      const gap=display(r[key])-display(r.H);
      const shift=change({B:r[key],y:r.y},r.H,true);
      return {...r,...stats,gap,original,margin,clock:!!data[i].timing,i,
        unsafe:shift.further,worse:shift.gain<0};
    });
    const switched=population.filter(t=>t.original);
    const pairs=match(switched);
    const matched={n:pairs.length,unpaired:switched.length-pairs.length*2,
      digest:digest(pairs.map(p=>p.map(t=>t.i))),unsafe:compare(pairs,'unsafe'),worse:compare(pairs,'worse')};
    const accounts=each(['all',...bands],b=>profile(switched.filter(t=>b==='all'||band(t.y)===b)));
    const candidates=each(rules,rule=>{
      const rows=population.map(r=>({...r,value:r.original&&r[rule]?r.H:r[key]}));
      const scales=each(['grid','raw'],s=>{
        const grid=s==='grid';
        const table=each(Object.keys(groups),g=>{
          const sample=rows.filter(r=>groups[g].includes(band(r.y)));
          const v=evaluate(sample,key,grid,prior[s].groups[g]);
          const history=inherited(sample,key,grid);
          assert.equal(history.still+history.added,v.fromB.further);
          if(rule==='original')assert.deepEqual(v,baseline.results[key].protected.scales[s].table[g]);
          return {...v,history};
        });
        return {table,checks:checks(table)};
      });
      const pass=Object.values(scales).every(({checks:c})=>c.averages&&!c.worseThanRank.length&&!c.unsafe.length);
      return {scales,pass};
    });
    return {accounts,matched,candidates,pass:matched.unsafe.pass&&candidates.stable.pass&&!baseline.sparse.length};
  });
  return {analysis,sparse:baseline.sparse};
}
