// One paired row per player. E321's inverse-sampling weights describe the
// general frame. A zero-weight targeted case only enters the below-800 audit.
import assert from 'node:assert/strict';

const bands=['below','lower','midLow','midHigh','upper','high'];
const groups={
  general:bands,
  below:['below','supplement'],
  generalBelow:['below'],
  lower:['lower'],
  midLow:['midLow'],
  midHigh:['midHigh'],
  upper:['upper'],
  high:['high'],
  intermediate:['midLow','midHigh'],
  under2000:bands.slice(0,5),
  upperAll:['upper','high']
};
const band=y=>bands[Number(y>=800)+Number(y>=1000)+Number(y>=1400)+Number(y>=1800)+Number(y>=2000)];
const display=x=>50*Math.round(Math.max(0,Math.min(5000,x))/50);
const effects=['alreadyLow','cuts','further','helped','hurt','hurt100','crossed'];
const metrics=['mae','bias','shownMae','shownBias'];
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const zeros=keys=>each(keys,()=>0);
const counts=()=>({sampled:zeros(effects),weighted:zeros(effects)});
const cell=()=>({n:0,weight:0,base:zeros(metrics),next:zeros(metrics),
  raw:counts(),shown:counts(),gain:0,differences:[]});

function addEstimate(totals,x,shown,y,w) {
  totals.mae+=w*Math.abs(x-y);
  totals.bias+=w*(x-y);
  totals.shownMae+=w*Math.abs(shown-y);
  totals.shownBias+=w*(shown-y);
}

function addEffects(totals,a,b,target,y,w) {
  // Compare ties and crossings on one grid. Measure error against the
  // unrounded observed target, including when a and b are displayed values.
  const alreadyLow=a<=target,cuts=b<a;
  const delta=Math.abs(b-y)-Math.abs(a-y);
  const event={alreadyLow,cuts,further:alreadyLow&&cuts,helped:delta<0,
    hurt:delta>0,hurt100:delta>=100,crossed:a>target&&b<target};
  for (const name of effects) if (event[name]) {
    totals.sampled[name]++;
    totals.weighted[name]+=w;
  }
}

// Resample paired player-level reductions in absolute error, retaining the
// observed size and constant design weight of each true-band/source stratum.
// Draw once per stratum so overlapping groups share the same replicates.
// Intervals describe variation across players at this fixed mix, not the
// sampling error of the finite frame. Absent strata contribute no rows.
function resample(cells,reps) {
  let state=322;
  for (const c of cells) {
    if (c.n<2) continue;
    const draws=c.draws=new Float64Array(reps);
    for(let i=0;i<reps;i++) {
      let total=0;
      for(let j=0;j<c.n;j++) {
        state=(Math.imul(state,1664525)+1013904223)>>>0;
        total+=c.differences[Math.floor((state/4294967296)*c.n)];
      }
      draws[i]=total;
    }
  }
}

function describe(cells,reps) {
  const strata=cells.filter(c=>c.n);
  const sum=f=>strata.reduce((s,c)=>s+f(c),0);
  const n=sum(c=>c.n),weighted=sum(c=>c.n*c.weight);
  const effective=n?weighted**2/sum(c=>c.n*c.weight**2):0;
  assert(Number.isFinite(weighted) && Number.isFinite(effective),'Invalid weighted totals');
  const mean=f=>weighted?sum(f)/weighted:null;
  const estimate=k=>each(metrics,m=>mean(c=>c[k][m]));
  const harm=k=>each(['sampled','weighted'],type=>each(effects,name=>sum(c=>c[k][type][name])));
  const gain={gain:mean(c=>c.gain),lower:null,upper:null};
  // A singleton cannot supply within-stratum variation. Retain the point
  // estimate and counts, suppress both endpoints for any affected group.
  if (reps && n && strata.every(c=>c.n>=2)) {
    const values=new Float64Array(reps);
    for(const c of strata) {
      for(let i=0;i<reps;i++) values[i]+=c.draws[i];
    }
    values.sort();
    const tail=Math.floor(reps*.025);
    gain.lower=values[tail]/weighted;
    gain.upper=values[reps-1-tail]/weighted;
  }
  return {n,weighted,effective,base:estimate('base'),next:estimate('next'),gain,
    raw:harm('raw'),shown:harm('shown')};
}

export function audit(rows,reps=0) {
  assert(Array.isArray(rows) && rows.length,'Expected paired player rows');
  assert(Number.isSafeInteger(reps) && reps>=0,'Invalid bootstrap repetitions');
  const cells=each([...bands,'supplement'],cell);
  for (const {y,weight,base,next} of rows) {
    assert([y,weight,base,next].every(Number.isFinite),'Non-finite audit input');
    assert(y>0 && y<2500,'Expected rating below 2500');
    if (weight===0) assert(y<800,'Only below-800 supplements may have zero weight');
    else assert(weight>=1 && (y>=1000 || weight===1),'Invalid census or sample weight');
    const c=cells[weight===0?'supplement':band(y)];
    const w=weight===0?1:weight;
    assert(!c.n || c.weight===w,'Design weight must be constant within band');
    c.n++;
    c.weight=w;
    const a=display(base),b=display(next);
    addEstimate(c.base,base,a,y,w);
    addEstimate(c.next,next,b,y,w);
    addEffects(c.raw,base,next,y,y,w);
    addEffects(c.shown,a,b,display(y),y,w);
    const difference=w*(Math.abs(base-y)-Math.abs(next-y));
    c.gain+=difference;
    if (reps) c.differences.push(difference);
    assert([c.base.mae,c.next.mae,c.gain].every(Number.isFinite),'Weighted error overflow');
  }
  assert(bands.some(k=>cells[k].n),'Missing general frame');
  // E321 sampled 1800–2499 together before this additional diagnostic split.
  assert(!cells.upper.n || !cells.high.n || cells.upper.weight===cells.high.weight,
    'Inconsistent 1800–2499 design weight');
  if (reps) resample(Object.values(cells),reps);
  return each(Object.keys(groups),key=>describe(groups[key].map(k=>cells[k]),reps));
}
