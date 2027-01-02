import assert from 'node:assert/strict';
import {contextPeers} from '../../../lib/public-scoring.js';
import {display} from '../E285-engine-performance/performance.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {compare} from '../E452-rating-contrasts/ratings.mjs';
import {quality} from '../E454-paired-loss/fit.mjs';
import {percentile} from '../E454-paired-loss/compare.mjs';
import {estimate,geometry,local,reference as prepare} from './centering.mjs';

const headers=[400,600,800,900,1000,1200,1500,1800,1950,2200,2500,3021,3022,3200,4000];
const methods=['rms','candidate'];
const count=(a,f)=>a.filter(f).length;
const avg=(a,f)=>a.length?a.reduce((s,g)=>s+f(g),0)/a.length:null;
export function deciles(ranks){
  assert(ranks.length&&ranks.every(x=>x>=0&&x<=1));
  const points=Array.from({length:9},(_,i)=>(i+1)/10);
  return avg(points,p=>Math.abs(count(ranks,x=>x<=p)/ranks.length-p));
}
function summary(games,k){
  const next=k+'Local';
  function calibration(key){
    const ranks=games.map(g=>g[key].percentile);
    const mean=avg(ranks,v=>v);
    return {mean,bias:Math.abs(mean-.5),error:deciles(ranks),
      same:count(games,g=>g[key].shown===display(g.y))};
  }
  const changes=games.map(g=>g[next].shown-g[k].shown);
  return {base:calibration(k),adjusted:calibration(next),up:count(changes,x=>x>0),
    down:count(changes,x=>x<0),largeUp:count(changes,x=>x>=300),largeDown:count(changes,x=>x<=-300),
    mean:avg(changes,x=>x)};
}
export function collect(rows){
  let seed=459;
  const group=players=>{
    const games=players.flatMap(p=>p.games);
    const pairs=players.map(p=>p.pair).filter(Boolean);
    const sets={all:pairs,incomplete:pairs.filter(p=>p.some(g=>g.unsupported)),
      exceptional:players.filter(p=>p.exceptional).map(p=>p.pair)};
    const kept=games.filter(g=>!g.info.reason);
    return {n:games.length,kept:kept.length,coverage:kept.length/games.length,
      reasons:each(['outside','sparse','distant'],k=>count(games,g=>g.info.reason===k)),
      originalDrift:avg(games,g=>g.info.original.drift),
      originalWeight:avg(games,g=>g.info.original.weight),
      adjustedDrift:avg(games,g=>(g.info.reason?g.info.original:g.info.centered).drift),
      adjustedWeight:avg(kept,g=>g.info.centered.weight),
      ...each(methods,k=>({...summary(games,k),
        ...each(Object.keys(sets),s=>compare(sets[s],k,k+'Local',seed++))}))};
  };
  const samples=each(['cal','general','supplement'],k=>each(
    k==='supplement'?['below','lower']:['below','lower','midLow','midHigh'],
    b=>group(rows.filter(r=>r.sample===k&&r.band===b))));
  const screen=each(methods,k=>each(['cal','general'],s=>{
    const g=samples[s];
    return {beginners:['below','lower'].every(b=>g[b][k].adjusted.bias<g[b][k].base.bias),
      middle:['midLow','midHigh'].every(b=>g[b][k].adjusted.error<=g[b][k].base.error),
      ordering:Object.values(g).every(r=>['all','incomplete','exceptional'].every(z=>{
        const v=r[k][z];return v.n>0&&!v.missing&&v.delta>=0;
      })),coverage:Object.values(g).every(r=>r.coverage>=.95)};
  }));
  return {samples,screen};
}
export function audit(rows,reference,folds,models,current){
  const diagnostics=each(headers,y=>({current:geometry(current.peers,y,contextPeers(y,current),false)}));
  for(const [f,{b}] of models.entries()){
    const start=Date.now();
    const peers=reference.filter((_,i)=>folds[i]!==f).map(v=>({rating:v.rating,weight:1,
      rms:v.rms,candidate:quality(v.segments,b)}));
    const pool=rows.filter(p=>p.pool===f).flatMap(p=>p.games);
    const model={peers,bandwidth:200},solve=prepare(peers);
    const sorted=each(methods,k=>peers.map(p=>p[k]).sort((a,b)=>a-b));
    if(f===5)for(const y of headers)diagnostics[y].june=local(y,model,solve).summary;
    const groups=new Map();
    for(const g of pool){
      if(!groups.has(g.y))groups.set(g.y,[]);
      groups.get(g.y).push(g);
    }
    for(const [y,games] of groups){
      const {dist,adjusted,summary}=local(y,model,solve);
      for(const g of games){
        g.info=summary;
        for(const k of methods){
          const q=k==='rms'?g.squares:g.learned.shown;
          assert.equal(percentile(sorted[k],q),k==='rms'?g.before.shown:g.after.shown);
          const base=estimate(y,q,k,peers,dist);
          assert.deepEqual(base,g[k]);
          g[k+'Local']=adjusted.reason?base:estimate(y,q,k,peers,adjusted.dist);
        }
      }
    }
    console.log('verified centering',f,pool.length,groups.size,Math.round((Date.now()-start)/1000));
    if(f===0)assert(Date.now()-start<180000);
  }
  return {diagnostics,...collect(rows)};
}
