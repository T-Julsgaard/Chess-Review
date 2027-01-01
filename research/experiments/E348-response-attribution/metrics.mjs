import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {interval} from '../E324-peer-visibility/metrics.mjs';
import {band} from '../E341-move-response/metrics.mjs';
import {blocks,each} from './attribute.mjs';

const sum=(a,f)=>a.reduce((s,r)=>s+f(r),0);
const wsum=(a,f)=>sum(a,r=>r.w*f(r));
const mass=a=>sum(a,r=>r.w);
const ratio=(x,n)=>n?x/n:null;
const avg=(a,f)=>ratio(wsum(a,f),mass(a));
const size=a=>({n:a.length,weighted:mass(a),effective:a.length?mass(a)**2/sum(a,r=>r.w**2):0});
const event=(a,f)=>{
  const keep=a.filter(f),weighted=mass(keep);
  return {n:keep.length,weighted,rate:ratio(weighted,mass(a))};
};
const scales={raw:x=>x,shown:display};
const delta=(r,key,s)=>scales[s](r.after[key])-scales[s](r.before[key]);
const decline=(r,s,severe)=>severe?delta(r,'direct',s)<=-100:delta(r,'direct',s)<0;

function impact(rows,key,s){
  const change=r=>delta(r,key,s);
  const a=event(rows,r=>change(r)>0),b=event(rows,r=>change(r)<0),tie=event(rows,r=>change(r)===0);
  assert.equal(a.n+b.n+tie.n,rows.length);
  return {up:a,down:b,tied:tie,down100:event(rows,r=>change(r)<=-100),mean:avg(rows,change),
    worstDrop:rows.length?rows.reduce((v,r)=>Math.max(v,-change(r)),0):null,
    hiddenDrop:event(rows,r=>change(r)===0&&delta(r,key,'raw')<0)};
}

function contributions(rows,names,value){
  const negative=each(names,k=>wsum(rows,r=>Math.max(0,-value(r,k))));
  const total=sum(Object.values(negative),v=>v);
  return each(names,k=>({
    mean:avg(rows,r=>value(r,k)),negativeMean:ratio(negative[k],mass(rows)),
    negativeShare:ratio(negative[k],total),negative:event(rows,r=>value(r,k)<-1e-9)
  }));
}

function attribute(rows,s,severe){
  const hits=rows.filter(r=>decline(r,s,severe)),others=rows.filter(r=>!decline(r,s,severe));
  const reverted=(r,k)=>{
    const a=r.explain[s],d=a.reverted[k]-a.before;
    return severe?d<=-100:d<0;
  };
  const names=Object.keys(hits[0]?.explain.feature??{});
  return {
    ...size(hits),mean:avg(hits,r=>delta(r,'direct',s)),
    inputs:each(['base','shipped'],k=>impact(hits,k,s)),
    blocks:contributions(hits,blocks,(r,k)=>r.explain[s].parts[k]),
    ablation:each(blocks,k=>({
      removed:event(hits,r=>!reverted(r,k)),introduced:event(others,r=>reverted(r,k))
    })),
    // Always raw, even on a subset selected by a visible decline.
    rawMean:avg(hits,r=>delta(r,'direct','raw')),
    rawFeatures:contributions(hits,names,(r,k)=>r.explain.feature[k])
  };
}

function group(list){
  const rows=list.filter(r=>r.explain);
  return {players:size(list),eligible:size(rows),flatWdl:event(rows,r=>r.flat),
    perfectQuality:event(rows,r=>r.clean),zeroOpportunity:event(rows,r=>r.zero),
    methods:each(['shipped','base','direct'],k=>each(Object.keys(scales),s=>impact(rows,k,s))),
    attribution:each(Object.keys(scales),s=>({
      down:attribute(rows,s,false),down100:attribute(rows,s,true)
    }))};
}

export function report(list){
  assert(list.length);
  const names=list.find(r=>r.explain)?.explain.groups??{};
  for(const r of list){
    assert(r.y>0&&r.y<2500&&r.band===band(r.y)&&Number.isFinite(r.w)&&r.w>=1);
    assert(Number.isInteger(r.n)&&r.n>=10);
    if(!r.explain){assert(!r.before&&!r.after);continue;}
    assert(r.loss>=.10-1e-12&&Number.isFinite(r.loss));
    assert.deepEqual(r.explain.groups,names);
    for(const k of ['before','after']){
      assert([r[k].direct,r[k].shipped,r[k].base].every(Number.isFinite));
      assert.equal(r[k].direct,r.explain.raw[k]);
      assert.equal(display(r[k].direct),r.explain.shown[k]);
    }
  }
  const target=list.filter(r=>r.y<2000),eligible=target.filter(r=>r.explain);
  const groups={under2000:group(target),general:group(list),
    ...each(['below','lower','midLow','midHigh','upper','high'],k=>group(list.filter(r=>r.band===k))),
    beginner:group(list.filter(r=>r.y<1000)),middle:group(list.filter(r=>r.y>=1000&&r.y<1800)),
    short:group(target.filter(r=>r.n<20)),medium:group(target.filter(r=>r.n>=20&&r.n<40)),
    long:group(target.filter(r=>r.n>=40)),
    moderate:group(eligible.filter(r=>r.loss<.25)),major:group(eligible.filter(r=>r.loss>=.25))};
  const difference=each(Object.keys(scales),s=>{
    const f=r=>Number(delta(r,'direct',s)<0)-Number(delta(r,'shipped',s)<0);
    const paired=interval(eligible,f);
    if(!eligible.some(f))paired.lower=paired.upper=null;
    return paired;
  });
  const found=each(Object.keys(scales),s=>eligible.length?groups.under2000.methods.direct[s].down.n>0:null);
  return {groups,difference,found,featureGroups:names};
}
