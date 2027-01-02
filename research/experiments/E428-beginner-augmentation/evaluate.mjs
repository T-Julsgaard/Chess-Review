import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,groups,near,paired} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {band,metrics} from '../E415-direction-costs/direction.mjs';
import {policy} from '../E418-switch-benefit/score.mjs';
import {checks} from '../E422-upward-repairs/repair.mjs';
import {arms} from './augment.mjs';

const names=Object.keys(groups).filter(b=>b!=='upperAll');
const scales=['grid','raw'];
const score=(r,key,stage)=>stage==='rank'?r[key]:policy(r,key,'protected');

function compare(rows,grid,prior,arm){
  const refs=['B','R','original',...(arm==='expanded'?['reweighted']:[])];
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

export function gates(tables,ci){
  const normalized=each(scales,s=>each(names,b=>{
    const {n,required,B,R}=tables[s][b];
    return {n,required,B:B.gain*n,R:R.gain*n,furtherB:B.further,furtherR:R.further,tieB:B.tie,tieR:R.tie};
  }));
  const c=checks(normalized);
  const sparse=bands.filter(b=>normalized.grid[b].n<100);
  const promising=bands.slice(0,2).every(b=>ci[b].lower>0&&scales.every(s=>tables[s][b].original.gain>0))
    &&bands.slice(2,4).every(b=>scales.every(s=>tables[s][b].original.gain>=0));
  return {checks:c,sparse,promising,pass:!sparse.length&&c.feasible};
}

export function report(held,baseline){
  const identity=arm=>digest(held[arm].map(({B,H,y,fold})=>({B,H,y,fold})));
  const base=identity('original');
  return each(arms,arm=>{
    assert.equal(identity(arm),base);
    return each(models,key=>each(['rank','switch'],stage=>{
      const rows=held[arm].map((r,j)=>({
        y:r.y,B:r.B,R:held.original[j][key],
        original:score(held.original[j],key,stage),
        reweighted:score(held.reweighted[j],key,stage),estimate:score(r,key,stage)
      }));
      const prior=baseline.results[key].protected.scales;
      const tables=each(scales,s=>compare(rows,s==='grid',prior[s].table,arm));
      if(arm==='original')for(const s of scales)for(const b of names){
        const {fromB,fromR}=prior[s].table[b];
        near(tables[s][b].B.gain,fromB.gain-(stage==='rank'?fromR.gain:0));
        near(tables[s][b].original.gain,0);
      }
      const ci=limits(rows,'original',tables.grid);
      const extra=arm==='expanded'?limits(rows,'reweighted',tables.grid):null;
      return {tables,ci,extra,...gates(tables,ci)};
    }));
  });
}
