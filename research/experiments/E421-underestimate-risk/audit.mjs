import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {sum} from '../E415-direction-costs/direction.mjs';
import {objectives} from '../E418-switch-benefit/switch.mjs';
import {report} from '../E418-switch-benefit/score.mjs';
import {report as limits} from '../E420-switch-limits/limits.mjs';

export function adjusted(r,risk){
  return each(models,k=>each(objectives,o=>{
    const s=r.decision[k].protected,p=risk[k][o];
    if(s===null){assert.equal(p,null);return null;}
    assert(Number.isFinite(s)&&Number.isFinite(p)&&p>=0&&p<=1);
    return s-p;
  }));
}

export function compare(rows,reps=5000){
  const n=rows.length;
  assert(n);
  const mean=(values,f)=>sum(values,f)/values.length;
  const by=each(objectives,o=>{
    const bins=[0,.1,.25,.5,.75,.9].map((lo,i,edges)=>{
      const hi=edges[i+1]??1;
      const a=rows.filter(r=>r[o]>=lo&&(hi===1||r[o]<hi));
      return {lo,hi,n:a.length,observed:a.length?mean(a,r=>r.t):null,
        predicted:a.length?mean(a,r=>r[o]):null};
    });
    assert.equal(sum(bins,b=>b.n),n);
    return {bins,brier:mean(rows,r=>(r.t-r[o])**2),
      logLoss:mean(rows,r=>-Math.log(Math.max(1e-15,r.t?r[o]:1-r[o])))};
  });
  const diffs=rows.map(r=>(r.t-r.natural)**2-(r.t-r.protected)**2);
  let seed=421;
  const draws=[];
  for(let i=0;i<reps;i++){
    let total=0;
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      total+=diffs[Math.floor(seed/4294967296*n)];
    }
    draws.push(total/n);
  }
  draws.sort((a,b)=>a-b);
  const t=Math.floor(reps*.025),lower=draws[t];
  return {n,events:sum(rows,r=>r.t),by,delta:by.natural.brier-by.protected.brier,
    lower,upper:draws[reps-t-1],improved:lower>0};
}

export function audit(held,prior,evidence){
  const input=digest(held);
  const revised=held.map(({risk,...r})=>({...r,decision:adjusted(r,risk)}));
  const accuracy=each(models,k=>compare(held.filter(r=>r.risk[k].protected!==null)
    .map(r=>({...r.risk[k],t:Number(display(r[k])<=r.y)}))));
  const scoring=report(revised,prior,evidence);
  const bounds=limits(revised,scoring);
  const passed=each(models,k=>scoring.passed[k].filter(o=>
    Object.values(scoring.results[k][o].scales).every(v=>!v.checks.worseThanRank.length)));
  return {input,proof:evidence,accuracy,scoring,bounds,passed};
}
