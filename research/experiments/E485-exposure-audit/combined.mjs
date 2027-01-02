import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {audit,contrast} from '../E476-single-game-consensus/consensus.mjs';
import {paired} from '../E480-search-warnings/warnings.mjs';

const modes=['peers','moves'];
const policies=['start','mate','material','both'];
const count=(a,f)=>a.filter(f).length;
export function decision(g,m,k){
  if(!g.switches[m].combined.chrono)return 0;
  assert.equal(g.old,0);
  assert(g.events.every(w=>typeof w.prediction.both==='boolean'));
  const mate=(k==='mate'||k==='both')&&g.events.some(w=>w.immediate);
  const material=(k==='material'||k==='both')&&g.events.some(w=>w.prediction.both);
  return Number(!mate&&!material);
}

export function change(rows,pick,ref,seed){
  const delta=g=>pick(g)-ref(g);
  const diff=({pair:[a,b]})=>delta(a)-delta(b);
  const {delta:net,ci}=contrast(rows,delta,seed);
  return {net,ci,improved:count(rows,r=>diff(r)>0),worsened:count(rows,r=>diff(r)<0)};
}

export function compare(rows,original,after){
  const players=paired(rows);
  let seed=485;
  const cells=each(Object.keys(original.cells),key=>{
    const ref=original.cells[key],{sample,band}=ref;
    const set=players.filter(p=>p.sample===sample&&p.band===band);
    const pool=set.flatMap(p=>p.games),pairs=set.filter(p=>p.pair),exc=pairs.filter(p=>p.exceptional);
    const old=g=>Number(g.old===1);
    const methods=each(modes,m=>each(policies,k=>{
      const pick=g=>decision(g,m,k),start=g=>decision(g,m,'start');
      const total=g=>old(g)+pick(g);
      const full=sel=>({games:audit(pool,sel),all:contrast(pairs,sel),exceptional:contrast(exc,sel)});
      const added=full(pick),high=full(total);
      const split=full(g=>g.type==='split'?pick(g):0);
      const fallback=full(g=>g.type==='free'?pick(g):0);
      assert.equal(split.games.n+fallback.games.n,added.games.n);
      const anchor=ref.methods[m].combined.chrono;
      const check={start:anchor.original,mate:anchor.filters.mate,
        both:after.cells[key].methods[m].combined.filters.both}[k];
      if(check){
        assert.deepEqual(added.games,check.games);
        for(const t of ['all','exceptional'])for(const f of ['n','cleaner','worse','both','delta'])
          assert.equal(added[t][f],check[t][f]);
      }
      const wrong=exc.filter(p=>pick(p.pair[1]));
      const reverse=count(wrong,p=>!total(p.pair[0]));
      const tieOld=count(wrong,p=>old(p.pair[0]));
      const tieNew=count(wrong,p=>pick(p.pair[0]));
      assert.equal(reverse+tieOld+tieNew,added.exceptional.worse);
      return {added,high,split,fallback,reverse,tieOld,tieNew,
        change:change(pairs,pick,start,seed++),exceptional:change(exc,pick,start,seed++)};
    }));
    return {sample,band,old:audit(pool,old),methods};
  });
  const main=Object.values(cells).filter(c=>c.sample!=='supplement');
  const screens=each(modes,m=>each(policies,k=>{
    const group=main.filter(c=>c.band!=='below');
    assert.equal(group.length,6);
    const retain=group.every(c=>c.methods[m][k].change.net>=-1e-12);
    const target=group.filter(c=>c.band==='lower').reduce((s,c)=>s+c.methods[m][k].split.all.cleaner,0);
    const direction=main.every(c=>!c.methods[m][k].added.exceptional.worse);
    return {retain,target,direction};
  }));
  assert.equal(screens.peers.start.target,12);
  return {cells,screens};
}
