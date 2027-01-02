import {median, sum} from './two-line-metrics.mjs';

// A screen may only skip an additional check. Missing or incoherent
// iterations always continue. Only the exact depth-16 pair can award Great.
export function route(row, policy) {
  if (row.protected || policy === 'all') return {check:true,probe:0};
  if (policy === 'top') return {check:row.top,probe:0};
  const {depth, minGap, requireTop, requireMatch} = policy;
  if (requireTop && !row.top) return {check:false,probe:0};
  const sample = row.samples[depth];
  if (policy.from && sample?.valid) {
    // Both estimates come from one uninterrupted probe. No second startup.
    const early = row.samples[policy.from];
    const passes = s => !s?.valid || s.match && s.gap >= minGap;
    return {check:passes(early) || passes(sample),probe:sample.nodes};
  }
  if (!sample || !sample.valid) return {check:true,probe:sample?.nodes ?? row.nodes};
  return {check:(!requireMatch || sample.match) && sample.gap >= minGap,probe:sample.nodes};
}

export const policies = {
  all:'all', top:'top',
  either10:{from:8,depth:10,minGap:5},
  either12:{from:10,depth:12,minGap:5},
  bothTop10:{from:8,depth:10,minGap:5,requireTop:true},
  bothTop12:{from:10,depth:12,minGap:5,requireTop:true},
  d8:{depth:8,minGap:2,requireMatch:true},
  d10:{depth:10,minGap:2,requireMatch:true},
  d12:{depth:12,minGap:2,requireMatch:true},
  d14:{depth:14,minGap:2,requireMatch:true},
  top10:{depth:10,minGap:2,requireMatch:true,requireTop:true},
  top12:{depth:12,minGap:2,requireMatch:true,requireTop:true},
  gap10:{depth:10,minGap:2}, gap12:{depth:12,minGap:2},
  match10:{depth:10,minGap:0,requireMatch:true},
  match12:{depth:12,minGap:0,requireMatch:true},
  tight10:{depth:10,minGap:5,requireMatch:true},
  tight12:{depth:12,minGap:5,requireMatch:true}
};
export const count = (rows, f) => rows.filter(f).length;
export function qualifies(row, threshold) {
  return row.wide && (row.old || row.gap >= threshold);
}
export function cost(rows,policy,threshold) {
  let searches=0, miss=0, missedSaves=0, checkedNodes=0, probeNodes=0, skipNodes=0;
  let additional=0, candidates=0;
  for (const r of rows) {
    if (r.protected) continue;
    candidates++;
    const {check,probe} = route(r,policy);
    if (check) { checkedNodes+=r.nodes; searches++; }
    else skipNodes+=probe;
    probeNodes+=probe;
    if (qualifies(r,threshold)) {
      additional++;
      if (!check) { miss++; if (r.save) missedSaves++; }
    }
  }
  const total = sum(rows.filter(r=>!r.protected).map(r=>r.nodes));
  return {candidates,searches,additional,miss,missedSaves,
    recall:additional ? 1-miss/additional : null,
    restartShare:total ? (checkedNodes+probeNodes)/total : null,
    earlyStopShare:total ? (checkedNodes+skipNodes)/total : null};
}
export function frequency(games, threshold) {
  const values = games.map(g=>count(g.rows,r=>qualifies(r,threshold))).sort((a,b)=>a-b);
  return {median:median(values),p90:values[Math.ceil(.9*values.length)-1],max:values.at(-1),zero:values.filter(n=>!n).length};
}
