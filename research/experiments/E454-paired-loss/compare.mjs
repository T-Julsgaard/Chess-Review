import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {first} from '../E315-moves-recognition/metrics.mjs';
import {apply,compare} from '../E452-rating-contrasts/ratings.mjs';
import {fit,quality,training,segments} from './fit.mjs';

const names=['peers','rms','candidate','moves','direct','before','after','plain','learned'];
const raw=shown=>({shown});
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
function order(pairs,k){
  const values=pairs.map(([a,b])=>Math.sign(a[k].shown-b[k].shown));
  return {agreement:mean(values.map(x=>(x+1)/2)),wins:values.filter(x=>x>0).length,
    ties:values.filter(x=>x===0).length,losses:values.filter(x=>x<0).length};
}
export function percentile(sorted,x){
  function position(strict){
    let lo=0,hi=sorted.length;
    while(lo<hi){
      const mid=(lo+hi)>>>1;
      if(sorted[mid]<x||(!strict&&sorted[mid]===x))lo=mid+1;else hi=mid;
    }
    return lo;
  }
  assert(sorted.length>0&&Number.isFinite(x));
  return Math.round(50*(position(true)+position(false))/sorted.length);
}
export function pairedMate(games){
  const bad=g=>g.tactics.missed||g.tactics.offered;
  return first(games,g=>g.tactics.mate&&!bad(g),bad);
}
export function improve(g,b){
  const q=g.quality;
  let idx=-1;
  for(let i=0;i<q.length;i++){
    if(q[i][0]>0&&q[i][1]<100&&(idx===-1||q[i][1]<q[idx][1]))idx=i;
  }
  if(idx===-1)return null;
  const x=segments(q.map((v,j)=>j===idx?[v[0],100]:v));
  return quality(x,b);
}
export function assess(rows){
  let seed=454;
  const summary=pairs=>({n:pairs.length,order:each(names,k=>order(pairs,k)),
    peers:compare(pairs,'rms','candidate',seed++),
    percentile:compare(pairs,'before','after',seed++),
    raw:compare(pairs,'plain','learned',seed++),
    vsDirect:compare(pairs,'direct','after',seed++),
    vsMoves:compare(pairs,'moves','after',seed++)});
  const group=players=>{
    const pairs=players.map(p=>p.pair).filter(Boolean);
    const games=players.flatMap(p=>p.games);
    const mate=players.map(p=>pairedMate(p.games)).filter(Boolean);
    const changed=games.filter(g=>g.response);
    return {players:players.length,all:summary(pairs),mate:summary(mate),
      exceptional:summary(players.filter(p=>p.exceptional).map(p=>p.pair)),
      incomplete:summary(pairs.filter(p=>p.some(g=>g.unsupported))),
      cleanOnly:summary(pairs.filter(([a,b])=>a.early&&!b.early)),
      worseOnly:summary(pairs.filter(([a,b])=>!a.early&&b.early)),
      response:{n:changed.length,raw:changed.filter(g=>g.response.raw).length,
        peers:changed.filter(g=>g.response.peers).length,
        percentile:changed.filter(g=>g.response.percentile).length},
      flat:each(names,k=>players.filter(p=>p.games.every(g=>g[k].shown===p.games[0][k].shown)).length)};
  };
  const samples=each(['cal','general','supplement'],k=>each(
    k==='supplement'?['below','lower']:['below','lower','midLow','midHigh'],
    b=>group(rows.filter(r=>r.sample===k&&r.band===b))));
  const screen=each(['peers','percentile'],k=>each(['cal','general'],s=>{
    const g=samples[s],lower=g.lower.all[k];
    const nonnegative=r=>r.n>0&&r[k].delta>=0&&!r[k].missing;
    return {positive:!!lower.ci&&lower.ci[0]>0,below:nonnegative(g.below.all),
      incomplete:nonnegative(g.lower.incomplete),
      middle:['midLow','midHigh'].every(b=>['all','incomplete','exceptional'].every(z=>nonnegative(g[b][z])))};
  }));
  return {samples,screen};
}
export function evaluate(rows,reference,folds){
  const models=[];
  for(let f=0;f<=5;f++){
    const started=Date.now();
    const model=fit(training(rows,f)),b=model.b;
    const ref=reference.filter((_,i)=>folds[i]!==f);
    const peers=ref.map(v=>({rating:v.rating,weight:1,quality:quality(v.segments,b)}));
    const pool=rows.filter(p=>p.pool===f).flatMap(p=>p.games);
    assert(pool.length>0&&ref.length%3===0);
    const base=ref.map(r=>r.rms).sort((a,b)=>a-b);
    const trained=peers.map(r=>r.quality).sort((a,b)=>a-b);
    const jobs=[];
    for(const g of pool){
      const x=quality(g.segments,b);
      g.plain=raw(g.squares);g.learned=raw(x);
      g.before=raw(percentile(base,g.squares));g.after=raw(percentile(trained,x));
      const add=(q,key)=>jobs.push({y:g.y,start:g.y,n:g.n,squares:q,g,key});
      add(x,'candidate');
      const better=improve(g,b);
      if(better!==null){
        assert(better>=x);
        add(better,'improved');
      }
    }
    const checks=apply(jobs,{bandwidth:200,peers},'rms');
    for(const t of jobs){
      assert(t.rms);
      t.g[t.key]=t.rms;
      if(t.key==='improved'){
        const g=t.g,h=percentile(trained,t.squares);
        assert(t.rms.raw>=g.candidate.raw&&t.rms.shown>=g.candidate.shown&&h>=g.after.shown);
        g.response={raw:t.squares>g.learned.shown,peers:t.rms.shown>g.candidate.shown,percentile:h>g.after.shown};
      }
    }
    models.push({...model,checks,queries:jobs.length,reference:ref.length});
    console.log('verified fold',f,'pairs',model.n,'iterations',model.iterations,'seconds',Math.round((Date.now()-started)/1000));
    if(f===0)assert(Date.now()-started<180000);
  }
  return {models,...assess(rows)};
}
