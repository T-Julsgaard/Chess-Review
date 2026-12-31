import assert from 'node:assert/strict';

const count=(rows,predicate)=>rows.filter(predicate).length;
const changed=r=>r.kind!=='control';
const removed=r=>r.base.final&&!r.candidate.final;
const added=r=>!r.base.final&&r.candidate.final;
const primary=r=>changed(r)&&removed(r)&&r.base.local?.result==='unavoidable';
const positive=r=>!changed(r)&&r.base.final&&r.base.local?.result==='save';
const category=(rows,spec)=>Object.fromEntries(spec.map(k=>[k,count(rows,r=>r===k)]));
const units=rows=>({decisions:rows.length,games:new Set(rows.map(r=>r.index)).size,
  players:new Set(rows.map(r=>Math.floor(r.index/3))).size});
function armStats(rows,arm) {
  const values=rows.map(r=>r[arm]),checks=values.filter(x=>x.requested).map(x=>x.verification);
  return {offers:count(values,x=>x.local),stationary:count(values,x=>x.stationary),
    proof:category(values.map(x=>x.local?.result),['save','unavoidable','unknown']),
    consulted:count(values,x=>x.consulted),ordinary:count(values,x=>x.screen==='ordinary'),
    decisive:count(values,x=>x.screen==='decisive'),initial:count(values,x=>x.first),
    final:count(values,x=>x.final),finalNonTop:count(rows,r=>r[arm].final&&!r.top),
    finalProof:category(values.filter(x=>x.final).map(x=>x.local.result),['save','unavoidable','unknown']),
    checks:checks.length,accepted:count(checks,v=>v.received),withheld:count(checks,v=>!v.received),
    differentTop:count(checks,v=>!v.sameTop),differentMate:count(checks,v=>v.sameMate===false),
    pending:count(checks,v=>v.pending)};
}

function stats(rows) {
  const num=fn=>count(rows,fn);
  return {...units(rows),kinds:category(rows.map(r=>r.kind),['removed','added','replacement','category','control']),
    playedTop:num(r=>r.top),bookMatches:num(r=>r.bookMatch),bookOverrides:num(r=>r.base.book),
    exhausted:num(r=>r.exhausted),recoveredMetadata:num(r=>r.fresh),twoLineSearches:num(r=>r.check),
    base:armStats(rows,'base'),candidate:armStats(rows,'candidate'),
    primary:units(rows.filter(primary)),removed:units(rows.filter(removed)),added:units(rows.filter(added)),
    lostWithSave:num(r=>removed(r)&&r.base.local.result==='save'),
    changedUnknown:num(r=>(removed(r)&&r.base.local.result==='unknown')||(added(r)&&r.candidate.local.result==='unknown')),
    retainedWithNewOffer:num(r=>r.kind==='replacement'&&r.base.final&&r.candidate.final),
    positiveControls:units(rows.filter(positive)),preservedControls:num(r=>positive(r)&&r.candidate.final)};
}

export function summarize(rows) {
  assert.equal(new Set(rows.map(r=>r.index+'/'+r.ply)).size,rows.length);
  for(const r of rows) {
    for(const arm of [r.base,r.candidate]) {
      assert(!arm.final||arm.local);
      assert.equal(arm.requested,!!arm.verification);
    }
    assert.equal(r.base.book,r.candidate.book);
  }
  const all=stats(rows),controls=stats(rows.filter(r=>!changed(r)));
  const guardrails={noLossWithSave:all.lostWithSave===0,noAdded:all.added.decisions===0,
    controlsStable:controls.removed.decisions===0&&controls.added.decisions===0,
    noUnknownChange:all.changedUnknown===0,positiveCoverage:all.positiveControls.decisions>0};
  const general=rows.filter(r=>!r.supplement);
  const bands=['below','lower','midLow','midHigh','upper','high'];
  assert(rows.every(r=>bands.includes(r.band)&&(!r.supplement||r.band==='below')));
  return {schema:'E334-v1',role:'selected D025 August decisions, Brilliant versus other only',
    primary:all.primary,observed:all.primary.decisions>0,guardrails,
    eligibleForReview:all.primary.decisions>0&&Object.values(guardrails).every(Boolean),
    all,changes:stats(rows.filter(changed)),controls,general:stats(general),
    under2000:stats(general.filter(r=>r.band!=='high')),supplement:stats(rows.filter(r=>r.supplement)),
    generalBands:Object.fromEntries(bands.map(k=>[k,stats(general.filter(r=>r.band===k))]))};
}
