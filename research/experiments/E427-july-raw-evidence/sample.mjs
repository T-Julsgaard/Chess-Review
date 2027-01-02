import assert from 'node:assert/strict';
import {digest} from '../E404-pace-risk/risk.mjs';

export function join(combined,decisions,rows,expected){
  assert.equal(combined.length,decisions.length);
  const items=combined.map(({i,B,H,y,fold,plain,pace},j)=>{
    const g=rows[i];
    assert.equal(g.sample,'general');
    assert.equal(g.gameY[2],y);
    assert.deepEqual(g.direct.length,3);
    assert.equal(g.direct.reduce((a,b)=>a+b,0)/3,B);
    return {B,H,y,fold,plain,pace,decision:decisions[j]};
  });
  assert.equal(digest(items),expected);
  return items.map((r,j)=>({...r,median:rows[combined[j].i].direct.slice().sort((a,b)=>a-b)[1]}));
}

export function evidence(result){
  const signal=result.pace.comparisons.strict.disjoint.signals.R;
  const passes=signal.order.lower>.5&&signal.choice.lower>.5&&signal.extra.lower>0;
  assert.equal(signal.evidence,passes);
  return passes;
}
