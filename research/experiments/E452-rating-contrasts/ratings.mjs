import assert from 'node:assert/strict';
import {contextPeers,contextualRating} from '../../../lib/public-scoring.js';
import {soften} from '../E313-narrow-peers/model.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';

const names=['peers','rms','moves','direct'];
const count=(rows,f)=>rows.reduce((s,v)=>s+Number(f(v)),0);
export const score=raw=>Number.isFinite(raw)?{raw,shown:display(raw)}:null;

// Batch at identical anchors, keeping one vector of weights live per pool.
export function apply(rows,model,key){
  const groups=new Map();
  for(const g of rows){
    for(const anchor of new Set([g.y,g.start])){
      if(!groups.has(anchor))groups.set(anchor,[]);
      groups.get(anchor).push(g);
    }
  }
  let checks=0;
  for(const [anchor,games] of groups){
    const {normalized,effectiveSides:n,supported}=contextPeers(anchor,model);
    for(const [i,g] of games.entries()){
      const q=key==='rms'?g.squares:g.wdl;
      assert(g.n>=10&&Number.isFinite(q)&&q>=0&&q<=100);
      let value=null;
      if(supported){
        let t=0;
        for(let j=0;j<normalized.length;j++){
          const v=model.peers[j].quality;
          if(v<=q)t+=normalized[j]*(v===q?.5:1);
        }
        const percentile=(t*n+.5)/(n+1);
        const raw=anchor+400/Math.log(10)*(Math.log(percentile)-Math.log1p(-percentile));
        value=score(key==='rms'?soften(anchor,raw):raw);
        assert(value);value.percentile=percentile;
      }
      if(i===0){
        const ref=contextualRating(anchor,q,g.n,model);
        assert.equal(ref.adjusted,!!value);
        if(value){
          assert.equal(ref.percentile,value.percentile);
          assert.equal(key==='rms'?soften(anchor,ref.rating):ref.rating,value.raw);
        }
        checks++;
      }
      if(!value&&key==='peers')value={...g.moves,fallback:true};
      if(anchor===g.y)g[key]=value;
      if(anchor===g.start)g[key+'Fixed']=value;
    }
  }
  return checks;
}

export function displays(games){
  return each(names,k=>{
    const a=games.filter(g=>g[k]);
    const d=g=>g[k].shown-display(g.y);
    return {n:a.length,missing:games.length-a.length,fallback:count(a,g=>!!g[k].fallback),
      same:count(a,g=>d(g)===0),high:count(a,g=>d(g)>=300),low:count(a,g=>d(g)<=-300),
      mae:a.length?a.reduce((s,g)=>s+Math.abs(g[k].shown-g.y),0)/a.length:null};
  });
}
function direction([a,b],k,field='shown'){
  if(!a[k]||!b[k])return null;
  return Math.sign(a[k][field]-b[k][field]);
}
function tally(rows){
  return {win:count(rows,x=>x===1),tie:count(rows,x=>x===0),
    loss:count(rows,x=>x===-1),missing:count(rows,x=>x===null)};
}
export function trace(pairs,k){
  const shown=pairs.map(p=>direction(p,k)),raw=pairs.map(p=>direction(p,k,'raw'));
  const lost=raw.filter((v,i)=>v===1&&shown[i]===0).length;
  const hidden=raw.filter((v,i)=>v===-1&&shown[i]===0).length;
  const a={shown:tally(shown),raw:tally(raw),lost,hidden};
  assert.equal(a.shown.tie,a.raw.tie+lost+hidden);
  if(k==='peers'||k==='rms'){
    const q=k==='peers'?'wdl':'squares';
    const quality=pairs.map(([a,b])=>Math.sign(a[q]-b[q]));
    const fixed=pairs.map(p=>direction(p,k+'Fixed'));
    const rank=pairs.map(([a,b])=>[a,b].every(g=>Number.isFinite(g[k]?.percentile))
      ?Math.sign(a[k].percentile-b[k].percentile):null);
    Object.assign(a,{quality:tally(quality),rank:tally(rank),fixed:tally(fixed),
      fixedWinsLost:count(fixed,(v)=>v===1)-fixed.filter((v,i)=>v===1&&shown[i]===1).length,
      actualWinsLost:shown.filter((v,i)=>v===1&&fixed[i]!==1).length});
  }
  return a;
}
export function compare(pairs,k,l,seed){
  const changes=[],r={gain:0,loss:0,toTie:0,toLoss:0,missing:0,newMissing:0};
  for(const p of pairs){
    const x=direction(p,k),y=direction(p,l);
    if(x===null||y===null){
      r.missing++;if(x!==null)r.newMissing++;
      continue;
    }
    if(x!==1&&y===1)r.gain++;
    if(x===1&&y!==1){r.loss++;if(y===0)r.toTie++;else r.toLoss++;}
    changes.push((y-x)/2);
  }
  const n=changes.length,delta=n?changes.reduce((s,x)=>s+x,0)/n:null;
  let ci=null;
  if(n>=40){
    const draws=new Float64Array(5000);
    for(let i=0;i<draws.length;i++){
      let total=0;
      for(let j=0;j<n;j++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        total+=changes[Math.floor(seed/2**32*n)];
      }
      draws[i]=total/n;
    }
    draws.sort();
    if(draws[124]<draws[4874])ci=[draws[124],draws[4874]];
  }
  return {n,delta,ci,...r};
}
const hints=([a,b])=>a.note?b.note?'both':'clean':b.note?'worse':'neither';
const incomplete=p=>p.some(g=>g.unsupported);
export function report(rows){
  let seed=452;
  function summary(pairs){
    return {n:pairs.length,...each(names,k=>trace(pairs,k)),
      peersChange:compare(pairs,'peers','rms',seed++),
      movesChange:compare(pairs,'moves','direct',seed++)};
  }
  function group(players){
    const games=players.flatMap(p=>p.games);
    const pairs=players.filter(p=>p.pair).map(p=>p.pair);
    const partial=pairs.filter(incomplete);
    return {players:players.length,flat:each(names,k=>count(players,p=>p.games.every(g=>g[k]&&g[k].shown===p.games[0][k].shown))),
      games:displays(games),unsupported:displays(games.filter(g=>g.unsupported)),
      warnings:displays(games.filter(g=>g.note)),confirmed:displays(games.filter(g=>g.note?.confirmed)),
      all:summary(pairs),exceptional:summary(players.filter(p=>p.exceptional).map(p=>p.pair)),
      supported:summary(pairs.filter(p=>!incomplete(p))),incomplete:summary(partial),
      ...each(['neither','clean','worse','both'],k=>summary(partial.filter(p=>hints(p)===k))),
      worseConfirmed:summary(partial.filter(p=>p[1].note?.confirmed))};
  }
  const samples=each(['cal','general','supplement'],k=>each(
    k==='supplement'?['below','lower']:['below','lower','midLow','midHigh'],
    b=>group(rows.filter(r=>r.sample===k&&r.band===b))));
  const screen=each(['peersChange','movesChange'],k=>each(['cal','general'],s=>{
    const r=samples[s],lower=r.lower.incomplete[k];
    const protectedBands=['midLow','midHigh'].every(b=>['all','incomplete'].every(z=>{
      const v=r[b][z][k];
      return v.n>0&&v.delta>=0&&!v.newMissing;
    }));
    return {supported:lower.n>=40,positive:!!lower.ci&&lower.ci[0]>0,protectedBands};
  }));
  return {samples,screen};
}
