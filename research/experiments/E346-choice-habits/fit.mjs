import assert from 'node:assert/strict';
import {fitWeighted} from '../E322-weighted-histories/weighted.mjs';
import {estimate} from '../E282-rating-models/moves.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {screen} from '../E336-direction-risk/model.mjs';
import {predictors,predict} from '../E344-persistent-errors/model.mjs';
import {crossfit,calibrate,primary as partial} from '../E344-persistent-errors/cells.mjs';
import {band} from './logit.mjs';

export function protection(table,shipped){
  const failed=[];
  for(const k of ['midLow','midHigh']){
    const a=table[k];
    if(a.next.shownMae>a.base.shownMae)failed.push(k+' displayed B');
    for(const m of ['mae','shownMae']){
      if(a.next[m]>shipped[k].next[m])failed.push(k+' '+m+' shipped');
    }
  }
  return failed;
}

export function extended(row,extra){
  const {persistent}=predictors(row);
  assert(Object.keys(extra).length===12&&Object.keys(extra).every(k=>k.startsWith('habit')));
  const rich={...persistent,...extra};
  assert(Object.keys(rich).length===210&&Object.values(rich).every(Number.isFinite));
  return rich;
}
function groupStats(rows){
  return [0,1,2].map(k=>{
    const group=rows.filter(r=>band(r.y)===k);
    const total=group.reduce((s,r)=>s+r.weight,0);
    assert(total>0);
    const average=field=>group.reduce((s,r)=>s+r.weight*r.extra[field],0)/total;
    return {n:group.length,total,relative:['habitLow','habitMid','habitHigh'].map(average)};
  });
}
export function develop(rows,extra,prior,trees,control){
  assert(rows.length===extra.length);
  const items=rows.map((r,i)=>({...r,extra:extra[i]}));
  const training=items.filter(r=>r.role==='fit'),cal=items.filter(r=>r.role==='cal');
  assert(training.length===10445&&cal.length===2317&&rows.length===training.length+cal.length);
  const tree=fitWeighted(training.map(r=>{
    assert.equal(r.weight,1);
    const rich=extended(r,r.extra);
    return {rich,split:'train',weight:1,ratingTarget:r.y-rich.refMean};
  }));
  const old=cal.map(r=>({role:'cal',weight:r.weight,y:r.y,...predict(r,prior,trees)}));
  const aug=cal.map((r,i)=>({...old[i],P:old[i].B+estimate(tree,{rich:extended(r,r.extra)})}));
  const reference=crossfit(old).values,adjusted=crossfit(aug);
  const scores=cal.map((_,i)=>{
    const {B,H,shipped,P}=reference[i];
    return {B,H,shipped,P,previous:reference[i][partial],augmented:aug[i].P,
      primary:adjusted.values[i][partial]};
  });
  const compare=(k,ref='B')=>audit(cal.map(({weight,y},i)=>({
    weight,y,base:scores[i][ref],next:scores[i][k]
  })),5000);
  const tables=Object.fromEntries(Object.keys(scores[0]).map(k=>[k,compare(k)]));
  for(const k of ['B','H','shipped','P','previous']){
    assert.deepEqual(tables[k],control.tables[k==='previous'?partial:k]);
  }
  const added={plain:compare('augmented','P'),partial:compare('primary','previous'),
    shipped:compare('primary','shipped')};
  const guard=screen(tables.primary,tables.H,false);
  const visible=protection(tables.primary,tables.shipped);
  const improves=added.partial.under2000.gain.gain>0;
  const pass=guard.pass&&!visible.length&&improves;
  const results={tables,added,guard,visible,improves,pass,selection:pass?'primary':'B',
    fit:groupStats(training),cal:groupStats(cal),parts:adjusted.parts};
  return {fit:{tree,rules:calibrate(aug),selection:results.selection},results};
}
