import assert from 'node:assert/strict';
import {exceptional} from '../E314-fresh-800/metrics.mjs';
import {first} from '../E315-moves-recognition/metrics.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {compare} from '../E452-rating-contrasts/ratings.mjs';

const eps=1e-12;
const eligible=gap=>gap>=.05-eps;
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const count=(rows,f)=>rows.filter(f).length;
const sides=['rms','candidate','peerHalf','peerCombined','before','after','rankHalf','rankCombined','peers','moves','direct'];
const variants={half:['rms','peerHalf'],pooled:['rms','peerCombined'],
  rankHalf:['before','rankHalf'],rankPooled:['before','rankCombined'],
  vsCurrent:['peers','rms'],strength:['moves','direct']};

export function sensitivity(games){
  const original=pairIndices(games);
  const ids=original.all,pair=ids?.map(i=>games[i])??null;
  const r={created:false,removed:false,fragile:false,tied:false,reversed:false,
    lostExceptional:false,switched:false,third:false,realized:false};
  if(pair){
    const [a,b]=pair.map(g=>g.tactics);
    r.realized=eligible(b.realized/b.n-a.rate);
  }
  for(const [i,{tactics:t}] of games.entries()){
    assert(Number.isInteger(t.n)&&t.n>0&&Number.isInteger(t.adverse));
    assert(t.realized>=0&&t.realized<=t.adverse&&t.adverse<=t.n);
    assert.equal(t.rate,t.adverse/t.n);
    for(const delta of [-1,1]){
      const adverse=t.adverse+delta;
      if(adverse<0||adverse>t.n)continue;
      // Only the rate, n and adverse count enter E293 and E314.
      const copy=games.slice();
      copy[i]={tactics:{...t,adverse,rate:adverse/t.n}};
      const next=pairIndices(copy).all;
      if(!ids){if(next)r.created=true;continue;}
      const [a,b]=ids.map(j=>copy[j]);
      const gap=b.tactics.rate-a.tactics.rate;
      if(!eligible(gap))r.fragile=true;
      if(Math.abs(gap)<=eps)r.tied=true;
      if(gap< -eps)r.reversed=true;
      if(original.exceptional&&!exceptional([a,b]))r.lostExceptional=true;
      if(!next)r.removed=true;
      else if(!same(ids,next)){
        r.switched=true;
        if(!ids.includes(i))r.third=true;
      }
    }
  }
  if(r.removed||r.tied||r.reversed)assert(r.fragile);
  return {...r,stable:!!pair&&!r.switched&&!r.removed,ids,pair};
}
export function other(games){
  const negative=r=>r.tactics.missed||r.tactics.offered;
  return {mate:first(games,r=>r.tactics.mate&&!negative(r),negative),
    material:first(games,r=>!r.tactics.adverse,r=>r.tactics.realized)};
}
export function overlap(rows,key){
  const entries=rows.filter(t=>t[key]);
  const noOriginal=count(entries,t=>!t.pair);
  const aligned=count(entries,t=>t.pair&&same(t.pair,t[key]));
  const opposite=count(entries,t=>t.pair&&same(t.pair,[t[key][1],t[key][0]]));
  return {n:entries.length,noOriginal,aligned,opposite,different:entries.length-noOriginal-aligned-opposite};
}
export function directionFlag(a,b){
  if([...a,...b].some(r=>r.n<40))return null;
  return a.every(v=>v.delta>0)&&b.every(v=>v.delta<0)||
    a.every(v=>v.delta<0)&&b.every(v=>v.delta>0);
}
function tally(pairs,k){
  const d=([a,b])=>{
    assert(Number.isFinite(a[k].shown)&&Number.isFinite(b[k].shown));
    return Math.sign(a[k].shown-b[k].shown);
  };
  const n=pairs.length,win=count(pairs,p=>d(p)>0),tie=count(pairs,p=>!d(p));
  return {win,tie,losses:n-win-tie,agreement:n?(win+tie*.5)/n:null};
}

export function diagnose(rows,profiles,pooled){
  let seed=466;
  const summarize=pairs=>{
    const scores=each(sides,k=>tally(pairs,k));
    const differences=each(Object.keys(variants),m=>{
      const [a,b]=variants[m],v=compare(pairs,a,b,seed++);
      assert.equal(v.missing,0);
      if(v.n)assert(Math.abs(v.delta-scores[b].agreement+scores[a].agreement)<1e-10);
      return v;
    });
    return {n:pairs.length,scores,differences};
  };
  const measure=selected=>{
    const report=t=>summarize(t.map(g=>g.pair));
    const counts=each(['removed','fragile','tied','reversed','lostExceptional','switched','third','realized','stable'],
      k=>count(selected,t=>t[k]));
    return {counts,original:report(selected),robust:report(selected.filter(t=>!t.fragile)),
      fragile:report(selected.filter(t=>t.fragile)),stable:report(selected.filter(t=>t.stable)),
      realized:report(selected.filter(t=>t.realized))};
  };
  const group=players=>{
    const chosen=players.filter(p=>p.pair);
    const events=each(['mate','material'],k=>({overlap:overlap(players,k),
      ...summarize(players.map(t=>t[k]).filter(Boolean))}));
    return {players:players.length,created:count(players,t=>t.created),
      all:measure(chosen),incomplete:measure(chosen.filter(p=>p.pair.some(g=>g.unsupported))),
      exceptional:measure(chosen.filter(p=>exceptional(p.pair))),...events};
  };
  const players=rows.map(p=>{
    const changes=sensitivity(p.games);
    assert.deepEqual(changes.ids,p.ids);assert.equal(!!changes.pair&&exceptional(changes.pair),p.exceptional);
    return {sample:p.sample,band:p.band,...changes,...other(p.games)};
  });
  const bands=['below','lower','midLow','midHigh'],main=['cal','general'];
  const samples=each([...main,'supplement'],s=>each(s==='supplement'?bands.slice(0,2):bands,b=>{
    const v=group(players.filter(p=>p.sample===s&&p.band===b));
    for(const z of ['all','incomplete','exceptional']){
      const r=v[z].original;
      for(const k of ['peers','percentile']){
        const half=k==='peers'?'half':'rankHalf',pool=k==='peers'?'pooled':'rankPooled';
        const checks=[[profiles[k].arms.half.result[s][b][z],half],[pooled[k].samples[s][b][z],pool]];
        for(const [old,key] of checks){
          assert.equal(old.n,r.n);assert.equal(old.delta,r.differences[key].delta);
          const observed=r.scores[variants[key][1]];
          for(const j of ['win','tie','losses'])assert.equal(observed[j],old[j]);
        }
      }
    }
    return v;
  }));
  const flags=each(['half','pooled','rankHalf','rankPooled'],key=>each(bands,b=>
    each(['mate','material'],e=>directionFlag(
      main.map(s=>samples[s][b].all.original.differences[key]),
      main.map(s=>samples[s][b][e].differences[key])))));
  return {samples,combined:group(players.filter(p=>main.includes(p.sample))),flags};
}
