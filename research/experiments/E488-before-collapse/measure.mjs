import assert from 'node:assert/strict';
import {digest} from '../E282-rating-models/evidence.mjs';
import {decode} from '../E282-rating-models/compact.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {audit,contrast} from '../E476-single-game-consensus/consensus.mjs';
import {warning} from '../E480-search-warnings/panel.mjs';
import {paired} from '../E480-search-warnings/warnings.mjs';
import {decision,change} from '../E485-exposure-audit/combined.mjs';
import {modes,qualify} from '../E487-before-mate/panel.mjs';
import {keep,substantial,loss} from './panel.mjs';

const n=(a,f)=>a.filter(f).length;
const sum=(a,f)=>a.reduce((s,t)=>s+f(t),0);
const builds=['sf19','sf18'];

export function assess(event,original,proof){
  const values=builds.map(k=>{
    const v=proof[k];
    return warning(decode(v[0].packed).score,decode(v.at(-1).packed).score);
  });
  const viable=values.every(v=>Math.min(v.best,v.curveBest)>=.10-1e-12);
  const low=values.every(v=>Math.max(v.best,v.curveBest)<=.05);
  const closed=values.every(v=>Math.max(v.played,v.curvePlayed)<=.05);
  const drop=values.every(substantial);
  const severe=values.every(v=>loss(v)>=.30-1e-12);
  return {viable,low,closed,drop,severe,transition:viable&&closed,original:substantial(original),
    material:event.adverse,split:substantial(values[0])!==substantial(values[1])};
}

export function timeline(moves){
  const last=moves.findLastIndex(w=>w.viable);
  const gap=last<0?null:moves.length-last;
  return {n:moves.length,gap,viable:n(moves,w=>w.viable),closed:n(moves,w=>w.closed),
    transitions:n(moves,w=>w.transition),previous:last>=0&&moves[last].transition,
    original:n(moves,w=>w.original),deep:n(moves,w=>w.drop),caught:n(moves,w=>w.original&&w.drop),
    severe:n(moves,w=>w.severe),other:n(moves,w=>w.drop&&!w.material),split:n(moves,w=>w.split)};
}

export function history(c,events,queries,results,offers,records,proofs){
  assert.equal(events.length,c.game.length);
  const moves=c.game.map((w,i)=>assess(w,events[i],results[w.q]));
  const first=c.game.findIndex(w=>w.immediate);
  assert.equal(first>=0,c.affected);
  const hits=c.game.filter(w=>w.immediate);
  const earlier=offers.cases.filter(v=>v.gameId===c.gameId);
  assert.equal(earlier.length,hits.length);
  let proved=0;
  for(const [i,w] of hits.entries()){
    const v=earlier[i];
    assert.equal(digest(queries[w.q]),digest(offers.queries[v.q]));
    assert.deepEqual(results[w.q],records[v.q]);
    if(proofs.get(v.q).longest)proved++;
  }
  const whole=timeline(moves);
  if(c.restored.length)assert.equal(!!c.proposed.length,!whole.original);
  return {...c,whole,before:first<0?null:timeline(moves.slice(0,first)),first:moves[first],
    proven:!!hits.length&&proved===hits.length};
}

function totals(pool){
  const before=pool.filter(x=>x.before),prefix=before.map(x=>x.before);
  const aggregate=a=>({games:a.length,withOriginal:n(a,x=>x.original),withDeep:n(a,x=>x.deep),
    withSevere:n(a,x=>x.severe),withTransition:n(a,x=>x.transitions),
    missedGame:n(a,x=>x.deep&&!x.original),unconfirmedGame:n(a,x=>x.original&&!x.deep),
    ...each(['n','viable','closed','transitions','original','deep','caught','severe','other','split'],k=>sum(a,x=>x[k]))});
  return {whole:aggregate(pool.map(t=>t.whole)),before:aggregate(prefix),
    proved:n(before,t=>t.proven),firstLow:n(before,t=>t.first.low),firstViable:n(before,t=>t.first.viable),
    previous:n(prefix,t=>t.previous),noPriorChance:n(prefix,t=>t.gap===null),
    one:n(prefix,t=>t.gap===1),twoToFive:n(prefix,t=>t.gap>=2&&t.gap<=5),more:n(prefix,t=>t.gap>5)};
}

export function compare(rows,previous){
  let seed=488;
  const players=paired(rows);
  return each(Object.keys(previous.cells),k=>{
    const ref=previous.cells[k],{sample,band}=ref;
    const set=players.filter(p=>p.sample===sample&&p.band===band);
    const pool=set.flatMap(p=>p.games),pairs=set.filter(p=>p.pair),exc=pairs.filter(p=>p.exceptional);
    const methods=each(modes,m=>{
      const pick=g=>keep(g,m),base=g=>decision(g,m,'both'),start=g=>decision(g,m,'start');
      const prior=g=>qualify(g,m);
      for(const g of pool)assert(base(g)<=pick(g)&&pick(g)<=prior(g));
      assert.deepEqual(audit(pool,prior),ref.methods[m].added.games);
      const full=f=>({games:audit(pool,f),all:contrast(pairs,f),exceptional:contrast(exc,f)});
      return {added:full(pick),total:full(g=>Number(g.old===1)+pick(g)),restored:full(g=>pick(g)-base(g)),
        split:full(g=>g.type==='split'?pick(g):0),
        original:change(pairs,pick,start,seed++),previous:change(pairs,pick,base,seed++),
        qualification:change(pairs,pick,prior,seed++)};
    });
    return {sample,band,methods};
  });
}

export function report(rows,previous,selection,results,offers,records,proofs){
  const pool=rows.flatMap(p=>p.games);
  const events=selection.cases.map(c=>history(c,pool[c.gameId].events,selection.queries,results,offers,records,proofs));
  const cells=compare(rows,previous);
  const group=a=>({affected:totals(a.filter(x=>x.affected)),control:totals(a.filter(x=>x.control)),
    target:totals(a.filter(x=>x.target)),regression:totals(a.filter(x=>x.regression)),
    methods:each(modes,m=>({prior:totals(a.filter(x=>x.restored.includes(m))),
      proposed:totals(a.filter(x=>x.proposed.includes(m))),
      adverse:totals(a.filter(x=>x.adverse.includes(m)))}))});
  const total=group(events);
  const gates=each(modes,m=>{
    const main=Object.values(cells).filter(c=>c.sample!=='supplement');
    const weak=main.filter(c=>c.band==='lower');
    const target=sum(weak,t=>t.methods[m].split.all.cleaner);
    const preserve=target===previous.gates[m].target;
    const stable=main.every(c=>['original','previous'].every(k=>!c.methods[m][k].worsened));
    const retain=main.filter(c=>c.band!=='below').every(c=>['original','previous'].every(k=>c.methods[m][k].net>=-1e-12));
    const gains=main.some(c=>c.band.startsWith('mid')&&c.methods[m].previous.improved>0);
    const check=total.methods[m].proposed;
    assert.equal(check.whole.games,sum(Object.values(cells),c=>c.methods[m].restored.games.n));
    const safety=check.proved===check.whole.games&&!check.whole.deep;
    const noOffer=Object.values(cells).every(c=>!c.methods[m].added.games.offer);
    const direction=main.every(c=>!c.methods[m].added.exceptional.worse);
    return {target,preserve,stable,retain,gains,safety,noOffer,direction,
      qualified:preserve&&stable&&retain&&gains&&safety};
  });
  return {total,bands:each(['below','lower','midLow','midHigh'],b=>group(events.filter(t=>t.band===b))),cells,gates};
}
