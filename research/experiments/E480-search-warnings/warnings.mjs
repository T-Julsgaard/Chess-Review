import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {views} from '../E475-king-safety/safety.mjs';
import {audit,contrast,screen} from '../E476-single-game-consensus/consensus.mjs';

const modes=['moves','peers'],scopes=['combined','extra'],rules=['baseline','chrono','balanced'];
const count=(rows,pick)=>rows.filter(pick).length;
const sum=(rows,pick)=>rows.reduce((s,t)=>s+pick(t),0);
export const stops={mate:w=>w.immediate,combined:w=>w.immediate||w.drop};

export function describe(pool){
  assert(pool.every(g=>g.indexed));
  const stats=audit(pool,()=>1);
  const any=f=>count(pool,g=>g.events.some(f));
  return {...stats,immediate:any(w=>w.immediate),delayed:any(w=>w.delayed),
    forced:any(w=>w.forced),miss:any(w=>w.miss),drop:any(w=>w.drop),
    onlyDrop:any(w=>w.drop)&&count(pool,g=>g.events.some(w=>w.drop)&&!g.events.some(w=>w.immediate)),
    immediateOffer:any(w=>w.immediate&&w.offered),immediateTaken:any(w=>w.immediate&&w.taken),
    materialMate:any(w=>w.immediate&&w.realized),materialDrop:any(w=>w.drop&&w.realized),
    materialBoth:any(w=>stops.combined(w)&&w.realized),
    materialElsewhere:count(pool,g=>g.risk.realized&&g.events.some(stops.combined)&&
      !g.events.some(w=>w.realized&&stops.combined(w))),
    materialTop:any(w=>w.realized&&w.top),materialWinning:any(w=>w.realized&&w.played>=.95&&w.curvePlayed>=.95),
    materialForced:any(w=>w.realized&&w.forced)};
}

export function paired(rows){
  return rows.map(p=>{
    const ids=pairIndices(p.games.map(g=>({tactics:g.risk})));
    return {...p,pair:ids.all?.map(i=>p.games[i])??null,exceptional:!!ids.exceptional};
  });
}

export function coverage(pool){
  const events=pool.flatMap(g=>g.events);
  const n=f=>count(events,f);
  const output={games:pool.length,decisions:events.length,immediate:n(w=>w.immediate),
    offer:n(w=>w.offered),both:n(w=>w.immediate&&w.offered),
    delayed:n(w=>w.delayed),taken:n(w=>w.taken),caught:n(w=>w.taken&&w.immediate),
    missed:n(w=>w.missed),drop:n(w=>w.drop),forced:n(w=>w.forced),
    indexed:count(pool,g=>g.indexed),realized:n(w=>w.realized)};
  assert.equal(output.immediate,output.both);
  assert.equal(output.offer,sum(pool,g=>g.risk.offered));
  assert.equal(output.realized,sum(pool,g=>g.indexed?g.risk.realized:0));
  return output;
}

export function evaluate(rows,prior){
  const players=paired(rows);
  let seed=480;
  const cells=each(Object.keys(prior.cells),key=>{
    const ref=prior.cells[key],{sample,band}=ref;
    const set=players.filter(p=>p.sample===sample&&p.band===band);
    const pool=set.flatMap(p=>p.games),pairs=set.filter(p=>p.pair);
    const subsets={all:pairs,incomplete:pairs.filter(p=>p.pair.some(g=>g.unsupported)),
      exceptional:pairs.filter(p=>p.exceptional),symmetric:pairs.filter(p=>views.symmetric(p.pair))};
    const summarize=(pick,boot)=>({games:audit(pool,pick),...each(Object.keys(subsets),j=>
      contrast(subsets[j],pick,boot&&j==='all'?seed++:undefined))});
    const methods=each(modes,m=>each(scopes,s=>each(rules,k=>{
      const get=g=>g.switches[m][s],pick=g=>get(g)[k]??0;
      const selected=pool.filter(pick);
      for(const g of selected){
        assert.equal(g.old,0);assert(['free','split'].includes(g.type));
      }
      const original=summarize(pick,false),anchor=ref.methods[m][s][k];
      const prev=k==='baseline'?anchor:anchor.added;
      assert.deepEqual(original.games,prev.games);
      for(const part of ['all','exceptional'])for(const field of ['n','cleaner','worse','delta'])
        assert.equal(original[part][field],prev[part][field]);
      const warnings=describe(selected);
      const groups=k!=='chrono'?null:each(['routed','fallback','gained'],name=>{
        const filtered=selected.filter(g=>name==='gained'?!get(g).baseline:
          (['both','lost'].includes(get(g).group))===(name==='routed'));
        return describe(filtered);
      });
      if(groups){
        assert.equal(groups.gained.n,anchor.changed.gained.n);
        assert.equal(groups.routed.n+groups.fallback.n,selected.length);
      }
      const filters=each(Object.keys(stops),policy=>{
        const remove=g=>Number(!!pick(g)&&g.events.some(stops[policy]));
        const after=g=>pick(g)-remove(g);
        const kept=summarize(after,true);
        const loss=contrast(pairs,remove);
        assert.equal(kept.all.cleaner+loss.cleaner,original.all.cleaner);
        assert.equal(kept.all.worse+loss.worse,original.all.worse);
        assert.equal(kept.games.n+count(pool,remove),selected.length);
        const changes=contrast(pairs,g=>-remove(g),seed++);
        const difference=({pair:[a,b]})=>remove(b)-remove(a);
        return {...kept,removed:loss,delta:changes.delta,ci:changes.ci,
          improved:count(pairs,t=>difference(t)>0),worsened:count(pairs,t=>difference(t)<0)};
      });
      return {warnings,groups,original,filters};
    })));
    return {sample,band,coverage:coverage(pool),old:describe(pool.filter(g=>g.old===1)),methods};
  });
  assert.equal(sum(Object.values(cells),c=>c.coverage.games),rows.length*3);
  const gates=each(modes,m=>each(scopes,s=>each(rules,k=>each(Object.keys(stops),policy=>{
    const group=Object.values(cells).map(c=>({sample:c.sample,band:c.band,
      ...c.methods[m][s][k].filters[policy]}));
    const base=screen(group);
    const middle=group.filter(c=>c.sample!=='supplement'&&c.band.startsWith('mid'));
    assert.equal(middle.length,4);
    const retain=middle.every(c=>c.delta>=-1e-12);
    const beginners=Object.values(cells).filter(c=>c.sample!=='supplement'&&c.band==='lower');
    assert.equal(beginners.length,2);
    const preserve=beginners.every(c=>!c.methods[m].extra[k].filters[policy].removed.cleaner);
    return {...base,retain,preserve,pass:base.pass&&retain&&preserve};
  }))));
  return {cells,gates};
}
