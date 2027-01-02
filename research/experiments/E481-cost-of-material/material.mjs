import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {paired} from '../E480-search-warnings/warnings.mjs';

const modes=['moves','peers'];
const sum=(a,f)=>a.reduce((s,v)=>s+Number(f(v)),0);
const n=(a,f)=>a.filter(f).length;
const loss=w=>[w.best-w.played,w.curveBest-w.curvePlayed];
const winning=w=>w.played>=.95&&w.curvePlayed>=.95;
const names=['top','winning','lost','severe','substantial','other'];
const level=['protected','lost','severe','substantial','other'];
const protectedMove=k=>k==='top'||k==='winning';
const rate=(a,b)=>b?1000*a/b:null;
export function classify(w){
  if(w.top)return 'top';
  if(winning(w))return 'winning';
  if(w.best<=.05&&w.curveBest<=.05)return 'lost';
  if(loss(w).every(v=>v>=.30-1e-12))return 'severe';
  if(loss(w).every(v=>v>=.10-1e-12))return 'substantial';
  return 'other';
}

export function game(keys){
  assert(keys.length);
  if(keys.every(protectedMove))return 'protected';
  if(keys.every(k=>k==='lost'))return 'lost';
  if(keys.includes('severe'))return 'severe';
  if(keys.includes('substantial'))return 'substantial';
  return 'other';
}

export function summary(pool){
  const events=[],games=[],unproved=[];
  assert(pool.every(g=>g.indexed));
  for(const g of pool){
    const hits=g.events.filter(w=>w.realized);
    assert.equal(hits.length,g.risk.realized);
    if(hits.length){
      events.push(...hits);
      const keys=hits.map(classify);
      games.push({kind:game(keys),multiple:hits.length>1,mixed:new Set(keys).size>1,
        onlyTop:keys.every(k=>k==='top'),anyTop:keys.includes('top'),
        one:hits.some(w=>loss(w).some(v=>v>=.30-1e-12)),forced:hits.some(w=>w.forced)});
    }
    const open=g.events.filter(w=>w.missed&&w.depth===0);
    assert.equal(g.unproved,open.length>0);
    unproved.push(...open);
  }
  const tally=each(level,k=>n(games,v=>v.kind===k)),counts=each(names,k=>n(events,w=>classify(w)===k));
  assert.equal(sum(Object.values(tally),v=>v),games.length);
  assert.equal(sum(Object.values(counts),v=>v),events.length);
  const decisions=sum(pool,g=>g.risk.n);
  return {n:pool.length,decisions,games:games.length,events:events.length,rate:rate(events.length,decisions),
    tally,counts,multiple:n(games,v=>v.multiple),mixed:n(games,v=>v.mixed),
    onlyTop:n(games,v=>v.onlyTop),anyTop:n(games,v=>v.anyTop),
    anySevere:n(games,v=>v.one),forced:n(games,v=>v.forced),
    unresolved:{games:n(pool,g=>g.unproved),events:unproved.length,budget:n(unproved,w=>w.stopped),
      mate:n(unproved,w=>w.playedMate>0),winning:n(unproved,w=>!(w.playedMate>0)&&winning(w)),
      other:n(unproved,w=>!(w.playedMate>0)&&!winning(w))}};
}

export function compare(players,group,seed){
  const blocks=new Map();
  const totals=[0,0,0,0];
  for(const p of players){
    const a=[0,0,0,0];
    for(const g of p.games){
      const k=group(g);
      if(k===null)continue;
      assert(k===0||k===1);
      a[2*k]+=g.risk.realized*p.weight;a[2*k+1]+=g.risk.n*p.weight;
    }
    for(let i=0;i<4;i++)totals[i]+=a[i];
    if(!blocks.has(p.stratum))blocks.set(p.stratum,[]);
    blocks.get(p.stratum).push(a);
  }
  const delta=([a,b,c,d])=>b&&d?rate(a,b)-rate(c,d):null;
  const samples=[];
  for(let i=0;i<5000;i++){
    const current=[0,0,0,0];
    for(const block of blocks.values())for(let j=0;j<block.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const a=block[Math.floor(seed/2**32*block.length)];
      for(let k=0;k<4;k++)current[k]+=a[k];
    }
    const v=delta(current);
    if(v!==null)samples.push(v);
  }
  samples.sort((a,b)=>a-b);
  const q=p=>samples[Math.ceil(p*samples.length)-1];
  return {flagged:rate(totals[0],totals[1]),unflagged:rate(totals[2],totals[3]),
    delta:delta(totals),missing:5000-samples.length,ci:samples.length?[q(.025),q(.975)]:null};
}

export function evaluate(rows,prior){
  const players=paired(rows);
  let seed=481;
  const cells=each(Object.keys(prior.cells),key=>{
    const ref=prior.cells[key],{sample,band}=ref;
    const set=players.filter(p=>p.sample===sample&&p.band===band);
    const pool=set.flatMap(p=>p.games),pairs=set.filter(p=>p.pair);
    const eligible=g=>['free','split'].includes(g.type)&&!g.events.some(w=>w.immediate);
    const all=summary(pool),old=summary(pool.filter(g=>g.old===1));
    assert.equal(all.n,ref.coverage.games);assert.equal(all.decisions,ref.coverage.decisions);
    assert.equal(old.games,ref.old.realized);
    const methods=each(modes,m=>{
      const sw=g=>g.switches[m].combined;
      const group=g=>eligible(g)?sw(g).chrono?0:1:null;
      const high=g=>group(g)===0;
      const selected=pool.filter(high),extra=g=>g.type==='split';
      const compareWith=(pool,b)=>{const a=summary(pool);assert.equal(a.n,b.games.n);
        assert.equal(a.games,b.games.realized);assert.equal(a.unresolved.games,b.games.unknown);
        assert.equal(b.all.n,pairs.length);assert.equal(a.tally.severe,0);return a;};
      const check=ref.methods[m].combined.chrono.filters.mate;
      const other=ref.methods[m].extra.chrono.filters.mate;
      const flagged=compareWith(selected,check),unflagged=summary(pool.filter(g=>group(g)===1));
      assert.equal(unflagged.tally.severe,0);
      assert.equal(flagged.n+unflagged.n,n(pool,eligible));
      const cleaner=pairs.map(p=>p.pair[0]).filter(high),worse=pairs.map(p=>p.pair[1]).filter(high);
      assert.equal(cleaner.length,check.all.cleaner);assert.equal(worse.length,check.all.worse);
      assert.equal(cleaner.filter(extra).length,other.all.cleaner);
      const subset=compareWith(selected.filter(extra),other);
      const routed=summary(selected.filter(g=>['both','lost'].includes(sw(g).group)));
      const fallback=summary(selected.filter(g=>['neither','new'].includes(sw(g).group)));
      assert.equal(routed.n+fallback.n,selected.length);assert.equal(routed.events+fallback.events,flagged.events);
      return {flagged,unflagged,compare:compare(set,group,seed++),subset,routed,fallback,
        gained:summary(selected.filter(g=>!sw(g).baseline)),cleaner:summary(cleaner),worse:summary(worse),
        cleanerExtra:summary(cleaner.filter(extra))};
    });
    return {sample,band,all,old,methods};
  });
  assert.equal(sum(Object.values(cells),c=>c.all.n),rows.length*3);
  return {cells};
}
