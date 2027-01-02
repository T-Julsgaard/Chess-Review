import assert from 'node:assert/strict';
import {qualities} from '../E330-peer-quality/quality.mjs';
import {each,flag} from '../E371-comparable-loss/loss.mjs';
import {band} from '../E377-broad-tails/metrics.mjs';
import {match} from '../E439-peer-transition/transition.mjs';
import {attach,status,views} from '../E475-king-safety/safety.mjs';

const modes=['moves','peers'];
const sum=(list,f)=>list.reduce((s,v)=>s+Number(f(v)),0);
const top=p=>p!==null&&p>=.9-1e-12;
export function join(rows,k,role,players,details){
  assert.equal(details.length,players.length*3);
  for(const [i,p] of players.entries()){
    if(p.y>=1800)continue;
    const r=rows[k++],sample=role==='cal'?'cal':p.sample==='general'?'general':'supplement';
    assert.equal(r.pool,sample==='general'?p.fold:5);
    assert.equal(r.sample,sample);assert.equal(r.band,band(p.y));
    assert(Number.isFinite(p.weight)&&p.weight>=1);
    r.weight=p.weight;r.stratum=p.stratum;
    assert.equal(p.games.length,3);
    for(const [t,{legacy:l}] of p.games.entries()){
      const {y,base}=details[3*i+t],g=r.games[t];
      assert.equal(y,g.y);assert.equal(p.y,g.start);
      assert.deepEqual(l.tactics,g.tactics);assert.equal(l.tactics.n,g.n);
      assert.equal(base.length,2);
      const veto=l.severe||l.lostMate;
      assert.equal(flag(base,veto),l.raw);
      assert.equal(g.unsupported,l.raw===null);
      g.old=l.raw;g.eligible=l.raw===0&&!veto;
      g.vote=base.some(top);
    }
  }
  return k;
}

export function percentile(values,x){
  assert(values.length&&Number.isFinite(x));
  function bound(right){
    let a=0,b=values.length;
    while(a<b){
      const m=(a+b)>>>1;
      if(values[m]<x||right&&values[m]===x)a=m+1;
      else b=m;
    }
    return a;
  }
  return (bound(false)+bound(true)+1)/(2*(values.length+1));
}

export function mark(g,p){
  assert(p===null||Number.isFinite(p)&&p>=0&&p<=1);
  const solo=Number(g.eligible&&top(p));
  return {p,solo,add:solo*Number(g.vote),same:0};
}

export function balance(games,k){
  const pool=games.filter(g=>g.eligible&&g.signal[k].p!==null);
  const control=match(pool.map(g=>-g.signal[k].p),sum(pool,g=>g.signal[k].add));
  for(const [i,g] of pool.entries())g.signal[k].same=control[i];
}

function predict(rows,inputs,folds){
  assert.equal(folds.length,30000);assert.equal(inputs.length,folds.length);
  const values=inputs.map(a=>qualities(a.map(([bestExpected,quality])=>
    ({eligible:true,bestExpected,quality}))).rms);
  const refs=Array.from({length:6},(_,f)=>values.filter((_,i)=>folds[i]!==f).sort((a,b)=>a-b));
  assert.equal(refs[5].length,30000);
  for(const ref of refs.slice(0,5))assert(ref.length>0&&ref.length<30000);
  const sets=new Map();
  for(const r of rows){
    const key=r.sample+'-'+r.band;
    if(!sets.has(key))sets.set(key,[]);
    for(const g of r.games){
      assert.equal(g.quality.length,g.n);
      g.signal={moves:mark(g,percentile(refs[r.pool],g.squares)),
        peers:mark(g,g.rms?.percentile??null)};
      sets.get(key).push(g);
    }
  }
  for(const games of sets.values())for(const k of modes)balance(games,k);
}

export function audit(games,pick){
  const count=f=>sum(games,g=>pick(g)*Number(f(g)));
  return {n:sum(games,pick),offer:count(g=>g.status==='offer'),
    taken:count(g=>g.taken),unknown:count(g=>g.unproved),proved:count(g=>g.allProved),
    realized:count(g=>g.risk.realized>0),adverse:count(g=>g.risk.adverse>0),
    clean:count(g=>g.risk.n>=20&&g.risk.adverse===0&&['none','proved'].includes(g.status))};
}

