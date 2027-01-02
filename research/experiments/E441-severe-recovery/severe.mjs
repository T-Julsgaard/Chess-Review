import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {each} from '../E371-comparable-loss/loss.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {band} from '../E377-broad-tails/metrics.mjs';
import {compare} from '../E381-peer-tails/effects.mjs';
import {align} from '../E439-peer-transition/transition.mjs';
import {kept} from '../E440-peer-widths/widths.mjs';

const eps=1e-12,bands=['below','lower','midLow','midHigh','upper','high'];
const sum=(a,f)=>a.reduce((s,v)=>s+f(v),0);
const points=v=>[engineExpectedPoints(v),expectedPoints(v,{slopePerPawn:.5})];
export function losses(pairs){
  let severe=false,lostMate=false;
  const contested=[],all=[];
  for(const rows of pairs){
    assert(rows.length===1||rows.length===2);
    const a=rows[0].score,b=rows.at(-1).score;
    if(a.mate>0&&!(b.mate>0))lostMate=true;
    const best=points(a),played=points(b);
    const d=best.map((v,k)=>Math.max(0,v-played[k]));
    if(d.some(v=>v>=.30-eps))severe=true;
    const loss=Math.min(...d);
    all.push(loss);
    if(best.every(v=>v>=.10-eps&&v<.95))contested.push(loss);
  }
  return {severe,lostMate,all,contested};
}

export function strengths({all,contested}){
  const sorted=a=>a.slice().sort((x,y)=>y-x);
  const any=sorted(all),both=sorted(contested);
  const early=both.length<10?null:sorted(contested.slice(0,10));
  return {first:early?.[0]??null,second:early?.[1]??null,third:early?.[2]??null,
    peak:any[0]??null,repeat:any[1]??null,contested:both[1]??null};
}

export function route(v){
  const x=strengths(v);
  return {fixed:false,primary:x.second!==null&&x.second>=.30-eps,
    severe:v.severe,mate:v.lostMate,repeat:x.repeat!==null&&x.repeat>=.30-eps,
    anyJoint:x.peak!==null&&x.peak>=.30-eps,global:true};
}

// Hindsight diagnostic. Count a tied block together, never break ties by outcome.
export function frontier(entries,key,need){
  const rows=entries.filter(r=>r.values[key]!==null&&r.values[key]>0).sort((a,b)=>b.values[key]-a.values[key]);
  let clean=0,other=0,safe=0,minHarm=null,bestNet=0;
  for(let i=0;i<rows.length;){
    const val=rows[i].values[key];
    do{
      if(rows[i].clean)clean++;else other++;
      i++;
    }while(i<rows.length&&rows[i].values[key]===val);
    if(!clean)safe=other;
    if(other>=need&&minHarm===null)minHarm=clean;
    bestNet=Math.max(bestNet,other-clean);
  }
  return {eligible:rows.length,safe,minHarm,bestNet};
}

function label(g,key){
  return g.withdrawn&&!g.route[key]?0:g.legacy.raw;
}
function part(rows,b){
  return rows.filter(r=>b==='under2000'?r.y<2000:band(r.y)===b);
}
function tally(rows,key,kind){
  const paired=rows.filter(p=>p.ids[kind]);
  const all=rows.flatMap(p=>p.games);
  const pairs=paired.length;
  const cases=each(['clean','other'],name=>{
    const j=Number(name==='other');
    const games=paired.map(p=>p.games[p.ids[kind][j]]);
    const n=sum(games,g=>Number(label(g,key)===-1));
    const raw=sum(games,g=>Number(g.legacy.raw===-1));
    const matched=sum(games,g=>g.matched);
    const withdrawn=games.filter(g=>g.withdrawn);
    const restored=sum(withdrawn,g=>Number(g.route[key]));
    assert.equal(n,raw-withdrawn.length+restored);
    return {n,raw,matched,withdrawn:withdrawn.length,restored,
      supported:sum(withdrawn,g=>Number(g.values.second!==null))};
  });
  const clean=cases.clean,other=cases.other;
  return {pairs,volume:sum(all,g=>Number(label(g,key)===-1)),
    restored:sum(all,g=>Number(g.withdrawn&&g.route[key])),...cases,
    regret:clean.restored+other.withdrawn-other.restored,
    vsFixed:other.restored-clean.restored,vsGlobal:(other.n-other.raw)-(clean.n-clean.raw),
    vsMatched:(other.n-other.matched)-(clean.n-clean.matched)};
}

export function recovery(players,details,profiles,control){
  assert.equal(players.length*3,details.length);assert.equal(profiles.length,details.length);
  const rows=players.map((p,i)=>{
    const games=p.games.map((g,j)=>{
      const extra=details[i*3+j],v=profiles[i*3+j];
      assert.equal(v.severe,g.legacy.severe);assert.equal(v.lostMate,g.legacy.lostMate);
      const withdrawn=g.legacy.raw===-1&&!kept(extra,extra.y,1000,1100);
      return {...g,extra,withdrawn,route:route(v),values:strengths(v)};
    });
    return {...p,games,ids:pairIndices(games.map(g=>g.legacy))};
  });
  const sets=[...bands,'under2000'];
  const policy=each(Object.keys(rows[0].games[0].route),key=>{
    for(const p of rows)for(const g of p.games)g.transition={raw:label(g,key)};
    for(const b of bands)align(part(rows,b).flatMap(p=>p.games));
    return each(sets,b=>{
      const a=part(rows,b);
      return each(['all','exceptional'],k=>tally(a,key,k));
    });
  });
  const changed=rows.map(p=>({...p,games:p.games.map(g=>{
    const raw=label(g,'primary');
    return {...g,peer:{raw,rounded:raw,vetoed:g.legacy.vetoed}};
  })}));
  const table=compare(changed,'june');
  const metrics=each(sets,b=>{
    const m=table[b].metrics,base=control.reference[b];
    assert.equal(base['peer.low'].n,policy.fixed[b].all.volume);
    assert.equal(2*base['vs.legacy.all.net'].n,policy.fixed[b].all.vsGlobal);
    assert.equal(m['peer.low'].n,policy.primary[b].all.volume);
    assert.equal(2*m['vs.legacy.all.net'].n,policy.primary[b].all.vsGlobal);
    assert.equal(m['vs.legacy.supported'].n,0);
    assert.equal(m['vs.legacy.all.netHigh'].n,0);
    return each(Object.keys(base),k=>m[k]);
  });
  const entries=[];
  for(const p of part(rows,'lower'))if(p.ids.all)for(const [j,i] of p.ids.all.entries()){
    const g=p.games[i];
    if(g.withdrawn)entries.push({clean:j===0,values:g.values});
  }
  const need=-policy.fixed.lower.all.vsGlobal;
  assert.equal(need,5);assert.equal(entries.length,57);
  const bounds=each(Object.keys(strengths(profiles[0])),k=>frontier(entries,k,need));
  const checks=each(bands.slice(0,4),b=>{
    const {all:a}=policy.primary[b];
    const c=policy.fixed[b].all;
    const m=metrics[b];
    return {net:a.vsGlobal>=0&&a.vsFixed>=0,repeat:m['vs.legacy.lowTwice'].rate<=eps,
      protection:a.clean.n<=c.clean.n,volume:a.clean.n<=a.clean.matched+eps&&a.other.n>=a.other.matched-eps};
  });
  const retention=metrics.under2000['kept.all.otherLow'].rate;
  const pass=retention>=.90-eps&&Object.values(checks).every(v=>Object.values(v).every(Boolean));
  return {policy,metrics,bounds,checks,retention,pass};
}
