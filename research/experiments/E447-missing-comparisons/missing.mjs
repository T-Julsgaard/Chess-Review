import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {band} from '../E377-broad-tails/metrics.mjs';

const names=['below','lower','midLow','midHigh'];
const count=(rows,f)=>rows.reduce((s,r)=>s+Number(f(r)),0);
const ratio=(x,n)=>n?x/n:null;
const average=(rows,f)=>ratio(count(rows,f),rows.length);
export function classify(v,profile){
  const t=v.tactics,n=t.n,c=profile.contested.length;
  assert.equal(n,profile.all.length);assert(n>0&&c<=n);
  assert.equal(t.rate,t.adverse/n);
  assert.equal(profile.severe,v.severe);
  assert.equal(profile.lostMate,v.lostMate);
  const missing=v.raw===null;
  if(n<10)assert(missing);
  if(c>=10)assert(!missing);
  // Five joint opportunities certify the five-position gate on both
  // scales, but the ten opportunities need not be the same positions.
  const reason=!missing?'supported':n<10?'short':c>=5?'opportunity':'unclear';
  return {missing,reason,n,c,adverse:t.adverse,rate:t.rate,twice:t.adverse>=2,
    realized:t.realized>0,mate:t.missed+t.offered>0,
    early:profile.all.slice(0,10).some(v=>v>=.30-1e-12)};
}
function stats(rows){
  const groups=each(['supported','short','opportunity','unclear'],k=>count(rows,v=>v.reason===k));
  assert.equal(count(Object.values(groups),n=>n),rows.length);
  return {games:rows.length,...groups,missing:rows.length-groups.supported,
    atLeast20:count(rows,r=>r.n>=20),twice:count(rows,r=>r.twice),
    early:count(rows,r=>r.early),realized:count(rows,r=>r.realized),mate:count(rows,r=>r.mate),
    meanDecisions:average(rows,r=>r.n),meanRate:average(rows,r=>r.rate)};
}
export function contrast(a,b,exceptional){
  const absent=a.missing||b.missing;
  const cell=a.missing?(b.missing?'both':'clean'):(b.missing?'other':'complete');
  return {a,b,cell,absent,exceptional,delta:Number(b.missing)-Number(a.missing),
    gap:b.rate-a.rate,short:a.n<10||b.n<10,
    certain:[a,b].every(v=>!v.missing||v.reason==='opportunity'),
    long:[a,b].every(v=>v.n>=20)};
}
function describe(rows){
  return {pairs:rows.length,exceptional:count(rows,r=>r.exceptional),
    gap:average(rows,r=>r.gap),short:count(rows,r=>r.short),
    long:count(rows,r=>r.long),certain:count(rows,r=>r.absent&&r.certain),
    clean:stats(rows.map(r=>r.a)),other:stats(rows.map(r=>r.b))};
}
export function compare(rows,seed){
  const n=rows.length;
  const counts=each(['complete','clean','other','both'],k=>count(rows,r=>r.cell===k));
  assert.equal(count(Object.values(counts),x=>x),n);
  const delta=average(rows,r=>r.delta);
  const signed=rows.map(r=>r.delta),draws=new Float64Array(5000);
  let ci=null;
  if(n>=40&&seed!==null){
    for(let i=0;i<5000;i++){
      let total=0;
      for(let j=0;j<n;j++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        total+=signed[Math.floor(seed/2**32*n)];
      }
      draws[i]=total/n;
    }
    draws.sort();
    if(draws[124]<draws[4874])ci=[draws[124],draws[4874]];
  }
  return {n,counts,delta,ci,complete:describe(rows.filter(r=>!r.absent)),
    incomplete:describe(rows.filter(r=>r.absent))};
}

function report({players,profiles},prior,kind,seed){
  const labels=kind==='supplement'?names.slice(0,2):names;
  assert.equal(players.length*3,profiles.length);
  const included=players.map((p,i)=>({p,i})).filter(({p})=>kind==='cal'||(p.sample!=='general')===(kind==='supplement'));
  return each(labels,b=>{
    const people=included.filter(({p})=>band(p.y)===b);
    assert.equal(new Set(people.map(({p})=>p.weight)).size,1);
    const total=[],pairs=[];
    for(const {p,i} of people){
      const triple=p.games.map((g,j)=>classify(g.legacy,profiles[3*i+j]));
      total.push(...triple);
      const ids=pairIndices(p.games.map(g=>g.legacy));
      if(ids.all){
        const [a,z]=ids.all.map(j=>triple[j]);
        const r=contrast(a,z,!!ids.exceptional);
        assert(r.gap>=.05-1e-12);
        pairs.push(r);
      }
    }
    const all=compare(pairs,seed++),exceptional=compare(pairs.filter(r=>r.exceptional),seed++);
    for(const [k,v] of Object.entries({all,exceptional})){
      assert.equal(v.counts.complete,prior[b][k].n);
      assert.equal(v.n,prior[b][k].pairs);
    }
    const lost=total.filter(g=>g.missing);
    return {players:people.length,total:stats(total),lost:stats(lost),all,exceptional,
      missingClean:stats(pairs.filter(r=>r.a.missing).map(r=>r.a)),
      missingOther:stats(pairs.filter(r=>r.b.missing).map(r=>r.b))};
  });
}
export function missing(cal,fit,prior){
  const samples={cal:report(cal,prior.cal,'cal',447),general:report(fit,prior.general,'general',547),
    supplement:report(fit,prior.supplement,'supplement',647)};
  const direction=each(['cal','general','supplement'],k=>{
    const x=samples[k].lower.all;
    return {moreOther:x.delta>0,positive:!!x.ci&&x.ci[0]>0,
      shortMajority:x.incomplete.short>x.incomplete.pairs/2,
      extended:x.incomplete.long>=20};
  });
  return {samples,direction};
}