// One observation per player, with the original sampling stratum and mass.
export function contrast(rows,pick,seed){
  const n=rows.length;
  const a=rows.map(({pair:[x,y],weight,stratum})=>({x:pick(x),y:pick(y),weight,stratum}));
  const cleaner=sum(a,t=>t.x),worse=sum(a,t=>t.y),both=a.every(t=>Number.isInteger(t.x)&&Number.isInteger(t.y))?sum(a,t=>t.x*t.y):null;
  const w=sum(a,t=>t.weight),net=sum(a,t=>t.weight*(t.x-t.y));
  const result={n,cleaner,worse,both,delta:n?net/w:null,halfCreditChange:n?net/(2*w):null,
    effective:n?w*w/sum(a,t=>t.weight**2):0};
  if(seed===undefined||!n)return result;
  const blocks=new Map();
  for(const t of a){
    if(!blocks.has(t.stratum))blocks.set(t.stratum,{weight:t.weight,d:[]});
    const b=blocks.get(t.stratum);
    assert.equal(t.weight,b.weight);b.d.push(t.x-t.y);
  }
  const active=[...blocks.values()].filter(b=>b.d.some(Boolean));
  const samples=Array.from({length:5000},()=>{
    let value=0;
    for(const {weight,d} of active){
      for(let i=0;i<d.length;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        value+=weight*d[Math.floor(seed/2**32*d.length)];
      }
    }
    return value/w;
  }).sort((a,b)=>a-b);
  return {...result,ci:[samples[124],samples[4875]]};
}

export function screen(cells){
  const valid=x=>x.n>0&&x.delta>=0;
  const gates={lower:['general','cal'].every(s=>(cells.find(c=>c.sample===s&&c.band==='lower')?.all.ci?.[0]??0)>0),
    protect:cells.every(c=>[c.all,c.incomplete,c.exceptional,c.symmetric].every(valid)),
    direction:cells.every(c=>!c.exceptional.worse),
    safety:cells.every(c=>!c.games.offer&&!c.games.unknown&&!c.games.realized)};
  return {...gates,pass:Object.values(gates).every(Boolean)};
}

export function evaluate(rows,games,proofs,inputs,folds){
  predict(rows,inputs,folds);
  const a=rows.flatMap(p=>p.games);
  let i=0,j=0;
  for(const d of games){
    const claims=proofs.slice(j,j+d.corrected.missed);
    j+=claims.length;
    if(d.yBand>=4)continue;
    const g=a[i++];
    g.status=status(d,claims);
    g.unproved=claims.some(v=>!v.depth);
    g.allProved=claims.length>0&&!g.unproved;
    g.risk=d.corrected;
    g.taken=d.incidents.some(e=>e.reply==='mated');
    if(g.taken)assert.equal(g.status,'offer');
    if(g.old!==0||!g.eligible)for(const m of modes){
      const v=g.signal[m];
      assert(!v.add&&!v.solo&&!v.same);
    }
  }
  assert.equal(i,a.length);assert.equal(j,proofs.length);
  const paired=attach(rows,games,proofs).map((p,i)=>({...p,
    games:rows[i].games,weight:rows[i].weight,stratum:rows[i].stratum}));
  const labels=[...new Set(paired.map(p=>p.sample+'-'+p.band))].sort();
  let seed=476;
  const cells=each(labels,key=>{
    const [sample,band]=key.split('-');
    const set=paired.filter(p=>p.sample===sample&&p.band===band);
    const pool=set.flatMap(p=>p.games),pairs=set.filter(p=>p.pair);
    const subsets={all:pairs,incomplete:pairs.filter(p=>p.pair.some(g=>g.unsupported)),
      exceptional:pairs.filter(p=>p.exceptional),symmetric:pairs.filter(p=>views.symmetric(p.pair))};
    const output=(pick,bootstrap=false)=>({games:audit(pool,pick),...each(Object.keys(subsets),k=>
      contrast(subsets[k],pick,bootstrap&&k==='all'?seed++:undefined))});
    const old=g=>Number(g.old===1);
    const original=output(old);
    const results=each(modes,m=>{
      const add=g=>g.signal[m].add;
      const union=g=>old(g)+add(g);
      const out={add:output(add,true),union:output(union),same:output(g=>g.signal[m].same),
        solo:output(g=>g.signal[m].solo,true)};
      assert.equal(out.union.games.n,original.games.n+out.add.games.n);
      assert(Math.abs(out.add.games.n-out.same.games.n)<1e-8);
      for(const k of Object.keys(subsets))if(subsets[k].length)
        assert(Math.abs(out.union[k].delta-original[k].delta-out.add[k].delta)<1e-10);
      return out;
    });
    return {sample,band,players:set.length,original,eligible:sum(pool,g=>g.eligible),
      unsupported:sum(pool,g=>g.old===null),low:sum(pool,g=>g.old===-1),...results};
  });
  const gates=each(modes,m=>each(['add','solo'],k=>screen(Object.values(cells).map(c=>
    ({sample:c.sample,band:c.band,...c[m][k]})))));
  return {gates,cells};
}
