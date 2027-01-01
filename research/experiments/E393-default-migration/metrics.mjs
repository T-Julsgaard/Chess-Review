import assert from 'node:assert/strict';
import {display,shifts,summary} from '../E310-engine-switch/metrics.mjs';

export const bands={all:[0,Infinity],under2500:[0,2500],under2000:[0,2000],under800:[0,800],
  from800:[800,1000],from1000:[1000,1400],from1400:[1400,1800],from1800:[1800,2500],
  upper:[1800,2000],high:[2000,2500],from2500:[2500,Infinity]};
const count=(rows,f)=>rows.filter(f).length;
const sum=(rows,f)=>rows.reduce((s,r)=>s+f(r),0);
function safety(rows,l,r){
  const error=(row,key)=>Math.abs(row[key]-row.rating);
  const delta=row=>error(row,r)-error(row,l);
  const low=rows.filter(row=>row[l]<=row.rating);
  const further=low.filter(row=>row[r]<row[l]);
  return {before:rows.length?sum(rows,row=>error(row,l))/rows.length:null,
    after:rows.length?sum(rows,row=>error(row,r))/rows.length:null,
    helped:count(rows,row=>delta(row)<0),sameError:count(rows,row=>delta(row)===0),
    harmed:count(rows,row=>delta(row)>0),harm100:count(rows,row=>delta(row)>=100),
    lowOrTied:low.length,further:further.length,totalFurther:sum(further,row=>row[l]-row[r])};
}
function transition(rows,prior,next){
  const both=count(rows,r=>prior(r)&&next(r)),newOnly=count(rows,r=>!prior(r)&&next(r));
  const resolved=count(rows,r=>prior(r)&&!next(r));
  return {both,newOnly,resolved,neither:rows.length-both-newOnly-resolved};
}
export function migration(rows,peer=false){
  const [a,b,c]=peer?['c18','c19','rms']:['m18','m19','direct'];
  for(const row of rows){
    assert(Number.isInteger(row.rating)&&row.rating>0);
    for(const k of [a,b,c]){
      assert.equal(row[k],display(row[k]));
      if(!peer)assert.equal(row[k],display(row[k+'Raw']));
    }
  }
  const big=(row,k)=>Math.abs(row[k]-row[a])>=300;
  const change=row=>Math.abs(row[c]-row[a])-Math.abs(row[b]-row[a]);
  const low=(row,k)=>row[a]<=row.rating&&row[k]<row[a];
  const result={sides:rows.length,games:new Set(rows.map(r=>r.id)).size,
    large:{...transition(rows,r=>big(r,b),r=>big(r,c)),
      reversed:count(rows,r=>big(r,b)&&big(r,c)&&(r[b]-r[a])*(r[c]-r[a])<0)},
    closer:count(rows,r=>change(r)<0),farther:count(rows,r=>change(r)>0),
    equalDistance:count(rows,r=>change(r)===0)};
  if(peer)result.matches=[a,b,c].map(k=>count(rows,r=>r[k]===display(r.rating)));
  else result.further=transition(rows,r=>low(r,b),r=>low(r,c));
  for(const [key,l,r] of [['switch',a,b],['formula',b,c],['combined',a,c]]){
    const step=result[key]={display:shifts(rows,l,r)};
    if(!peer){
      step.errors=safety(rows,l,r);
      step.raw=safety(rows,l+'Raw',r+'Raw');
    }
  }
  assert.equal(result.switch.display.ge300,result.large.both+result.large.resolved);
  assert.equal(result.combined.display.ge300,result.large.both+result.large.newOnly);
  return result;
}
export function report(depth,fixed,parent){
  const result={};
  for(const role of ['pooled','train','validation']){
    const out=result[role]={};
    for(const [label,[low,high]] of Object.entries(bands)){
      const filter=r=>(role==='pooled'||r.role===role)&&r.rating>=low&&r.rating<high;
      const d=depth.filter(filter),m=fixed.filter(filter);
      if(!['under2000','upper','high'].includes(label))assert.deepEqual(summary(d,m),parent[role][label]);
      const old=d.filter(r=>r.p18&&r.p19);
      const common=old.filter(r=>Number.isFinite(r.rms));
      out[label]={availability:{depth:d.length,sf18:count(d,r=>r.p18),sf19:count(d,r=>r.p19),
        both:old.length,rms:count(d,r=>Number.isFinite(r.rms)),common:common.length},
        peer:migration(common,true),movesDepth:migration(d),movesAll:migration(m)};
    }
  }
  return result;
}
