import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,groups,near,paired} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {band,metrics} from '../E415-direction-costs/direction.mjs';
import {policy} from '../E418-switch-benefit/score.mjs';
import {gates} from '../E428-beginner-augmentation/evaluate.mjs';
import {transitions} from '../E429-switch-examples/changes.mjs';
import {models as arms} from './decision.mjs';

const names=Object.keys(groups).filter(b=>b!=='upperAll');
const scales=['grid','raw'];
const score=(r,key)=>policy(r,key,'protected');

function compare(rows,grid,prior,arm){
  const refs=['B','R','original',...(arm==='material'?['exposure']:[])];
  return each(names,b=>{
    const sub=rows.filter(r=>groups[b].includes(band(r.y)));
    const {n,required}=prior[b];
    assert.equal(sub.length,n);
    return {n,required,...each(refs,k=>metrics(sub.map(r=>({B:r[k],y:r.y,estimate:r.estimate})),
      'estimate','full',grid))};
  });
}

function limits(rows,baseline,grid){
  const C=rows.map(r=>display(r[baseline])),R=rows.map(r=>display(r.estimate));
  const result=paired({C,R,O:R,S:C},rows.map(r=>r.y));
  return each(names,b=>{
    near(result[b].total.mean,grid[b][baseline].gain);
    return result[b].total;
  });
}

export function useful({checks,tables,ci,control},prior){
  return checks.retained&&scales.every(s=>bands.slice(2,4).every(b=>tables[s][b].original.gain>=0)
    &&tables[s].general.R.further<prior[s].table.general.fromR.further)
    &&ci.general.lower>0&&control.general.lower>0;
}

export function evaluate(held,baseline){
  const identity=arm=>digest(held[arm].map(({B,H,y,fold,plain,pace})=>({B,H,y,fold,plain,pace})));
  assert.equal(digest(held.original),baseline.input);
  return each(arms,arm=>{
    assert.equal(identity(arm),identity('original'));
    return each(models,key=>{
      const rows=held[arm].map((r,j)=>({y:r.y,B:r.B,R:r[key],estimate:score(r,key),
        original:score(held.original[j],key),exposure:score(held.exposure[j],key)}));
      const prior=baseline.results[key].protected.scales;
      const tables=each(scales,s=>compare(rows,s==='grid',prior[s].table,arm));
      const moves=transitions(held[arm],held.original,key);
      for(const [b,r] of Object.entries(moves)){
        const t=tables.grid[b];
        assert.equal(r.n,t.n);
        assert.equal(r.now,t.R.cuts);
        assert.equal(r.added+r.withdrawn,t.original.changed);
        assert.equal(r.newLow,t.original.further);
        assert.equal(r.newLow-r.savedLow,t.R.further-prior.grid.table[b].fromR.further);
        for(const s of scales){
          const q=tables[s][b];
          near(q.original.gain,q.B.gain-prior[s].table[b].fromB.gain);
        }
      }
      const ci=limits(rows,'original',tables.grid);
      const control=arm==='material'?limits(rows,'exposure',tables.grid):null;
      const {checks,sparse,pass}=gates(tables,ci);
      const result={tables,moves,ci,control,checks,sparse,pass};
      return {...result,useful:arm==='material'&&key==='pace'&&useful(result,prior)};
    });
  });
}
