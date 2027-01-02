import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,groups} from '../E386-order-scale/order.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {band} from '../E415-direction-costs/direction.mjs';
import {policy} from '../E418-switch-benefit/score.mjs';
import {arms} from '../E428-beginner-augmentation/augment.mjs';
import {report} from '../E428-beginner-augmentation/evaluate.mjs';

export function transitions(rows,original,key){
  const events=rows.map((r,j)=>{
    const prior=original[j],R=display(r[key]);
    assert.deepEqual([prior.y,prior.H,prior.B,prior[key]],[r.y,r.H,r.B,r[key]]);
    const before=display(policy(prior,key,'protected'))<R;
    const after=display(policy(r,key,'protected'))<R;
    return {b:band(r.y),before,after,low:R<=r.y};
  });
  return each(Object.keys(groups).filter(b=>b!=='upperAll'),b=>{
    const subgroup=events.filter(r=>groups[b].includes(r.b));
    const count=f=>subgroup.filter(f).length;
    return {n:subgroup.length,was:count(r=>r.before),now:count(r=>r.after),
      added:count(r=>!r.before&&r.after),withdrawn:count(r=>r.before&&!r.after),
      newLow:count(r=>r.low&&!r.before&&r.after),savedLow:count(r=>r.low&&r.before&&!r.after)};
  });
}

export function evaluate(held,control){
  const prior=report(held,control);
  return each(arms,arm=>each(models,key=>{
    const result=prior[arm][key].switch;
    const moves=transitions(held[arm],held.original,key);
    for(const [b,r] of Object.entries(moves)){
      const row=result.tables.grid[b];
      assert.equal(r.n,row.n);
      assert.equal(r.now,row.R.cuts);
      assert.equal(r.added+r.withdrawn,row.original.changed);
      assert.equal(r.newLow,row.original.further);
      assert.equal(r.newLow-r.savedLow,row.R.further-prior.original[key].switch.tables.grid[b].R.further);
    }
    return {...result,moves};
  }));
}
