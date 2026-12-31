import assert from 'node:assert/strict';
import {quality,category} from '../E327-brilliant-offers/metrics.mjs';

const classes=['ordinary','decisive','near','outside','otherWin','refund'];
const eligible=k=>k==='ordinary'||k==='decisive';
export function classify(pair,played,offer){
  assert(offer&&pair.at(-1).bestmove===played);
  const a=pair[0],best=a.score,actual=pair.at(-1).score,top=a.bestmove===played;
  assert.equal(pair.length,top?1:2);
  const q=quality(best,actual,2),key=category(q,top,best,actual,offer);
  const mate=best.mate>0&&!(actual.mate>0&&actual.mate<=best.mate);
  const floor=actual.mate!=null?actual.mate<0:actual.cp< -50;
  const loss=q.loss>=2;
  const severe=actual.mate!=null?actual.mate<0:actual.cp<=-150;
  assert(classes.includes(key));
  assert.equal(q.strong,!mate&&!floor&&!loss);
  return {key,top,mate,floor,loss,severe,advantage:q.decisive};
}
export function delta(before,after){
  const retained=eligible(before.key)&&eligible(after.key);
  const left=eligible(before.key)&&!eligible(after.key);
  const entered=!eligible(before.key)&&eligible(after.key);
  const serious=eligible(before.key)&&after.severe;
  const reason=!left?null:after.mate?'mate':after.floor?'floor':after.loss?'loss':after.key;
  return {from:before.key,to:after.key,retained,left,entered,serious,reason,
    topChanged:before.top!==after.top,failMate:after.mate,failFloor:after.floor,failLoss:after.loss};
}
const count=(rows,predicate)=>rows.reduce((s,r)=>s+Number(predicate(r)),0);
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
export function summarize(rows){
  const details=a=>{
    const totals=each(['retained','left','entered','serious','topChanged','failMate','failFloor','failLoss'],
      k=>count(a,r=>r[k]));
    const out=each(classes,k=>count(a,r=>r.to===k));
    const reasons=each(['mate','floor','loss','otherWin','refund'],k=>count(a,r=>r.reason===k));
    const sum=x=>Object.values(x).reduce((s,n)=>s+n,0);
    assert.equal(sum(reasons),totals.left);
    assert.equal(sum(out),a.length);
    return {n:a.length,people:new Set(a.map(r=>Math.floor(r.index/3))).size,
      ...totals,out,reasons};
  };
  return each(['ordinary','decisive','near'],k=>{
    const a=rows.filter(r=>r.from===k);
    const groups={all:()=>true,general:r=>r.general,supplement:r=>!r.general,
      under2000:r=>r.under,high:r=>!r.under,top:r=>r.top,nonTop:r=>!r.top,
      moving:r=>!r.stationary,stationary:r=>r.stationary,taken:r=>r.accepted===true,
      declined:r=>r.accepted===false,unknown:r=>r.accepted===null};
    return each(Object.keys(groups),g=>details(a.filter(groups[g])));
  });
}
