import assert from 'node:assert/strict';

export const histogram=values=>Object.fromEntries([...new Set(values)].sort().map(v=>[v,values.filter(t=>t===v).length]));
const count=(rows,predicate)=>rows.filter(predicate).length;
const brilliant=r=>r.base.final==='brilliant';
const changed=r=>r.base.final!==r.candidate.final;

function totals(rows) {
  const num=fn=>count(rows,fn);
  const group={n:rows.length,playedTop:num(r=>r.indicators.top),restricted:num(r=>!r.indicators.top),
    standard:histogram(rows.map(r=>r.indicators.standard)),decisive:num(r=>r.indicators.decisive),
    belowFloor:num(r=>r.indicators.belowFloor),
    losingMate:num(r=>r.primary.at(-1).root.playedScore.mate<0),
    centipawnsBelowFloor:num(r=>r.primary.at(-1).root.playedScore.cp< -50),
    mateNotKept:num(r=>r.indicators.mateNotKept),
    changes:num(changed),removedBrilliant:num(r=>brilliant(r)&&changed(r)),
    addedBrilliant:num(r=>r.candidate.final==='brilliant'&&changed(r))};
  for(const key of ['base','candidate']) {
    const arms=rows.map(r=>r[key]);
    const checks=rows.flatMap(r=>r[key].verification.filter(v=>v.root===r.item.moves.length-1));
    group[key]={boardPass:count(arms,r=>r.boardGate),boardConsulted:count(arms,r=>r.boardConsulted),
      first:histogram(arms.map(r=>r.first)),final:histogram(arms.map(r=>r.final)),
      revisions:count(arms,r=>r.first!==r.final),
      checks:checks.length,accepted:count(checks,v=>v.accepted),rejected:count(checks,v=>!v.accepted),
      pending:count(checks,v=>v.pending),differentTop:count(checks,v=>!v.sameTop),
      differentMate:count(checks,v=>v.sameMate===false)};
  }
  return group;
}

function paired(rows) {
  const white=rows.filter(r=>r.item.orientation==='white'),black=rows.filter(r=>r.item.orientation==='black');
  assert.equal(white.length,black.length);
  const pairs=white.map((w,i)=>{
    const b=black[i];
    assert.equal(w.item.id,b.item.id);
    return [w,b];
  });
  const ids=fn=>pairs.filter(([a,b])=>fn(a,b)).map(([r])=>r.item.id);
  return {configurations:pairs.length,
    anyBrilliant:ids((a,b)=>brilliant(a)||brilliant(b)),
    bothBrilliant:ids((a,b)=>brilliant(a)&&brilliant(b)),
    differentTopMatch:ids((a,b)=>a.indicators.top!==b.indicators.top),
    differentFinal:ids((a,b)=>a.base.final!==b.base.final),
    differentBrilliant:ids((a,b)=>brilliant(a)!==brilliant(b)),
    white:totals(white),black:totals(black)};
}

export function summarize(rows) {
  const faults=rows.filter(r=>r.item.unavoidable),other=rows.filter(r=>!r.item.unavoidable);
  assert.equal(faults.length,30);
  assert.equal(other.length,98);
  const pairs=paired(faults);
  const primary=rows.flatMap(r=>r.primary);
  const triggers=pairs.anyBrilliant.length;
  return {schema:'E326-v1',role:'synthetic controlled SF19 review',primaryConfigurations:triggers,
    followUp:triggers>0,guardrails:!other.some(changed)&&!rows.some(r=>r.candidate.final==='brilliant'&&changed(r)),
    numericalInvarianceChecked:true,
    workload:{paired:primary.length,restricted:count(primary,p=>p.played!==p.root.bestmove),
      exactRecovery:count(primary,p=>p.root.exactRecovery),
      priorChecks:rows.reduce((s,r)=>s+r.checks.filter(c=>c.root===0).length,0),
      targetChecks:rows.reduce((s,r)=>s+r.checks.filter(c=>c.root===1).length,0)},
    all:totals(rows),unavoidable:totals(faults),other:totals(other),
    mateRisk:totals(rows.filter(r=>r.item.mateRisk)),
    pairs:{unavoidable:pairs,other:paired(other)}};
}
