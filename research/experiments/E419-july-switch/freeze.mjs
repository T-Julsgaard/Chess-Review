import assert from 'node:assert/strict';
import {each,groups} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {band,group} from '../E415-direction-costs/direction.mjs';
import {learn,decisions} from '../E418-switch-benefit/switch.mjs';
import {report} from '../E418-switch-benefit/score.mjs';

export function isolated(rows,fits){
  const first=rows.map(({B,H,x,timing,plain,pace})=>decisions({B,H,x,timing,plain,pace},fits));
  const readback=JSON.parse(JSON.stringify(fits));
  const backwards=rows.slice().reverse().map(r=>decisions(r,readback)).reverse();
  assert.deepEqual(first,backwards);
  return first;
}

export function freeze(rows){
  const {fits,summary}=learn(rows);
  const proof=digest(isolated(rows,fits));
  assert.equal(summary.models,digest(fits));
  return {fits,summary,proof};
}

export function replication(rows,baseline,fits){
  assert.equal(rows.length,8000);
  const decisions=isolated(rows,fits);
  const compact=rows.map(({B,H,y,fold,plain,pace},j)=>({B,H,y,fold,plain,pace,decision:decisions[j]}));
  const prior=each(['grid','raw'],s=>({groups:each(Object.keys(groups),g=>{
    const subset=compact.filter(r=>groups[g].includes(band(r.y)));
    return group(subset,s==='grid',baseline[s].groups[g]);
  })}));
  const output=report(compact,prior,{models:digest(fits),decisions:digest(decisions)});
  const primary=output.results.pace.protected.scales;
  const replicated=Object.values(primary).every(s=>s.checks.averages);
  return {...output,replicated};
}
