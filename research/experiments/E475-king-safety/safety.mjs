import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {compare} from '../E452-rating-contrasts/ratings.mjs';
import {edit} from '../E467-mating-decision/mate.mjs';

export const names=['peers','rms','moves','direct'];
const criteria=['all','incomplete','exceptional'];
const bands=['below','lower','midLow','midHigh'];
const count=(rows,fn)=>rows.filter(fn).length;
export function status(d,proofs){
  assert.equal(d.corrected.missed,proofs.length);
  if(d.corrected.offered)return 'offer';
  if(!proofs.length)return 'none';
  return proofs.every(v=>v.depth>0)?'proved':'unknown';
}
const kept=g=>g.status==='none'||g.status==='proved';
export const views={
  baseline:()=>true,
  primary:([a])=>kept(a),
  symmetric:([a,b])=>kept(a)&&kept(b),
  neither:([a,b])=>a.status==='none'&&b.status==='none',
  offer:([a])=>a.status==='offer',
  unknown:([a])=>a.status==='unknown'
};

export function attach(rows,games,proofs){
  const facts=[];
  let j=0;
  for(const [i,d] of games.entries()){
    const claims=d.incidents.filter(e=>e.missed).map(e=>{
      const proof=proofs[j++];
      assert.equal(proof.i,i);assert.equal(proof.ply,e.ply);
      return proof;
    });
    if(d.yBand<4)facts.push({...d,status:status(d,claims)});
  }
  assert.equal(facts.length,3*rows.length);assert.equal(j,proofs.length);
  return rows.map((p,i)=>{
    const triple=p.games.map((g,t)=>{
      const v=facts[3*i+t];
      assert.equal(v.sample,p.sample);assert.equal(bands[v.yBand],p.band);
      assert.equal(g.start,p.games[0].y);assert.equal(g.n,v.corrected.n);
      if(t<2)assert.equal(v.marker,null);
      const next=edit(g,v.flag);
      assert.deepEqual(next.tactics,v.corrected);
      return {...next,status:v.status};
    });
    const a=pairIndices(triple);
    return {sample:p.sample,band:p.band,pair:a.all?.map(k=>triple[k])??null,
      exceptional:!!a.exceptional};
  });
}
export function tally(pairs,key){
  const dir=([a,b])=>Math.sign(a[key].shown-b[key].shown);
  const gap=g=>g[key].shown-display(g.y);
  assert(pairs.every(pair=>pair.every(g=>Number.isFinite(g[key]?.shown))));
  const n=pairs.length,win=count(pairs,p=>dir(p)>0),tie=count(pairs,p=>!dir(p));
  return {win,tie,losses:n-win-tie,agreement:n?(win+tie/2)/n:null,
    above:count(pairs,([a])=>gap(a)>0),same:count(pairs,([a])=>gap(a)===0),
    high:count(pairs,([a])=>gap(a)>=300),low:count(pairs,([a])=>gap(a)<=-300),
    otherHigh:count(pairs,([,b])=>gap(b)>=300),otherLow:count(pairs,([,b])=>gap(b)<=-300),
    opposite:count(pairs,([a,b])=>gap(a)<=-300||gap(b)>=300)};
}
export function screen(cells,key){
  const lower=cells.lower.incomplete[key];
  const protect=b=>['all','incomplete'].every(k=>{
    const v=cells[b][k][key];
    return v.n>0&&!v.newMissing&&v.delta>=0;
  });
  const gates={volume:lower.n>=40,positive:(lower.ci?.[0]??0)>0,
    midLow:protect('midLow'),midHigh:protect('midHigh')};
  return {...gates,pass:Object.values(gates).every(Boolean)};
}
export function evaluate(rows,games,proofs,baseline){
  const players=attach(rows,games,proofs);
  let seed=475;
  const score=pairs=>({n:pairs.length,stats:each(names,k=>tally(pairs,k)),
    peer:compare(pairs,'peers','rms',seed++),direct:compare(pairs,'moves','direct',seed++)});
  const group=(set,ref)=>{
    assert.equal(set.length,ref.players);
    const out=each(Object.keys(views),key=>{
      const a=set.filter(t=>t.pair&&views[key](t.pair));
      const pairs=a.map(t=>t.pair);
      return {all:score(pairs),incomplete:score(pairs.filter(p=>p.some(g=>g.unsupported))),
        exceptional:score(a.filter(t=>t.exceptional).map(t=>t.pair))};
    });
    for(const k of criteria){
      const o=out.baseline[k],r=ref.after[k];
      assert.equal(o.n,r.n);
      assert.equal(o.n,out.primary[k].n+out.offer[k].n+out.unknown[k].n);
      assert(out.neither[k].n<=out.symmetric[k].n&&out.symmetric[k].n<=out.primary[k].n);
      for(const name of names){
        const {win,tie,losses,agreement}=o.stats[name];
        assert.deepEqual({win,tie,losses,agreement},r.stats[name]);
      }
    }
    return out;
  };
  const combined=group(players.filter(p=>p.sample!=='supplement'),baseline.combined);
  const samples=each(Object.keys(baseline.samples),s=>each(Object.keys(baseline.samples[s]),b=>
    group(players.filter(p=>p.sample===s&&p.band===b),baseline.samples[s][b])));
  const checks=each(['baseline','primary','symmetric','neither'],k=>each(['cal','general'],s=>
    each(['peer','direct'],name=>screen(each(bands,b=>samples[s][b][k]),name))));
  return {combined,samples,checks};
}
