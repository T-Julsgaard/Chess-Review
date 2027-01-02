import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {compare} from '../E452-rating-contrasts/ratings.mjs';
import {evaluate} from '../E454-paired-loss/compare.mjs';
import {audit,screen} from '../E460-combined-scores/blend.mjs';
import {inspect} from '../E462-pooled-ranks/pooled.mjs';
import {other} from '../E466-tactical-sensitivity/sensitivity.mjs';
import {edit,relation} from '../E467-mating-decision/mate.mjs';

const main=['cal','general'];
const bands=['below','lower','midLow','midHigh'];
const count=(rows,f)=>rows.filter(f).length;
const sum=(rows,f)=>rows.reduce((s,v)=>s+f(v),0);
const names=['all','incomplete','exceptional'];
const winner=([a,b],k)=>Math.sign(a[k].shown-b[k].shown);
const sameScores=['rms','before','peers','moves','direct'];

export function revise(p,flags){
  assert(flags.length===3);
  const old=pairIndices(p.games);
  assert.deepEqual(old.all,p.ids);assert.equal(!!old.exceptional,p.exceptional);
  const games=p.games.map((g,i)=>({...edit(g,flags[i]),edited:!!flags[i],
    oldPeer:g.peerCombined,oldRank:g.rankCombined}));
  for(const g of games)for(const key of sameScores)if(g[key])g[key]={...g[key]};
  const next=pairIndices(games);
  assert.deepEqual(old.mate,next.mate);
  const get=ids=>ids?.map(i=>games[i])??null;
  const control=other(p.games);
  const indices=pair=>pair?.map(g=>p.games.indexOf(g))??null;
  assert.deepEqual(indices(control.mate),old.mate);
  return {...p,games,pair:get(next.all),ids:next.all,exceptional:!!next.exceptional,
    earlier:get(old.all),previousExceptional:!!old.exceptional,
    mate:get(old.mate),material:get(indices(control.material)),common:relation(old.all,old.mate)};
}

export function unchanged(original,revised){
  assert.equal(original.length,revised.length);
  for(const [i,p] of revised.entries())for(const [j,g] of p.games.entries()){
    const src=original[i].games[j];
    for(const k of sameScores)assert.deepEqual(src[k],g[k]);
    assert.deepEqual(src.peerCombined,g.oldPeer);assert.deepEqual(src.rankCombined,g.oldRank);
    assert.deepEqual(g.tactics,edit(src,Number(g.edited)).tactics);
    assert.equal(g.y,src.y);
  }
}
export function fit(rows,reference,folds,edits,baseline){
  const next=rows.map((p,i)=>revise(p,edits.slice(i*3,i*3+3)));
  assert(next.some(p=>p.sample==='general'&&p.games.some(g=>g.edited)));
  const learned=evaluate(next,reference,folds);
  const profiles=audit(next,reference,folds,learned.models);
  const pooled=inspect(next,reference,folds,learned.models,profiles);
  unchanged(rows,next);
  return {models:learned.models,counts:pooled.checks,
    ...measure(next,baseline,pooled)};
}

export function measure(rows,baseline,pooled){
  let seed=468;
  const assess=(profile,base,old,k,single)=>{
    const peers=profile==='peers';
    const oldKey=peers?'peerCombined':'rankCombined';
    const result=pairs=>{
      const score=key=>pairs.length?(1+sum(pairs,p=>winner(p,key))/pairs.length)/2:null;
      const rms=compare(pairs,base,k,seed++),versus=compare(pairs,old,k,seed++);
      assert.equal(rms.missing+versus.missing,0);
      return {n:pairs.length,previous:score(old),current:score(k),reference:score(base),rms,versus,
        veto:count(pairs,p=>winner(p,base)>0&&winner(p,single)>0&&winner(p,k)<0)};
    };
    const controls=players=>each(['mate','material','opposite','aligned'],key=>{
      const played=key==='mate'||key==='material'?players.map(p=>p[key]):
        players.filter(p=>p.common===key).map(p=>p.mate);
      return result(played.filter(Boolean));
    });
    const sample=(players,prior,updated)=>{
      const games=players.flatMap(p=>p.games);
      const flat=key=>count(players,p=>p.games.every(g=>g[key].shown===p.games[0][key].shown));
      const match=key=>count(games,g=>g[key].shown===display(g.y));
      const movements=a=>({n:a.length,up:count(a,g=>g[k].shown>g[old].shown),
        down:count(a,g=>g[k].shown<g[old].shown),
        large:peers?count(a,g=>Math.abs(g[k].shown-g[old].shown)>=300):null});
      const groups=each(['prior','after'],version=>{
        const before=version==='prior';
        const chosen=p=>before?p.earlier:p.pair;
        const all=players.map(chosen).filter(Boolean);
        const sets={all,incomplete:all.filter(p=>p.some(g=>g.unsupported)),
          exceptional:players.filter(p=>before?p.previousExceptional:p.exceptional).map(chosen)};
        return each(names,z=>{
          const v=result(sets[z]),original=prior[version][z];
          assert.equal(v.n,original.n);
          if(v.n)assert(Math.abs(v.previous-original.stats[oldKey].agreement)<1e-10);
          if(!before){
            assert.equal(updated[z].n,v.n);
            assert.equal(updated[z].delta,v.rms.delta);
          }
          return v;
        });
      });
      return {players:players.length,flat:flat(k),oldFlat:flat(old),baseFlat:flat(base),
        account:peers?{rms:match(base),old:match(old),current:match(k)}:null,
        movement:movements(games),edited:movements(games.filter(g=>g.edited)),
        controls:controls(players),...groups};
    };
    const samples=each([...main,'supplement'],s=>each(s==='supplement'?bands.slice(0,2):bands,b=>
      sample(rows.filter(p=>p.sample===s&&p.band===b),baseline.samples[s][b],pooled[profile].samples[s][b])));
    const bySample=each(main,s=>controls(rows.filter(p=>p.sample===s)));
    const checks=each(main,s=>{
      const g=samples[s],lower=g.lower.after.all;
      const directions=version=>{
        const a=each(bands,b=>each(names,z=>g[b][version][z].rms));
        return {...screen(a),positive:(a.lower.all.ci?.[0]??0)>0};
      };
      const held=t=>t.n>0&&t.versus.delta>=0;
      return {prior:directions('prior'),after:directions('after'),lower:held(lower),
        middle:held(g.midLow.after.incomplete)&&held(g.midHigh.after.incomplete),
        mate:held(bySample[s].mate),material:held(bySample[s].material)};
    });
    const cells=main.flatMap(s=>Object.values(samples[s]));
    const flat=sum(cells,t=>t.flat-t.baseFlat);
    const excess=peers?sum(cells,t=>t.account.current-t.account.rms):null;
    const veto=sum(cells,t=>t.after.all.veto);
    const pass=main.every(s=>{
      const a=checks[s];
      return Object.values(a.after).every(Boolean)&&a.lower&&a.middle&&a.mate&&a.material;
    })&&flat<=0&&(!peers||excess<=0)&&!veto;
    return {samples,checks,bySample,flat,excess,veto,pass,
      combined:controls(rows.filter(p=>main.includes(p.sample)))};
  };
  return {peers:assess('peers','rms','oldPeer','peerCombined','candidate'),
    percentile:assess('percentile','before','oldRank','rankCombined','after')};
}
