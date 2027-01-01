import assert from 'node:assert/strict';
import {prepare,limit,sample} from '../E396-history-cap/cap.mjs';

const signals=['own','exposure','opponent'];
const keys=(list,fn)=>Object.fromEntries(list.map(k=>[k,fn(k)]));
const scales=['raw','grid'];
const bands=['below','lower','midLow','midHigh','upper','high'];
const band=y=>bands[[800,1000,1400,1800,2000].filter(x=>y>=x).length];
const sum=(rows,fn)=>rows.reduce((s,r)=>s+fn(r),0);
export function link(row,games){
  assert.equal(games.length,3);
  const fields=['decisions','opportunities','open','unresolved'];
  const combined=keys(['self','other'],side=>keys(fields,k=>sum(games,g=>g[side][k])));
  for(const t of Object.values(combined)){
    assert(Object.values(t).every(v=>Number.isInteger(v)&&v>=0));
    assert(t.decisions>=t.opportunities&&t.opportunities>=t.open&&t.open>=t.unresolved);
  }
  return {...prepare(row),...combined,own:combined.self.unresolved,
    exposure:combined.self.opportunities,opponent:combined.other.unresolved};
}
export function bounded(rows){
  const unsafe=rows.filter(r=>r.S<=r.y&&r.S>r.cap);
  return limit(rows).map(r=>{
    const blocking=keys(signals,()=>false);
    if(r.withScore)for(const j of unsafe){
      if(j.S<r.S||j.m[0]<r.m[0]||j.m[1]<r.m[1]||j.m[2]<r.m[2])continue;
      for(const k of signals)if(j[k]>=r[k])blocking[k]=true;
      if(signals.every(k=>blocking[k]))break;
    }
    if(r.S<=r.y&&r.S>r.cap)assert(signals.every(k=>blocking[k]));
    return {...r,blocking};
  });
}
function group(rows,prior,ceilings){
  if(!rows.length)return {n:0};
  assert.equal(rows.length,prior.n);
  const counts=keys(['self','other'],s=>keys(['decisions','opportunities','open','unresolved'],
    k=>({total:sum(rows,r=>r[s][k]),players:sum(rows,r=>Number(r[s][k]>0))})));
  const rules=keys(signals,k=>{
    const gated=sample(rows.map(r=>({...r,cap:r[k]?r.cap:r.S})));
    const bounds=ceilings?sample(rows.map(r=>({...r,withScore:r.blocking[k]})),true):null;
    return keys(scales,s=>{
      const current=gated[s].cap,base=prior[s];
      assert.deepEqual(gated[s].S,base.S);
      assert(current.cuts<=base.cap.cuts&&current.further<=base.cap.further);
      const ceiling=bounds?.[s].ceilings.withScore??null;
      if(ceiling){
        assert.deepEqual(bounds[s].cap,base.cap);
        assert(ceiling.gain>=base.ceilings.withScore.gain&&ceiling.gain<=base.ceilings.free.gain);
        assert(ceiling.blocked<=base.ceilings.withScore.blocked);
      }
      return {...current,required:base.required,deltaVsCap:current.gain-base.cap.gain,
        lostHelpful:base.cap.helped-current.helped,preventedHarm:base.cap.harmed-current.harmed,
        ceiling,priorCeiling:base.ceilings?.withScore??null};
    });
  });
  return {n:rows.length,counts,rules};
}
export function report(rows,extras,prior){
  const all=bounded(rows);
  const general={all:group(all,prior.general.all,true),
    under2000:group(all.filter(r=>r.y<2000),prior.general.under2000,true),
    ...keys(bands,k=>group(all.filter(r=>band(r.y)===k),prior.general[k],true))};
  const targeted=keys(['below','lower'],k=>group(extras.filter(r=>band(r.start)===k),prior.targeted[k],false));
  const checks=keys(scales,s=>{
    const rule=k=>general[k].rules.own[s];
    const above=k=>rule(k).gain>0&&rule(k).gain>=rule(k).required;
    return {retained:['below','lower'].every(above),
      losses:['midLow','midHigh','upper','under2000','all'].filter(k=>rule(k).gain<0),
      unsafe:[general.all,...Object.values(targeted)].some(g=>{
        const m=g.rules.own[s];return m.further>0||m.roundedTie>0;
      }),ruledOut:['below','lower'].filter(k=>!rule(k).ceiling.possible)};
  });
  const sparse=bands.slice(0,5).filter(k=>general[k].n<75);
  const failed=Object.values(checks).some(c=>!c.retained||c.losses.length||c.unsafe);
  return {general,targeted,checks,sparse,decision:failed?'reject':sparse.length?'unresolved':'development pass'};
}
