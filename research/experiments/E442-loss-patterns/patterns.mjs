import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {band} from '../E377-broad-tails/metrics.mjs';
import {kept} from '../E440-peer-widths/widths.mjs';

const sum=(a,f)=>a.reduce((s,v)=>s+f(v),0);
const names=['below','lower','midLow','midHigh','upper','high'];
const count=(a,f)=>sum(a,r=>Number(f(r)));
const features={peak:['peak'],rate:['rate'],product:['product'],peakRate:['peak','rate'],
  peakSpread:['peak','spread'],peakConcentration:['peak','concentration'],
  repeated:['peak','rate','spread'],isolated:['peak','rate','concentration']};
export function pattern(a){
  assert(a.length>=2&&a.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  const n=a.length,total=sum(a,v=>v),square=sum(a,v=>v*v);
  if(square===0)return null;
  const spread=Math.max(0,Math.min(1,(total**2/square-1)/(n-1)));
  const peak=Math.max(...a),rate=count(a,v=>v>=.3-1e-12)/n;
  return {n,peak,rate,product:peak*rate,spread,concentration:1-spread};
}
export function observations(players,details,profiles){
  const rows=[];
  for(const [id,p] of players.entries()){
    const pair=pairIndices(p.games.map(g=>g.legacy)).all;
    if(!pair)continue;
    for(const [side,j] of pair.entries()){
      const extra=details[3*id+j];
      if(p.games[j].legacy.raw!==-1||kept(extra,extra.y,1000,1100))continue;
      const profile=pattern(profiles[3*id+j].all);
      rows.push({id,band:band(p.y),clean:!side,x:profile,base:extra.base});
    }
  }
  return rows;
}

// Any coordinatewise increasing selection that includes a row also
// includes every cleaner row that weakly dominates it.
export function ceiling(rows,keys){
  const valid=rows.filter(r=>r.x!==null);
  const c=valid.filter(r=>r.clean),o=valid.filter(r=>!r.clean);
  const dominates=(a,b)=>keys.every(k=>a.x[k]>=b.x[k]);
  const blocks=o.map(r=>c.filter(v=>dominates(v,r)));
  const free=o.filter((_,i)=>!blocks[i].length);
  assert(!c.some(r=>free.some(v=>dominates(r,v))));
  const remaining=[...new Set(valid.map(r=>r.id))].map(id=>
    o.filter((r,i)=>r.id!==id&&blocks[i].every(v=>v.id===id)).length);
  const maxRise=Math.max(free.length,...remaining)-free.length;
  const maxFall=free.length-Math.min(free.length,...remaining);
  const leave=r=>!c.some(v=>v.id!==r.id&&dominates(v,r));
  const omitted=count(free,r=>!o.some(q=>q.id!==r.id&&free.includes(q)&&dominates(r,q)));
  return {safe:free.length,eligible:o.length,oneBlock:count(blocks,v=>v.length===1),maxRise,maxFall,
    supportedByOther:free.length-omitted,heldClean:count(c,leave),heldUseful:count(o,leave)};
}

export function compatible(a,b){
  return Math.max(a.x.n,b.x.n)<=1.5*Math.min(a.x.n,b.x.n)&&
    a.base.every((v,i)=>Math.abs(v-b.base[i])<=.03+1e-12);
}

// Use both observations of one player together or neither. Match
// remaining single-observation players by maximum cardinality.
export function match(rows){
  const byId=new Map(),fixed=[],clean=[],other=[];
  for(const r of rows){
    if(!byId.has(r.id))byId.set(r.id,[]);
    byId.get(r.id).push(r);
  }
  for(const list of byId.values()){
    const c=list.find(r=>r.clean),o=list.find(r=>!r.clean);
    assert(list.length===Number(!!c)+Number(!!o));
    if(c&&o){
      if(c.x&&o.x&&compatible(c,o))fixed.push([c,o]);
    }else if(c?.x)clean.push(c);
    else if(o?.x)other.push(o);
  }
  const pairs=new Map();
  function augment(c,seen){
    for(const o of other){
      if(seen.has(o)||!compatible(c,o))continue;
      seen.add(o);
      if(!pairs.has(o)||augment(pairs.get(o),seen)){
        pairs.set(o,c);return true;
      }
    }
    return false;
  }
  for(const c of clean)augment(c,new Set());
  const all=fixed.concat([...pairs].map(([o,c])=>[c,o]));
  assert.equal(new Set(all.flat().map(r=>r.id)).size,fixed.length+2*pairs.size);
  assert(all.every(([c,o])=>c.clean&&!o.clean&&compatible(c,o)));
  return all;
}

function paired(rows){
  const pairs=match(rows);
  const outcomes=each(['peak','rate','spread','concentration','peakRate'],key=>{
    const f=r=>key==='peakRate'?r.x.peak*r.x.rate:r.x[key];
    const win=count(pairs,([c,o])=>f(o)>f(c)),loss=count(pairs,([c,o])=>f(o)<f(c));
    return {win,loss,tie:pairs.length-win-loss};
  });
  return {n:pairs.length,same:count(pairs,([c,o])=>c.id===o.id),outcomes};
}

export function diagnose(players,details,profiles,prior){
  const data=observations(players,details,profiles);
  const groups=each(names,b=>{
    const rows=data.filter(r=>r.band===b);
    const fixed=prior.policy.fixed[b].all;
    const c=count(rows,r=>r.clean);
    assert.equal(c,fixed.clean.withdrawn);
    assert.equal(rows.length-c,fixed.other.withdrawn);
    const need=Math.max(0,-fixed.vsGlobal);
    const capacities=each(Object.keys(features),k=>ceiling(rows,features[k]));
    return {n:rows.length,players:new Set(rows.map(r=>r.id)).size,clean:c,useful:rows.length-c,
      missing:count(rows,r=>!r.x),need,capacities,matched:paired(rows)};
  });
  const a=groups.lower,c=a.capacities.peakRate;
  assert.equal(a.need,5);assert.equal(a.useful,31);assert.equal(a.clean,26);
  assert.equal(a.capacities.peak.safe,prior.bounds.peak.safe);
  const checks={room:c.safe>=a.need,held:c.heldClean===0&&c.heldUseful>=a.need,
    support:a.matched.n>=20,ordering:a.matched.outcomes.peakRate.win>a.matched.outcomes.peakRate.loss};
  return {groups,checks,advance:Object.values(checks).every(Boolean)};
}
