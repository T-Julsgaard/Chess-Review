import assert from 'node:assert/strict';
import {build,predict} from '../E283-performance-review/candidate.mjs';
import {combine} from '../E284-high-ratings/candidate.mjs';

export const folds=[0,1,2,3,4];
export function crossfit(rows,e,model){
  assert(rows.every(r=>['train','validation','reference'].includes(r.role)&&folds.includes(r.fold)));
  const training=rows.filter(r=>r.role==='train');
  const partitions=Map.groupBy(rows,r=>r.game);
  for(const g of partitions.values())assert(g.length===2&&g[0].role===g[1].role&&g[0].fold===g[1].fold);
  function score(r,m){
    const x=r[e],v=predict(m,x.inputs);
    const plain=combine({...v,used:false},r.style,null).candidate;
    const base=combine(v,r.style,r.timedStyle).candidate;
    assert(Math.abs(base-plain)<=100.000001);
    Object.assign(x,{plain,base,prior:v.plain});
  }
  for(const f of folds){
    const fit=training.filter(r=>r.fold!==f).map(r=>({...r[e].inputs,split:'train',ratingTarget:r.y}));
    const m=build(fit,model.weighted);
    for(const r of training)if(r.fold===f)score(r,m);
  }
  for(const r of rows)if(r.role!=='train')score(r,model);
}
