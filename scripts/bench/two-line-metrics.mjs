// Pair every comparison within a position. Keep full-game costs separate from
// enriched Great checks and compare early labels before the offer queue runs.
import assert from 'node:assert/strict';

export const sum = values => values.reduce((total,x) => total+x,0);
export function median(values) {
  const sorted = values.slice().sort((x,y)=>x-y), n = sorted.length;
  return n ? (sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2 : null;
}
export function elapsed(costs, workers = 4) {
  const queue = Array(workers).fill(0);
  for (const ms of costs) queue[queue.indexOf(Math.min(...queue))] += ms;
  return Math.max(...queue);
}

export function policy(row, n, gated, protect) {
  const ref = row.results[16];
  if (protect && gated) return {...ref, direct:true};
  // Separate exploratory replay. Each failed attempt incurs its full cold search cost.
  const budgets = n === 'ladder' ? [20000,40000,80000] : [n];
  let ms = 0;
  for (const budget of budgets) {
    const test = row.results[budget];
    ms += test.ms;
    if (test.valid) return {result:test.result,ms};
  }
  return {result:ref.result,ms:ms+ref.ms,retry:true};
}

function fraction(a,b) { return b ? a/b : null; }
export function greatCounts(base, variant) {
  assert.equal(base.length, variant.length);
  const c = {kept:0,lost:0,added:0,changed:0};
  for (let i=0;i<base.length;i++) {
    if (base[i] === 'great') variant[i] === 'great' ? c.kept++ : c.lost++;
    else if (variant[i] === 'great') c.added++;
    if (base[i] !== variant[i]) c.changed++;
  }
  return c;
}

// A deterministic game-level bootstrap accounts for multiple moves per game.
// A boundary with zero observed failures cannot establish zero future risk.
export function agreements(games) {
  const total = field => sum(games.map(g => g[field]));
  const kept = total('kept'), lost = total('lost'), added = total('added');
  let state = 38277;
  function sample() {
    state = (Math.imul(1664525,state)+1013904223) >>> 0;
    return games[Math.floor(state*games.length/4294967296)];
  }
  const recalls = [], precisions = [];
  for (let k=0;k<2000;k++) {
    let a=0,b=0,c=0;
    for (let j=0;j<games.length;j++) {
      const row = sample();
      a+=row.kept; b+=row.lost; c+=row.added;
    }
    if (a+b) recalls.push(a/(a+b));
    if (a+c) precisions.push(a/(a+c));
  }
  function interval(values) {
    values.sort((a,b)=>a-b);
    if (!values.length || values[0]===values.at(-1)) return null;
    return [0.025,0.975].map(q=>values[Math.floor(q*values.length)]);
  }
  return {kept,lost,added,changed:total('changed'),affected:games.filter(g=>g.changed).length,
    recall:fraction(kept,kept+lost), precision:fraction(kept,kept+added),
    recall95:interval(recalls), precision95:interval(precisions)};
}

const move = line => line.pv.split(' ')[0];
export function comparePanels(ref, candidate, critical) {
  const first = ref.bestmove===candidate.bestmove;
  const second = ref.lines.length>=2 ? move(ref.lines[1])===move(candidate.lines[1]) : null;
  const a = critical(ref), b = critical(candidate);
  return {first,second,pair:second===null ? null : first && second,
    criticalLost:a && !b,criticalAdded:b && !a};
}
