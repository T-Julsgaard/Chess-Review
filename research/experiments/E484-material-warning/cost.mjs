import assert from 'node:assert/strict';
import {digest} from '../E282-rating-models/evidence.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {views} from '../E475-king-safety/safety.mjs';
import {audit,contrast,screen} from '../E476-single-game-consensus/consensus.mjs';
import {paired} from '../E480-search-warnings/warnings.mjs';
import {classify} from '../E481-cost-of-material/material.mjs';
import {verdict} from '../E483-deeper-material/measure.mjs';
import {eligible} from './exposure.mjs';

const modes=['peers','moves'],scopes=['combined','extra'],rules=['both','exposure','score'];
const count=(rows,pick)=>rows.filter(pick).length;
const sum=(rows,pick)=>rows.reduce((s,t)=>s+pick(t),0);
export function predict({exposed,best,played,curveBest,curvePlayed}){
  assert.equal(typeof exposed,'boolean');
  assert([best,played,curveBest,curvePlayed].every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  const score=Math.min(best-played,curveBest-curvePlayed)>=.10-1e-12;
  return {both:score&&exposed,exposure:exposed,score};
}

export function describe(pool,deep){
  const events=pool.flatMap(g=>g.events);
  const n=f=>count(events,f);
  if(deep)assert.equal(n(w=>w.realized),n(w=>typeof w.confirmed==='boolean'));
  return {games:pool.length,decisions:events.length,realized:n(w=>w.realized),
    exposed:n(w=>w.exposed),unrealized:n(w=>w.exposed&&!w.realized),
    confirmed:deep?n(w=>w.confirmed):null,severe:deep?n(w=>w.severe):null,
    ...each(rules,k=>{
      const fire=w=>w.prediction[k],removed=pool.filter(g=>g.events.some(fire));
      return {triggers:n(fire),realized:n(w=>w.realized&&fire(w)),
        unrealizedExposure:n(w=>w.exposed&&!w.realized&&fire(w)),
        confirmed:deep?n(w=>w.confirmed&&fire(w)):null,severe:deep?n(w=>w.severe&&fire(w)):null,
        unconfirmed:deep?n(w=>w.realized&&!w.confirmed&&fire(w)):null,
        removed:removed.length,withoutLoss:count(removed,g=>!g.risk.realized),
        elsewhere:count(removed,g=>g.risk.realized&&!g.events.some(w=>w.realized&&fire(w))),
        missedInRemoved:deep?count(removed,g=>g.events.some(w=>w.confirmed&&!fire(w))):null};
    })};
}

export function measure(rows,original,cases,queries,results,previous){
  const players=paired(rows);
  for(const p of players)for(const g of p.games.filter(eligible)){
    assert.equal(g.old,0);
    for(const w of g.events)w.prediction=predict(w);
  }
  let j=0,seed=484;
  for(const p of players)for(const g of p.games.filter(eligible)){
    const methods=modes.filter(m=>g.switches[m].combined.chrono);
    if(!methods.length)continue;
    for(const w of g.events.filter(t=>t.realized)){
      const c=cases[j++],q=queries[c.root];
      assert.deepEqual(c.methods,methods);assert.equal(c.sample,p.sample);
      assert.equal(c.band,p.band);assert.equal(c.kind,classify(w));
      assert.equal(w.binding,digest([q.history,q.played,queries[c.actual].played]));
      const v=verdict(c,results);
      w.confirmed=v.confirmed;w.severe=v.severe;
    }
  }
  assert.equal(j,cases.length);
  const cells=each(Object.keys(original.cells),key=>{
    const ref=original.cells[key],{sample,band}=ref;
    const set=players.filter(p=>p.sample===sample&&p.band===band);
    const pool=set.flatMap(p=>p.games),pairs=set.filter(p=>p.pair);
    const subsets={all:pairs,incomplete:pairs.filter(p=>p.pair.some(g=>g.unsupported)),
      exceptional:pairs.filter(p=>p.exceptional),symmetric:pairs.filter(p=>views.symmetric(p.pair))};
    const summarize=(pick,boot)=>({games:audit(pool,pick),...each(Object.keys(subsets),j=>
      contrast(subsets[j],pick,boot&&j==='all'?seed++:undefined))});
    const methods=each(modes,m=>each(scopes,s=>{
      const available=g=>eligible(g)&&(s==='combined'||g.type==='split');
      const pick=g=>Number(!!g.switches[m][s].chrono&&!g.events.some(w=>w.immediate));
      const selected=pool.filter(pick);
      assert(selected.every(available));
      const before=summarize(pick,false),anchor=ref.methods[m][s].chrono.filters.mate;
      assert.deepEqual(before.games,anchor.games);
      for(const part of Object.keys(subsets))for(const field of ['n','cleaner','worse','delta'])
        assert.equal(before[part][field],anchor[part][field]);
      const flagged=describe(selected,true),unflagged=describe(pool.filter(g=>available(g)&&!pick(g)),false);
      const filters=each(rules,k=>{
        const remove=g=>Number(pick(g)&&g.events.some(w=>w.prediction[k]));
        const kept=summarize(g=>pick(g)-remove(g),true);
        const loss=contrast(pairs,remove);
        assert.equal(kept.all.cleaner+loss.cleaner,before.all.cleaner);
        assert.equal(kept.all.worse+loss.worse,before.all.worse);
        assert.equal(kept.games.n+flagged[k].removed,selected.length);
        const changes=contrast(pairs,g=>-remove(g),seed++);
        const difference=({pair:[a,b]})=>remove(b)-remove(a);
        return {...kept,removed:loss,delta:changes.delta,ci:changes.ci,
          improved:count(pairs,t=>difference(t)>0),worsened:count(pairs,t=>difference(t)<0)};
      });
      return {before,flagged,unflagged,filters};
    }));
    return {sample,band,methods};
  });
  const all=Object.values(cells);
  const focus=all.filter(c=>c.sample!=='supplement'&&c.band==='lower');
  assert.equal(sum(focus,c=>c.methods.peers.extra.before.all.cleaner),12);
  const gates=each(modes,m=>each(scopes,s=>each(rules,k=>{
    const group=all.map(c=>({sample:c.sample,band:c.band,...c.methods[m][s].filters[k]}));
    const base=screen(group);
    const retain=group.filter(c=>c.sample!=='supplement'&&c.band!=='below').every(c=>c.delta>=-1e-12);
    const preserve=focus.every(c=>!c.methods[m].extra.filters[k].removed.cleaner);
    const flagged=all.map(c=>c.methods[m][s].flagged);
    const detected=sum(flagged,x=>x[k].confirmed),total=sum(flagged,x=>x.confirmed);
    const falseAlarms=sum(flagged,x=>x[k].unconfirmed);
    if(s==='combined'){
      const ref=previous.total[m].all;
      assert.equal(sum(flagged,x=>x.realized),ref.n);
      assert.equal(total,ref.confirmed);
      assert.equal(sum(flagged,x=>x.severe),ref.severe);
    }
    return {...base,retain,preserve,detected,total,falseAlarms,
      pass:base.pass&&retain&&preserve&&detected===total&&!falseAlarms};
  })));
  return {cells,gates};
}
