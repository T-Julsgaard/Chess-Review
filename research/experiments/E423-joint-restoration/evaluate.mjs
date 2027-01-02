import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,groups,near,paired} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {band,sum} from '../E415-direction-costs/direction.mjs';
import {policy} from '../E418-switch-benefit/score.mjs';
import {checks,impact} from '../E422-upward-repairs/repair.mjs';

const names=Object.keys(groups).filter(b=>b!=='upperAll');
const refs=['B','R','S'];

export function table(rows,scale,prior){
  const D=scale==='grid'?display:x=>x;
  const items=rows.map(r=>{
    assert(r.S<=r.v&&r.v<=Math.max(r.R,r.B));
    const a=each(refs,k=>impact(r,r.v,scale,k));
    return {b:band(r.y),a,raised:Number(D(r.v)>D(r.S)),
      worse100:Number(a.S.gain<=-100),improved100:Number(a.S.gain>=100)};
  });
  return each(names,b=>{
    const part=items.filter(r=>groups[b].includes(r.b)),n=part.length;
    const before=prior.table[b];
    assert.equal(n,before.n);
    const totals=each(refs,k=>{
      const v=each(Object.keys(part[0].a[k]),name=>sum(part,r=>r.a[k][name]));
      for(const field of ['gain','repairs','elsewhere'])v[field]/=n;
      return v;
    });
    for(const k of ['B','R']){
      const old=before['from'+k];
      near(totals[k].gain-old.gain,totals.S.gain);
      near(totals[k].repairs+totals[k].elsewhere,totals.S.gain);
      assert(totals[k].further<=old.further&&totals[k].tie<=(old.tie??0));
    }
    return {n,required:before.required,...totals,raised:sum(part,r=>r.raised),
      worse100:sum(part,r=>r.worse100),improved100:sum(part,r=>r.improved100)};
  });
}

function gate(scales){
  const input=each(['grid','raw'],s=>each(names,b=>{
    const {n,required,B,R}=scales[s][b];
    return {n,required,B:B.gain*n,R:R.gain*n,furtherB:B.further,furtherR:R.further,tieB:B.tie,tieR:R.tie};
  }));
  return checks(input);
}

export function report(held,baseline,proof){
  const sparse=bands.filter(b=>held.filter(r=>band(r.y)===b).length<100);
  const results=each(models,key=>{
    const data=held.map(r=>({B:r.B,R:r[key],S:policy(r,key,'protected'),y:r.y,choices:r.lifts[key]}));
    const old=baseline.results[key].protected.scales;
    return each(['keep','restore','natural','protected'],arm=>{
      const rows=data.map(r=>({...r,v:arm==='keep'?r.S:arm==='restore'?Math.max(r.B,r.R):r.choices[arm]}));
      const scales=each(['grid','raw'],s=>table(rows,s,old[s]));
      const checks=gate(scales);
      const limits=each(refs,k=>{
        const C=rows.map(r=>display(r[k])),R=rows.map(r=>display(r.v));
        const values=paired({C,R,S:C,O:R},rows.map(r=>r.y));
        return each(names,b=>{
          near(values[b].total.mean,scales.grid[b][k].gain);
          return values[b].total;
        });
      });
      return {scales,checks,limits,passed:!sparse.length&&checks.feasible};
    });
  });
  return {input:digest(held),proof,results,sparse};
}
