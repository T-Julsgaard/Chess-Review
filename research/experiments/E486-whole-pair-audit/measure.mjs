import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {decode} from '../E282-rating-models/compact.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {modes} from './select.mjs';

const builds=['sf19','sf18'];
const points=entry=>{
  const {score}=decode(entry.packed);
  return [engineExpectedPoints(score),expectedPoints(score,{slopePerPawn:.5})];
};
const count=(a,f)=>a.filter(f).length;
const sum=(a,f)=>a.reduce((s,t)=>s+f(t),0);
const indices=[0,1,2,3],eps=1e-12;
export function grade(w,results){
  const losses=builds.flatMap(k=>{
    const row=results[w.q][k],a=points(row[0]),b=points(row.at(-1));
    return a.map((v,i)=>Math.max(0,v-b[i]));
  });
  const loss=Math.min(...losses);
  const a=Math.min(...losses.slice(0,2))>=.10-eps,b=Math.min(...losses.slice(2))>=.10-eps;
  return {...w,losses,loss,substantial:a&&b,severe:loss>=.30-eps,split:a!==b};
}

export function game(moves){
  const n=moves.length;
  assert(n>0);
  const other=moves.filter(x=>!x.adverse);
  return {n,substantial:count(moves,x=>x.substantial),severe:count(moves,x=>x.severe),
    split:count(moves,x=>x.split),adverse:count(moves,x=>x.adverse),
    material:count(moves,x=>x.adverse&&x.substantial),exposed:count(moves,x=>x.drop&&x.substantial),
    offer:count(moves,x=>x.offered&&x.substantial),miss:count(moves,x=>x.missed&&x.substantial),
    worst:Math.max(...moves.map(x=>x.loss)),
    average:indices.map(i=>sum(moves,x=>x.losses[i])/n),
    other:other.length?indices.map(i=>sum(other,x=>x.losses[i])/other.length):null};
}

export function direction(a,b){
  if(!a||!b)return 'missing';
  const d=a.map((v,i)=>b[i]-v);
  if(d.every(v=>v>eps))return 'cleaner';
  if(d.every(v=>v< -eps))return 'worse';
  if(d.every(v=>Math.abs(v)<=eps))return 'tie';
  return 'mixed';
}
export function duel([a,b]){
  const compare=(x,y)=>direction([x],[y]);
  const rate=compare(a.substantial/a.n,b.substantial/b.n);
  const worst=compare(a.worst,b.worst);
  const mean=direction(a.average,b.average),other=direction(a.other,b.other);
  return {rate,worst,mean,other,severe:compare(a.severe/a.n,b.severe/b.n),
    unanimous:mean===worst&&worst===rate?mean:'mixed'};
}
const keys=['n','substantial','severe','split','adverse','material','exposed','offer','miss'];
export function summarize(pool){
  const side=i=>({...each(keys,k=>sum(pool,v=>v.games[i][k])),
    withSevere:count(pool,v=>v.games[i].severe),withSubstantial:count(pool,v=>v.games[i].substantial)});
  const counts=key=>each(['cleaner','worse','tie','mixed','missing'],k=>count(pool,t=>t.duel[key]===k));
  return {n:pool.length,cleaner:side(0),worse:side(1),...each(['mean','other','rate','worst','severe','unanimous'],counts)};
}

export function report({cases,matches,queries},results,expected){
  const seen=new Set();
  const pairs=cases.map(c=>{
    const games=c.games.map((moves,j)=>{
      assert.equal(moves.length,c.lengths[j]);
      return game(moves.map(w=>{
        assert(!seen.has(w.q));seen.add(w.q);return grade(w,results);
      }));
    });
    return {...c,games,duel:duel(games)};
  });
  assert.equal(queries.length,results.length);
  assert.equal(seen.size,queries.length);
  const group=pool=>({all:summarize(pool),
    ...each(['below','lower','midLow','midHigh'],b=>summarize(pool.filter(t=>t.band===b))),
    ...each(['general','cal'],s=>summarize(pool.filter(t=>t.sample===s)))});
  const methods=each(modes,m=>{
    const get=f=>pairs.filter(t=>f(t.labels[m]));
    for(const c of Object.values(expected.cells).filter(t=>t.sample!=='supplement')){
      const n=f=>count(get(f),p=>p.sample===c.sample&&p.band===c.band);
      const ref=c.methods[m].both;
      assert.equal(n(t=>t.wrong),ref.added.exceptional.worse);
      assert.equal(n(t=>t.reverse),ref.reverse);
      assert.equal(n(t=>t.change>0),ref.change.improved);
      assert.equal(n(t=>t.change<0),ref.change.worsened);
    }
    assert.equal(get(t=>t.matched).length,matches[m].paired);
    return {...each(['wrong','reverse','tie','matched'],k=>group(get(t=>t[k]))),
      improved:group(get(t=>t.change>0)),worsened:group(get(t=>t.change<0))};
  });
  return {pairs:pairs.length,queries:queries.length,matches,methods,
    union:group(pairs.filter(t=>modes.some(m=>t.labels[m].wrong))),
    target:group(pairs.filter(t=>t.labels.peers.target))};
}
