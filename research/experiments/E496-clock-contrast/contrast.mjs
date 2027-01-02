import assert from 'node:assert/strict';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {groups,each,paired,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {band,metrics,sum,change} from '../E415-direction-costs/direction.mjs';
import {checks} from '../E418-switch-benefit/score.mjs';
import {history,nested} from '../E493-step-benefit/steps.mjs';
import {action,report as previous} from '../E494-step-reach/reach.mjs';

const count=(rows,f)=>sum(rows,r=>Number(f(r)));

export function contrast(row,other,deletions){
  const values=deletions.map(t=>t.pace.rank-t.plain.rank).sort((a,b)=>a-b);
  assert(values.length===4&&values.every(Number.isFinite));
  const shift=(values[1]+values[2])/2;
  const T=row.values.full,single=row.R-other.R;
  assert.equal(row.i,other.i);
  if(!row.clock){
    assert(values.every(x=>x===0));
    assert.equal(single,0);
    assert.equal(T,other.values.full);
  }
  const eligible=action({...row,T})===4;
  return {...row,T,eligible,shift,single,delta:change({B:row.R,y:row.y},T,true).gain};
}

export function assign(t,rule,grid){
  if(!t.eligible)return t.T;
  if(rule==='all')return t.R;
  if(rule==='bound')return change({B:t.R,y:t.y},t.T,grid).gain<0?t.R:t.T;
  assert(['single','shift'].includes(rule));
  return t.clock&&t[rule]>0?t.R:t.T;
}

export function match(rows){
  const pool=rows.filter(t=>t.eligible&&t.clock);
  const a=pool.filter(t=>t.shift>0),b=pool.filter(t=>t.shift<=0);
  const equal=(x,y)=>x.fold===y.fold&&['R','T','H'].every(k=>display(x[k])===display(y[k]));
  const edges=[];
  for(const x of a)for(const y of b){
    if(!equal(x,y))continue;
    const d=Math.abs(x.fraction-y.fraction),w=Math.abs(x.B-y.B);
    if(d<=.10+1e-12&&w<=100)edges.push({x,y,score:d/.10+w/100});
  }
  edges.sort((a,b)=>a.score-b.score||a.x.i-b.x.i||a.y.i-b.y.i);
  const used=new Set(),pairs=[];
  for(const {x,y} of edges){
    if(used.has(x.i)||used.has(y.i))continue;
    used.add(x.i);used.add(y.i);
    pairs.push([x,y]);
  }
  return pairs;
}

export function evaluate(pairs){
  const tied=count(pairs,([x,y])=>!x.delta||!y.delta);
  const items=pairs.filter(([x,y])=>x.delta*y.delta<0);
  const n=items.length,wins=count(items,([x])=>x.delta<0);
  const info={pairs:pairs.length,tied,same:pairs.length-n-tied,n,wins};
  if(!n)return {...info,signal:false};
  const draws=[];
  let state=496;
  for(let j=0;j<5000;j++){
    let correct=0;
    for(let i=0;i<n;i++){
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      correct+=Number(items[Math.floor(state*n/4294967296)][0].delta<0);
    }
    draws.push(correct/n);
  }
  draws.sort((a,b)=>a-b);
  return {...info,rate:wins/n,lower:draws[124],upper:draws[4874],signal:n>=100&&draws[124]>.5};
}

function scale(rows,rule,prior,grid,ref){
  const values=rows.map(t=>({...t,value:assign(t,rule,grid)}));
  const table=each(Object.keys(groups),g=>{
    const set=values.filter(t=>groups[g].includes(band(t.y)));
    const {n,required}=prior.groups[g];
    assert.equal(n,set.length);
    const fromB=metrics(set,'value','full',grid);
    const fromR=metrics(set.map(t=>({...t,B:t.R})),'value','full',grid);
    const fromT=metrics(set.map(t=>({...t,B:t.T})),'value','full',grid);
    const {added,inherited}=history(set,grid);
    assert.equal(added+inherited,fromB.further);
    const eligible=count(set,t=>t.eligible),withClock=count(set,t=>t.eligible&&t.clock);
    const restored=count(set,t=>t.value!==t.T);
    assert.equal(restored,fromT.changed);
    if(ref.actions[g])assert.equal(eligible,ref.actions[g][4].n);
    if(rule==='all')assert.equal(restored,eligible);
    if(rule==='bound')assert.equal(fromT.worse,0);
    return {n,required,eligible,withClock,restored,added,inherited,fromB,fromR,fromT};
  });
  return {table,checks:checks(table)};
}

export function report(archive,prior,base,original,reach){
  const ref=previous(archive,prior,base,original);
  assert.equal(hash(json(ref)),reach);
  const {out}=nested(archive);
  assert.equal(digest(out),ref.forecasts);
  const rows=out.pace.map((t,i)=>contrast(t,out.plain[i],archive.deletions[i]));
  const matched=evaluate(match(rows));
  const analyses=each(['shift','single','all','bound'],rule=>each(['grid','raw'],s=>
    scale(rows,rule,prior[s],s==='grid',ref.analysis.pace.scales[s])));
  const C=rows.map(t=>display(t.T)),R=rows.map(t=>display(assign(t,'shift',true)));
  const limits=paired({C,R,O:R,S:C},rows.map(t=>t.y));
  const intervals=each(Object.keys(groups),g=>{
    near(limits[g].total.mean,analyses.shift.grid.table[g].fromT.gain);
    return limits[g].total;
  });
  const pass=matched.signal&&!ref.sparse.length&&Object.values(analyses.shift).every(({checks:c})=>
    c.averages&&!c.worseThanRank.length&&!c.unsafe.length);
  return {analyses,matched,intervals,pass,sparse:ref.sparse};
}
