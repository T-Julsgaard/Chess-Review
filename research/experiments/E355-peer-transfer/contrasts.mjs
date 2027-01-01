import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';

const eps=1e-12;
const curve=score=>expectedPoints(score,{slopePerPawn:.5});
const init=()=>({opportunities:0,incidents:0,severe:0,rate:null});

export function label(pairs) {
  assert(pairs.length>=10);
  const out={n:pairs.length,wdl:init(),curve:init()};
  for(const rows of pairs) {
    assert(rows.length===1||rows.length===2);
    for(const [name,fn] of [['wdl',engineExpectedPoints],['curve',curve]]) {
      const best=fn(rows[0].score),played=fn(rows.at(-1).score);
      if(best<.1-eps) continue;
      const x=out[name];
      x.opportunities++;
      if(best-played>=.1-eps) x.incidents++;
      if(best-played>=.3-eps) x.severe++;
    }
  }
  for(const v of [out.wdl,out.curve]) {
    if(v.opportunities) v.rate=v.incidents/v.opportunities;
  }
  return out;
}

export function balanced(a,b,key) {
  const x=a[key].opportunities,y=b[key].opportunities;
  const close=(u,v)=>Math.max(u,v)<=1.5*Math.min(u,v);
  return close(a.n,b.n)&&close(x,y)&&Math.abs(x/a.n-y/b.n)<=.15+eps;
}

// Only the SF18 incidents enter the maximization. Results and legal labels
// define subsets of a selected pair and never break ties or replace a game.
function pick(games,key,match) {
  let gap=-1,pair=null;
  for(const [i,j] of [[0,1],[0,2],[1,2]]) {
    const a=games[i],b=games[j];
    if(Math.min(a[key].opportunities,b[key].opportunities)<10) continue;
    if(match&&!balanced(a,b,key)) continue;
    const d=b[key].rate-a[key].rate;
    if(Math.abs(d)<.05-eps||Math.abs(d)<=gap+eps) continue;
    gap=Math.abs(d);
    pair=d>0?[i,j]:[j,i];
  }
  return pair;
}

export function select(games) {
  assert.equal(games.length,3);
  for(const g of games) {
    assert(g.n===g.tactics.n&&g.n>=10&&[0,.5,1].includes(g.result));
    for(const x of [g.wdl,g.curve]) {
      assert([x.opportunities,x.incidents,x.severe].every(Number.isInteger));
      assert(g.n>=x.opportunities&&x.opportunities>=x.incidents&&x.incidents>=x.severe&&x.severe>=0);
      assert.equal(x.rate,x.opportunities?x.incidents/x.opportunities:null);
    }
  }
  const main=pick(games,'wdl',true);
  const out={main,unbalanced:pick(games,'wdl',false),curve:pick(games,'curve',true),
    legal:pairIndices(games).all,same:null,quiet:null,severe:null,tail:null,
    agrees:null,opposes:null,unclear:null};
  if(main) {
    const [a,b]=main.map(i=>games[i]);
    if(a.result===b.result) out.same=main;
    if(!a.wdl.severe&&!b.wdl.severe) out.quiet=main;
    if(b.wdl.severe) out.severe=main;
    if(a.wdl.opportunities>=20&&!a.wdl.incidents&&b.wdl.incidents>=2&&
      b.wdl.rate-a.wdl.rate>=.1-eps) out.tail=main;
    const gap=b.tactics.rate-a.tactics.rate;
    out[gap>=.05-eps?'agrees':gap<=-.05+eps?'opposes':'unclear']=main;
  }
  return out;
}
