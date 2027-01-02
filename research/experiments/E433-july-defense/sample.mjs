import assert from 'node:assert/strict';
import {digest} from '../E404-pace-risk/risk.mjs';
import {opportunity} from '../E418-switch-benefit/switch.mjs';
import {summary} from '../E431-stationary-targets/compare.mjs';
import {combine,report,link,supported,order} from '../E432-material-defense/compare.mjs';

export const relevant=r=>opportunity(r,r.pace)||opportunity(r,r.plain);
export function passes({full,opposite,reach}){
  return reach&&full.n>=100&&opposite.n>=50&&full.material.lower>.5&&opposite.material.lower>.5;
}

export function join(combined,decisions,extracted,expected){
  const archive=new Map(extracted);
  assert.equal(archive.size,extracted.length);
  assert.equal(combined.length,decisions.length);
  const compact=combined.map(({B,H,y,fold,plain,pace},j)=>({B,H,y,fold,plain,pace,decision:decisions[j]}));
  assert.equal(digest(compact),expected);
  const held=compact.map((r,j)=>{
    const i=combined[j].i,games=archive.get(i);
    assert.equal(!!games,relevant(r));
    if(games)archive.delete(i);
    return {...r,j,stats:games?summary(games):null,def:games?combine(games):null};
  });
  assert.equal(archive.size,0);
  return held;
}

export function details(held,panel){
  const pool=held.filter(r=>opportunity(r,r.pace)&&supported(r,3));
  const links=link(pool,'pace');
  assert.equal(digest(links),panel.hash);
  assert.equal(digest(link(pool.map(({j,B,H,pace,stats})=>({j,B,H,pace,stats})),'pace')),panel.hash);
  const full=[0,0,0],opposite=[0,0,0];
  for(const [a,b] of links){
    assert.equal(held[a].j,a);assert.equal(held[b].j,b);
    const v=order(held[a],held[b],'pace');
    full[2*v.material]++;
    if(v.opposite)opposite[2*v.material]++;
  }
  for(const [vector,prior] of [[full,panel.full],[opposite,panel.opposite]]){
    const [lost,ties,won]=vector;
    assert.equal(lost+ties+won,prior.n);
    if(prior.n)assert.equal((won+.5*ties)/prior.n,prior.material.mean);
  }
  return {full,opposite};
}

export function evaluateSample(held,baseline){
  const scores=report(held,baseline);
  const panel=scores.pace.panels[3];
  return {scores,counts:details(held,panel),replicated:passes(panel)};
}
