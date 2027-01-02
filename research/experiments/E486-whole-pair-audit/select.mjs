import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {paired} from '../E480-search-warnings/warnings.mjs';
import {decision} from '../E485-exposure-audit/combined.mjs';

export const modes=['peers','moves'];
export function identify(p,id){
  const [a,b]=p.pair;
  const labels=each(modes,m=>{
    const pick=g=>decision(g,m,'both'),removed=g=>decision(g,m,'start')-pick(g);
    const wrong=p.exceptional&&!!pick(b),tie=wrong&&(!!pick(a)||a.old===1);
    const control=p.exceptional&&!!pick(a)&&!pick(b)&&b.old!==1;
    return {wrong,tie,reverse:wrong&&!tie,control,change:removed(b)-removed(a),
      target:p.band==='lower'&&a.type==='split'&&!!pick(a)};
  });
  return {id,sample:p.sample,band:p.band,labels,lengths:[a.risk.n,b.risk.n],
    indices:p.pair.map(g=>p.games.indexOf(g))};
}

export function match(pool,m){
  const controls=pool.filter(x=>x.labels[m].control);
  let paired=0,exact=0;
  for(const a of pool.filter(x=>x.labels[m].wrong)){
    const candidates=controls.filter(c=>!c.labels[m].matched&&a.band===c.band);
    const distance=c=>Math.abs(a.lengths[0]-c.lengths[0])+Math.abs(a.lengths[1]-c.lengths[1]);
    candidates.sort((c,d)=>Number(c.sample!==a.sample)-Number(d.sample!==a.sample)||distance(c)-distance(d)||c.id-d.id);
    if(!candidates.length)continue;
    const c=candidates[0];
    c.labels[m].matched=true;
    if(c.sample===a.sample)exact++;
    paired++;
  }
  return {paired,exact};
}

export function select(rows){
  const players=paired(rows);
  const pool=players.flatMap((p,i)=>p.pair&&p.sample!=='supplement'?[identify(p,i)]:[]);
  const matches=each(modes,m=>match(pool,m));
  const cases=pool.filter(t=>t.labels.peers.target||modes.some(m=>{
    const u=t.labels[m];return u.wrong||u.matched||u.change;
  }));
  assert.equal(pool.length,5118);
  assert.equal(cases.filter(c=>c.labels.peers.target).length,12);
  assert.equal(cases.filter(c=>c.labels.peers.wrong).length,9);
  assert.equal(cases.filter(c=>c.labels.moves.wrong).length,7);
  return {cases,matches};
}
