import assert from 'node:assert/strict';

export const removed=row=>row.base.final&&!row.candidate.final;
const count=(rows,predicate)=>rows.filter(predicate).length;
const breakdown=keys=>Object.fromEntries([...new Set(keys)].sort().map(k=>[k,count(keys,v=>v===k)]));

function stats(rows) {
  const num=fn=>count(rows,fn);
  const checks=rows.filter(r=>r.base.requested).map(r=>r.base.verification);
  return {decisions:rows.length,games:new Set(rows.map(r=>r.index)).size,
    players:new Set(rows.map(r=>Math.floor(r.index/3))).size,
    screens:breakdown(rows.map(r=>r.screen)),playedTop:num(r=>r.top),stationary:num(r=>r.stationary),
    bookMatches:num(r=>r.bookMatch),bookOverrides:num(r=>r.base.book),primarySearches:num(r=>r.fresh),
    boardConsulted:num(r=>r.base.consulted),local:breakdown(rows.map(r=>r.local.result)),
    firstCurrent:num(r=>r.base.first),firstCandidate:num(r=>r.candidate.first),
    finalCurrent:num(r=>r.base.final),finalCandidate:num(r=>r.candidate.final),
    removed:num(removed),added:num(r=>!r.base.final&&r.candidate.final),
    removedByProof:breakdown(rows.filter(removed).map(r=>r.local.result)),
    checks:checks.length,accepted:count(checks,v=>v.received),withheld:count(checks,v=>!v.received),
    differentTop:count(checks,v=>!v.sameTop),differentMate:count(checks,v=>v.sameMate===false),
    pending:count(checks,v=>v.pending),candidateChecks:num(r=>r.candidate.requested)};
}

export function summarize(rows) {
  assert.equal(rows.length,22);
  assert.equal(new Set(rows.map(r=>r.index+'/'+r.ply)).size,rows.length);
  const all=stats(rows);
  assert.equal(all.screens.ordinary,1);
  assert.equal(all.screens.decisive,1);
  assert(all.primarySearches<=1);
  return {schema:'E328-v1',role:'D024 selected local removals, Brilliant versus other only',
    primary:all.removed,followUp:all.removed>0,noAdded:all.added===0,pairedInputsUnchanged:true,
    all,under2000:stats(rows.filter(r=>r.under2000)),
    ordinary:stats(rows.filter(r=>r.screen==='ordinary')),
    decisive:stats(rows.filter(r=>r.screen==='decisive'))};
}
