import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {interval} from '../E324-peer-visibility/metrics.mjs';
const methods=['shipped','base','direct','current','fiveSoft','fresh','rms'];
const bands=['below','lower','midLow','midHigh','upper','high'];
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const count=(rows,fn)=>rows.filter(fn).length;
const ordered=rows=>rows.slice().sort((a,b)=>a-b);
export const band=y=>bands[[800,1000,1400,1800,2000].filter(t=>y>=t).length];
export function intervention(moves,pairs,losses){
  assert(moves.length===losses.length&&moves.length>=10&&losses.every(Number.isFinite));
  const i=losses.indexOf(Math.max(...losses));
  if(losses[i]<.10-1e-12)return null;
  const r=moves[i],j=r.ply-1;
  assert(!r.top&&pairs[j].length===2);
  const fixed={...r,top:true,loss:0,cpLoss:0,quality:100,played:r.bestExpected};
  return {i,loss:losses[i],moves:moves.with(i,fixed),pairs:pairs.with(j,[pairs[j][0]])};
}

function impact(rows,key,shown){
  const values=rows.map(({y,before,after})=>{
    const a=before[key],b=after[key];
    assert([a,b].every(Number.isFinite));
    const x=shown?display(a):a,z=shown?display(b):b;
    return {delta:z-x,before:x===display(y),after:z===display(y),flat:a===b};
  });
  const n=values.length,list=ordered(values.map(v=>v.delta));
  const up=count(values,v=>v.delta>0),down=count(values,v=>v.delta<0);
  return {n,up,down,tied:n-up-down,down100:count(values,v=>v.delta<=-100),
    gridOnly:count(values,v=>v.delta===0&&!v.flat),
    median:n?(list[Math.floor(n/2)]+list[Math.floor((n-1)/2)])/2:null,
    matchedBefore:count(values,v=>v.before),matchedAfter:count(values,v=>v.after),
    remained:count(values,v=>v.before&&v.after)};
}
function attribution({before:a,after:b}){
  if(a.quality===b.quality)return 'quality';
  if(a.percentile===b.percentile)return 'percentile';
  if(a.rms===b.rms)return 'numeric';
  return display(a.rms)===display(b.rms)?'rounding':'changed';
}
const direction=(r,key)=>Math.sign(display(r.after[key])-display(r.before[key]));
function group(list){
  const rows=list.filter(r=>r.before),common=rows.filter(r=>r.before.rms!==null);
  const byMethod=each(methods,key=>{
    const source=methods.indexOf(key)<3?rows:common;
    return {raw:impact(source,key,false),shown:impact(source,key,true)};
  });
  const reason=each(['quality','percentile','numeric','rounding','changed'],
    key=>count(common,r=>attribution(r)===key));
  assert.equal(Object.values(reason).reduce((a,b)=>a+b),common.length);
  assert.equal(reason.changed,byMethod.rms.shown.up+byMethod.rms.shown.down);
  const match=common.map(r=>({w:1,band:r.extra?'supplement':band(r.y),
    rms:direction(r,'rms'),e313:direction(r,'fiveSoft')}));
  const response=interval(match,r=>Number(r.rms>0)-Number(r.e313>0));
  return {players:list.length,eligible:rows.length,supported:common.length,
    blankWdl:count(rows,r=>r.flat),perfectQuality:count(rows,r=>r.clean),zeroOpportunity:count(rows,r=>r.zero),
    sameDirection:count(match,r=>r.rms===r.e313),response,reason,byMethod};
}

export function report(list){
  assert(list.length);
  for(const r of list){
    assert(r.y>0&&r.y<2500&&(!r.extra||r.y<800)&&r.n>=10);
    if(!r.before){assert(!r.after);continue;}
    assert(r.loss>=.10-1e-12&&r.after);
    assert.equal(r.before.rms===null,r.after.rms===null);
    if(r.before.rms!==null)for(const v of [r.before,r.after])
      assert([v.quality,v.percentile].every(Number.isFinite));
  }
  const natural=list.filter(r=>!r.extra),target=natural.filter(r=>r.y<2000);
  const groups={under2000:group(target),general:group(natural),
    ...each(bands,key=>group(natural.filter(r=>band(r.y)===key))),
    expanded:group(list.filter(r=>r.y<800)),short:group(target.filter(r=>r.n<20)),
    medium:group(target.filter(r=>r.n>=20&&r.n<40)),long:group(target.filter(r=>r.n>=40)),
    moderate:group(target.filter(r=>r.loss>=.10-1e-12&&r.loss<.25)),
    major:group(target.filter(r=>r.loss>=.25))};
  const u=groups.under2000,primary=u.byMethod.rms;
  const checks={support:u.supported>=500,raw:!primary.raw.down,shown:!primary.shown.down,
    visible:u.response.lower!==null&&u.response.lower>0};
  return {groups,checks,pass:Object.values(checks).every(Boolean)};
}
