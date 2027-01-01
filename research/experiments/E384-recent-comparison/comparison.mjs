import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {label,balanced} from '../E355-peer-transfer/contrasts.mjs';

export const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
export const signs=['fewer','more'];
export const scales=['wdl','curve'];
const eps=1e-12;
const count=(rows,fn)=>rows.filter(fn).length;
const calc=[engineExpectedPoints,s=>expectedPoints(s,{slopePerPawn:.5})];

export function chronology(triple) {
  assert.equal(triple.length,3);
  assert.equal(new Set(triple.map(g=>g.id)).size,3);
  const a=triple[0],opponents=new Set();
  for(const [i,g] of triple.entries()){
    assert.equal(g.focal,a.focal);
    assert.equal(g.timeControl,a.timeControl);
    assert(g.focal&&g.timeControl);
    assert(g.players.length===2&&g.players.some(p=>p.id===g.focal));
    opponents.add(g.players.find(p=>p.id!==g.focal).id);
    assert.equal(g.sourceMonth,'2026-07');
    assert.match(g.date,/^2026\.07\.(0[1-9]|[12][0-9]|3[01])$/);
    assert.equal(g.at.slice(0,10),g.date);
    assert.match(g.at,/^2026\.07\.\d\d ([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/);
    if(i)assert(g.at>triple[i-1].at);
  }
  assert.equal(opponents.size,3);
}
export function game(roots,pairs){
  assert.equal(roots.length,pairs.length);
  const summary=label(pairs);
  const masks=roots.map(({ply,legal},j)=>{
    assert(Number.isInteger(legal)&&legal>=2);
    assert(Number.isInteger(ply)&&ply>=0&&(!j||ply>roots[j-1].ply));
    const a=pairs[j][0].score,b=pairs[j].at(-1).score;
    const mask=calc.map(fn=>{
      const best=fn(a);
      return best<.1-eps?0:best-fn(b)>=.1-eps?2:1;
    });
    return {ply,wdl:mask[0],curve:mask[1]};
  });
  for(const k of scales) {
    assert.equal(summary[k].opportunities,count(masks,m=>m[k]));
    assert.equal(summary[k].incidents,count(masks,m=>m[k]===2));
  }
  return {...summary,masks};
}
export function verdict(gaps) {
  if(gaps.some(g=>g>eps)&&gaps.some(g=>g< -eps))return 'mixed';
  if(gaps.some(g=>Math.abs(g)<=eps))return 'tie';
  if(gaps.some(g=>Math.abs(g)<.05-eps))return 'weak';
  return gaps[0]>0?'fewer':'more';
}
export function judge(games,target=2,others=[0,1,2].filter(i=>i!==target),change=null) {
  assert.equal(games.length,3);
  const a=games[target];
  if(scales.some(k=>[target,...others].some(i=>games[i][k].opportunities<10)))return 'thin';
  if(scales.some(k=>others.some(i=>!balanced(a,games[i],k))))return 'imbalance';
  const gaps=[];
  for(const k of scales) {
    const rate=i=>{
      const v=games[i][k];
      return (v.incidents-Number(change?.index===i&&change.mask[k]===2))/v.opportunities;
    };
    for(const i of others)gaps.push(rate(i)-rate(target));
  }
  return verdict(gaps);
}

// No tactical evidence, result or account is accepted to choose a direction.
export function compare(games) {
  const rotations=games.map((_,i)=>judge(games,i)),current=rotations[2];
  const one=[judge(games,2,[0]),judge(games,2,[1])];
  const pivotal=[],incidents=[],dual=[];
  for(const [index,g] of games.entries())for(const mask of g.masks){
    if(mask.wdl!==2&&mask.curve!==2)continue;
    const ply=3*mask.ply+index;
    incidents.push(ply);
    if(mask.wdl===2&&mask.curve===2)dual.push(ply);
    if(signs.includes(current)&&judge(games,2,[0,1],{index,mask})!==current)pivotal.push(ply);
  }
  return {current,rotations,one,incidents,dual,pivotal};
}

export function link(games,reviews,risks,results) {
  const a=games.nodes19;
  assert.equal(risks.length,3);assert.equal(results.length,3);
  const adverse=new Set();
  for(const [i,g] of a.entries()){
    assert.equal(g.n,risks[i].length);
    if(games.nodes18)assert.deepEqual(g.masks.map(r=>r.ply),games.nodes18[i].masks.map(r=>r.ply));
    for(const [j,m] of g.masks.entries())if(risks[i][j])adverse.add(3*m.ply+i);
  }
  const rates=risks.map(v=>v.filter(Boolean).length/v.length);
  return {reviews,legal:verdict([rates[0]-rates[2],rates[1]-rates[2]]),adverse:[...adverse],
    short:a.some(g=>g.n<15),same:new Set(results).size===1};
}
