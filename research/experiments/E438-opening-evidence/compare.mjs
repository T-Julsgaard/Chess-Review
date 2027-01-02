import assert from 'node:assert/strict';
import {each,bands,groups,near} from '../E386-order-scale/order.mjs';
import {band,change,sum} from '../E415-direction-costs/direction.mjs';

const arms=['pace','plain'],sides=['own','opposite'],scales=['raw','grid'];
const count=(rows,p)=>sum(rows,r=>Number(p(r)));
const group=Object.keys(groups).filter(g=>g!=='upperAll');
const select=(rows,g)=>rows.filter(r=>groups[g].includes(band(r.y)));

export function coverage(rows){
  return each(sides,s=>{
    const f=rows.map(r=>r.features[s]);
    const n=count(f,v=>v.games>=2);
    return {n:rows.length,supported:n,share:n/rows.length,
      games:[0,1,2,3].map(i=>count(f,v=>v.games===i)),
      slots:sum(f,v=>v.slots),available:sum(f,v=>v.available),late:sum(f,v=>v.late),
      unknown:sum(f,v=>v.unknown),anyLate:count(f,v=>v.late>0)};
  });
}
export function summary(rows,key,grid){
  const n=rows.length;
  return each(sides,s=>{
    const deltas=rows.map(r=>{
      const v=r.scores[key][s];
      const b=change(r,v,grid),a=change({B:r[key],y:r.y},v,grid);
      if(r.features[s].value===null)assert.equal(v,r[key]);
      return {...a,vsB:b.gain,unsafeB:b.further||b.tie};
    });
    const avg=f=>sum(deltas,f)/n;
    return {n,mae:avg(v=>v.after),gain:avg(v=>v.gain),vsB:avg(v=>v.vsB),
      better:count(deltas,v=>v.gain>0),worse:count(deltas,v=>v.gain<0),
      severe:count(deltas,v=>v.gain<=-100),major:count(deltas,v=>v.gain>=100),
      shift:avg(v=>Math.abs(v.end-v.start)),cut:count(deltas,v=>v.cut),
      further:count(deltas,v=>v.further),unsafeRank:count(deltas,v=>v.further||v.tie),
      unsafeB:count(deltas,v=>v.unsafeB)};
  });
}

function intervals(rows){
  let seed=438;
  const reps=5000,fields=arms.flatMap(key=>scales.flatMap(s=>['rank','opposite'].map(c=>[key,s,c])));
  const draws=each(bands,b=>{
    const v=select(rows,b).map(r=>fields.map(([key,s,c])=>{
      const B=c==='rank'?r[key]:r.scores[key].opposite;
      return change({B,y:r.y},r.scores[key].own,s==='grid').gain;
    }));
    const result=Array.from({length:reps},()=>new Float64Array(fields.length));
    for(const draw of result)for(let j=0;j<v.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const one=v[Math.floor(seed/4294967296*v.length)];
      for(let i=0;i<one.length;i++)draw[i]+=one[i];
    }
    return {n:v.length,result};
  });
  return each(group,g=>{
    const parts=groups[g].map(b=>draws[b]),n=sum(parts,v=>v.n);
    const out=each(arms,()=>each(scales,()=>({})));
    for(const [i,[k,s,c]] of fields.entries()){
      const values=Array.from({length:reps},(_,t)=>sum(parts,p=>p.result[t][i])/n).sort((a,b)=>a-b);
      out[k][s][c]=[values[125],values[4874]];
    }
    return out;
  });
}
export function compareChoices(rows,prior){
  const support=each(group,g=>coverage(select(rows,g)));
  const byForecast=each(['B','H'],k=>each(bands,b=>{
    const set=rows.filter(r=>band(r[k])===b);
    return set.length?coverage(set):null;
  }));
  const limits=intervals(rows);
  const stats=each(arms,key=>each(scales,s=>each(group,g=>{
    const p=prior[s].groups[g],out=summary(select(rows,g),key,s==='grid');
    for(const v of Object.values(out)){
      assert.equal(v.n,p.n);
      near(v.mae+v.gain,p.changes[key].full.mae);near(v.mae+v.vsB,p.start);
    }
    return out;
  })));
  const covered=bands.slice(0,5).every(b=>support[b].own.n>=50&&support[b].own.share>=.5);
  const decisions=each(arms,key=>{
    const low=stats[key].raw.under2000.own;
    const ci=limits.under2000[key].raw;
    const signal=covered&&low.gain>=2&&ci.rank[0]>0&&ci.opposite[0]>0;
    const beginner=bands.slice(0,2).every(b=>stats[key].raw[b].own.gain>=10&&limits[b][key].raw.rank[0]>0);
    const means=scales.every(s=>bands.slice(0,4).every(b=>{
      const r=stats[key][s][b].own;
      return r.gain>=0&&r.vsB>=(bands.indexOf(b)<2?prior[s].groups[b].required:0);
    }));
    const safe=scales.every(s=>!stats[key][s].general.own.unsafeB&&!stats[key][s].general.own.unsafeRank);
    return {covered,signal,beginner,means,safe,advance:signal&&beginner&&means&&safe&&!prior.sparse.length};
  });
  return {support,byForecast,stats,limits,decisions};
}
