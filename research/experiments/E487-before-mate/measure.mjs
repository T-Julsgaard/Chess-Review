import assert from 'node:assert/strict';
import {decode} from '../E282-rating-models/compact.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {audit,contrast} from '../E476-single-game-consensus/consensus.mjs';
import {warning} from '../E480-search-warnings/panel.mjs';
import {paired} from '../E480-search-warnings/warnings.mjs';
import {decision,change} from '../E485-exposure-audit/combined.mjs';
import {modes,qualify} from './panel.mjs';

const builds=['sf19','sf18'],bands=['below','lower','midLow','midHigh'];
const count=(a,f)=>a.filter(f).length;
const sum=(a,f)=>a.reduce((s,t)=>s+f(t),0);

export function assess(record){
  const pair=builds.map(k=>{
    const a=record[k];
    return warning(decode(a[0].packed).score,decode(a.at(-1).packed).score);
  });
  const forced=count(pair,v=>v.bestMate<0);
  const a=pair.flatMap(v=>[v.best,v.curveBest]);
  const low=Math.max(...a)<=.05,viable=Math.min(...a)>=.10-1e-12;
  const either=pair.some(v=>Math.min(v.best,v.curveBest)>=.10-1e-12);
  return {forced,low,viable,either,large:Math.min(...a)>=.30-1e-12,
    immediate:pair.every(v=>v.playedMate===-1),longer:pair.every(v=>v.bestMate< -1),
    split:either&&!viable,unclear:!either&&!low};
}

export function summarize(pool){
  const n=f=>count(pool,f),selected=pool.filter(x=>x.deep),d=f=>count(selected,x=>f(x.deep));
  const tests=pool.filter(x=>x.legal);
  const out={events:pool.length,games:new Set(pool.map(t=>t.gameId)).size,taken:n(x=>x.taken),
    delayed:n(x=>x.delayed),low:n(x=>x.low),deep:selected.length,
    both:d(v=>v.forced===2),one:d(v=>v.forced===1),neither:d(v=>!v.forced),
    longer:d(v=>v.longer),immediate:d(v=>v.immediate),deepLow:d(v=>v.low),viable:d(v=>v.viable),
    large:d(v=>v.large),split:d(v=>v.split),unclear:d(v=>v.unclear),
    attempted:tests.length,verified:count(tests,x=>x.legal.longest),
    limited:count(tests,x=>x.legal.limited),branches:sum(tests,x=>x.legal.branches),
    trials:sum(tests,x=>x.legal.trials),depth:each([2,3,4,5],k=>count(tests,x=>x.legal.longest===k))};
  assert.equal(out.both+out.one+out.neither,out.deep);
  assert.equal(out.deepLow+out.viable+out.split+out.unclear,out.deep);
  return out;
}

export function compare(rows,policies){
  let seed=487;
  const players=paired(rows);
  const all=each(Object.keys(policies.cells),k=>{
    const ref=policies.cells[k],{sample,band}=ref;
    const set=players.filter(p=>p.sample===sample&&p.band===band),pool=set.flatMap(p=>p.games);
    const pairs=set.filter(p=>p.pair),exc=pairs.filter(p=>p.exceptional);
    const methods=each(modes,m=>{
      const pick=g=>qualify(g,m),base=g=>decision(g,m,'both'),start=g=>decision(g,m,'start');
      const restored=g=>pick(g)-base(g);
      for(const g of pool)assert(base(g)<=pick(g)&&pick(g)<=start(g));
      assert.deepEqual(audit(pool,base),ref.methods[m].both.added.games);
      assert.deepEqual(contrast(pairs,base),ref.methods[m].both.added.all);
      const full=f=>({games:audit(pool,f),all:contrast(pairs,f),exceptional:contrast(exc,f)});
      return {added:full(pick),total:full(g=>Number(g.old===1)+pick(g)),restored:full(restored),
        split:full(g=>g.type==='split'?pick(g):0),
        original:change(pairs,pick,start,seed++),previous:change(pairs,pick,base,seed++)};
    });
    return {sample,band,methods};
  });
  return all;
}

export function report(rows,policies,cases,results,stats){
  const cells=compare(rows,policies);
  const events=cases.map(c=>({...c,deep:c.q===null?null:assess(results[c.q]),legal:stats.get(c.q)}));
  const group=a=>({all:summarize(a),delayed:summarize(a.filter(c=>c.delayed)),
    other:summarize(a.filter(c=>!c.delayed)),old:summarize(a.filter(c=>c.old)),
    high:summarize(a.filter(c=>c.high)),regression:summarize(a.filter(c=>c.regression)),
    methods:each(modes,m=>({affected:summarize(a.filter(c=>c.methods.includes(m))),
      restored:summarize(a.filter(c=>c.restored.includes(m)))}))});
  const total=group(events),main=events.filter(t=>t.sample!=='supplement');
  const gates=each(modes,m=>{
    const general=Object.values(cells).filter(c=>c.sample!=='supplement');
    const protectedCells=general.filter(c=>c.band!=='below');
    const focus=general.filter(c=>c.band==='lower');
    const target=sum(focus,c=>c.methods[m].split.all.cleaner);
    const check=total.methods[m].restored;
    assert.equal(check.games,sum(Object.values(cells),c=>c.methods[m].restored.games.n));
    assert.equal(check.events,check.delayed);
    const gains=protectedCells.some(c=>c.band.startsWith('mid')&&c.methods[m].previous.net>1e-12);
    const retain=protectedCells.every(c=>['previous','original'].every(k=>c.methods[m][k].net>=-1e-12));
    const preserve=target===policies.screens[m].start.target;
    const stable=general.every(c=>!c.methods[m].previous.worsened);
    const recover=general.every(c=>!c.methods[m].original.worsened);
    const proven=check.events===check.verified&&check.events===check.longer&&!check.split&&!check.viable;
    const noOffer=Object.values(cells).every(c=>!c.methods[m].added.games.offer);
    const direction=general.every(c=>!c.methods[m].added.exceptional.worse);
    return {target,preserve,gains,retain,stable,recover,proven,noOffer,direction,
      qualified:gains&&retain&&preserve&&stable&&recover&&proven};
  });
  return {total,main:group(main),supplement:group(events.filter(t=>t.sample==='supplement')),
    bands:each(bands,b=>group(main.filter(c=>c.band===b))),cells,gates};
}
