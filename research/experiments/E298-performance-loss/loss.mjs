import assert from 'node:assert/strict';
import {decode} from '../E282-rating-models/compact.mjs';
import {measure as recovery,decisions} from '../E295-recovery/loss.mjs';

export function bounded(score){
  if(score.mate!=null){
    assert(Number.isInteger(score.mate)&&score.mate!==0);
    return 800*Math.sign(score.mate);
  }
  assert(Number.isFinite(score.cp));
  return Math.max(-800,Math.min(800,score.cp));
}
export function component(best,played){
  const gap=bounded(best)-bounded(played);
  return Math.max(0,Math.min(1,(gap-20)/280));
}
export function evaluate(packed,roots,outcome){
  const rows=decisions(packed,roots,outcome);
  const x=recovery(rows);
  const counts={decisions:rows.length,exact:0,heavy:0,flat:0,lopsided:0,flatLopsided:0,mate:0};
  let sum=0;
  for(const [j,{ply}] of roots.entries()){
    const pair=packed[ply],best=decode(pair[0]).score,played=decode(pair.at(-1)).score;
    const a=component(best,played),b=rows[j];
    assert(a>=0&&a<=1);
    sum+=a;
    const edge=b.best<=.10||b.best>=.90;
    if(edge)counts.lopsided++;
    if(best.mate!=null||played.mate!=null)counts.mate++;
    if(pair.length===1){assert.equal(a,0);assert.equal(b.loss,0);counts.exact++}
    if(a===1){
      counts.heavy++;
      if(b.loss<=.02+1e-12){
        counts.flat++;if(edge)counts.flatLopsided++;
      }
    }
  }
  const candidate=(x.quality-sum/rows.length)/2;
  assert(Number.isFinite(candidate)&&candidate>=-1&&candidate<=0);
  return {...x,candidate,counts};
}
