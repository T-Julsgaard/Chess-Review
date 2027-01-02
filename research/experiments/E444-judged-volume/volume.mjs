import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {band} from '../E377-broad-tails/metrics.mjs';
import {match} from '../E439-peer-transition/transition.mjs';
import {assign} from '../E443-peer-crossfit/crossfit.mjs';

const eps=1e-12,bands=['below','lower','midLow','midHigh'];
const count=(rows,f)=>rows.reduce((n,r,i)=>n+Number(f(r,i)),0);
export function pool(rows,kind){
  const flags=[];
  for(const [id,p] of rows.entries()){
    const pair=pairIndices(p.games.map(g=>g.legacy))[kind];
    if(!pair)continue;
    for(const [side,i] of pair.entries()){
      const g=p.games[i];
      if(g.legacy.raw===-1)flags.push({id,side,x:Math.max(...g.extra.base),keep:g.transition.raw===-1});
    }
  }
  return flags;
}

// Fractional shares at the global cutoff. A player contributes the
// multiplicity of their entire triple even with two qualifying games.
export function contrast(sorted,w){
  let n=0,fixed=0,control=0,swaps=0;
  for(const r of sorted)if(r.keep){
    n+=w[r.id];fixed+=w[r.id]*r.side;
  }
  let remaining=n;
  for(let i=0;i<sorted.length&&remaining;){
    const x=sorted[i].x;
    let size=0,useful=0,excluded=0;
    while(i<sorted.length&&sorted[i].x<=x+eps){
      const r=sorted[i++],m=w[r.id];
      size+=m;useful+=m*r.side;
      if(!r.keep)excluded+=m;
    }
    if(!size)continue;
    const take=Math.min(remaining,size);
    control+=useful*take/size;
    swaps+=excluded*take/size;
    remaining-=take;
  }
  assert.equal(remaining,0);
  return {n,fixed,control,swaps,delta:n?(fixed-control)/n:null};
}

export function paired(flags,size,seed){
  const rows=flags.slice().sort((a,b)=>a.x-b.x);
  const w=new Uint32Array(size).fill(1);
  const point=contrast(rows,w);
  const share=match(rows.map(r=>r.x),point.n);
  assert(Math.abs(point.control-count(rows,(r,i)=>r.side*share[i]))<1e-8);
  assert(Math.abs(point.swaps-count(rows,(r,i)=>r.keep?0:share[i]))<1e-8);
  const players=new Set(rows.map(r=>r.id)).size;
  const keptPlayers=new Set(rows.filter(r=>r.keep).map(r=>r.id)).size;
  const draws=[];
  if(point.n)for(let i=0;i<5000;i++){
    w.fill(0);
    for(let j=0;j<size;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      w[Math.floor(seed/2**32*size)]++;
    }
    const x=contrast(rows,w);
    if(x.delta!==null)draws.push(x.delta);
  }
  draws.sort((a,b)=>a-b);
  const ci=players>=40&&draws.length===5000&&draws[124]<draws[4874]?[draws[124],draws[4874]]:null;
  return {size,players,keptPlayers,original:flags.length,originalOther:count(flags,r=>r.side),
    ...point,valid:draws.length,ci};
}

export function assess({players,details},reference,kind,seed){
  assert.equal(players.length*3,details.length);
  const scored=players.map((p,i)=>({...p,games:p.games.map((g,j)=>assign(g,details[3*i+j]))}));
  const supplemental=kind==='supplement';
  const selected=scored.filter(p=>kind==='cal'||(p.sample!=='general')===supplemental);
  return each(supplemental?bands.slice(0,2):bands,b=>{
    const rows=selected.filter(p=>band(p.y)===b);
    assert(new Set(rows.map(p=>p.weight)).size===1);
    const volume=count(rows.flatMap(p=>p.games),g=>g.transition.raw===-1);
    const tests=each(['all','exceptional'],k=>{
      const sample=paired(pool(rows,k),rows.length,seed++);
      const s=reference[b][k];
      const main=kind==='cal'?s.clean:s.clean.counts;
      const other=kind==='cal'?s.other:s.other.counts;
      assert.equal(sample.n-sample.fixed,kind==='cal'?main.n:main.transition);
      assert.equal(sample.fixed,kind==='cal'?other.n:other.transition);
      assert.equal(sample.originalOther,kind==='cal'?other.raw:other.legacy);
      assert.equal(sample.original-sample.originalOther,kind==='cal'?main.raw:main.legacy);
      return sample;
    });
    const outside=volume-tests.all.n;
    assert(outside>=0);
    return {volume,outside,...tests};
  });
}
export function decision(samples){
  const checks=each(['cal','general'],k=>{
    const x=samples[k];
    const main=x.lower.all;
    return {supported:main.players>=40&&main.keptPlayers>=20,positive:main.delta>eps,
      precise:!!main.ci&&main.ci[0]>eps,
      intermediate:['midLow','midHigh'].every(b=>x[b].all.delta!==null&&x[b].all.delta>=-eps)};
  });
  return {checks,advance:Object.values(checks).every(c=>Object.values(c).every(Boolean))};
}
