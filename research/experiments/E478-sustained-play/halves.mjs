import assert from 'node:assert/strict';
import {contextPeers,contextualRating} from '../../../lib/public-scoring.js';
import {qualities} from '../E330-peer-quality/quality.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {match} from '../E439-peer-transition/transition.mjs';
import {attach,views} from '../E475-king-safety/safety.mjs';
import {audit,contrast,percentile,screen} from '../E476-single-game-consensus/consensus.mjs';
import {choose} from '../E477-high-eligibility/eligibility.mjs';

const modes=['moves','peers'],fields=['whole','first','second','minimum'];
const names=['baseline','retained','whole','minimum','strict','minimumControl','strictControl'];
const kinds=['combined','extra'];
const count=(rows,pick)=>rows.filter(pick).length;
const top=p=>p>=.9-1e-12;
const eligible=(g,scope)=>g.type==='split'||scope==='combined'&&g.type==='free';

export function split(input){
  const moves=input.map(([bestExpected,quality])=>({eligible:true,bestExpected,quality}));
  const full=qualities(moves);
  assert(full);
  const a={full,stage:0};
  if(input.length<20)return a;
  const cut=Math.floor(input.length/2),left=moves.slice(0,cut),right=moves.slice(cut);
  const ready=half=>count(half,m=>m.bestExpected>=.10-1e-12&&m.bestExpected<.95)>=5;
  if(!ready(left))return {...a,stage:1};
  if(!ready(right))return {...a,stage:2};
  const first=qualities(left).rms,second=qualities(right).rms;
  return {...a,stage:3,scores:{whole:full.rms,first,second,minimum:Math.min(first,second)}};
}

export function ranks(ref,queries){
  assert(ref.length>=20);
  const model={bandwidth:200,peers:ref.map(g=>({rating:g.rating,weight:1}))};
  const values=each(fields,k=>ref.map(v=>v.scores[k]));
  const sorted=each(fields,k=>values[k].slice().sort((a,b)=>a-b));
  const groups=new Map();
  for(const g of queries){
    if(!groups.has(g.y))groups.set(g.y,[]);
    groups.get(g.y).push(g);
    g.ranks={moves:each(fields,k=>percentile(sorted[k],g.half.scores[k])),peers:null};
  }
  let parity=0;
  for(const [rating,pool] of groups){
    const {normalized,effectiveSides:n,supported}=contextPeers(rating,model);
    if(!supported)continue;
    for(const g of pool){
      g.ranks.peers=each(fields,k=>{
        const q=g.half.scores[k],v=values[k];
        let t=0;
        for(let i=0;i<v.length;i++)if(v[i]<=q)t+=normalized[i]*(v[i]===q?.5:1);
        return (t*n+.5)/(n+1);
      });
    }
    if(parity<fields.length){
      const g=pool[0];
      for(const k of fields){
        const peers=model.peers.map((v,i)=>({...v,quality:values[k][i]}));
        const test=contextualRating(rating,g.half.scores[k],10,{bandwidth:200,peers});
        assert.equal(test.percentile,g.ranks.peers[k]);parity++;
      }
    }
  }
  return {references:ref.length,queries:queries.length,ratings:groups.size,parity,
    supported:count(queries,g=>g.ranks.peers!==null)};
}

function predict(rows,inputs,folds,reference){
  assert.equal(reference.length,30000);assert.equal(inputs.length,reference.length);
  assert.equal(folds.length,inputs.length);
  const data=inputs.map((input,i)=>{
    const h=split(input),{rating}=reference[i];
    assert.deepEqual({rating,...h.full},reference[i]);
    assert(Number.isInteger(folds[i])&&folds[i]>=0&&folds[i]<5);
    return {rating,scores:h.scores,fold:folds[i]};
  });
  const held=Array.from({length:6},()=>[]);
  for(const p of rows)for(const g of p.games){
    g.half=split(g.quality);
    assert.equal(g.n,g.quality.length);
    assert.equal(g.squares,g.half.full.rms);
    if(eligible(g,'combined')&&g.half.scores)held[p.pool].push(g);
  }
  const pools=held.map((query,f)=>ranks(data.filter(d=>d.fold!==f&&d.scores),query));
  assert(pools.every(p=>p.parity===fields.length));
  return pools;
}

export function select(g,m,scope){
  const on=eligible(g,scope),base=choose(g,m,true,scope==='extra');
  const r=on?g.ranks?.[m]:null;
  assert(!base||on);
  return {baseline:base,retained:Number(!!r&&base===1),whole:Number(!!r&&top(r.whole)),
    minimum:Number(!!r&&top(r.minimum)),strict:Number(!!r&&top(r.first)&&top(r.second)),
    minimumControl:0,strictControl:0};
}

export function controls(list,m,scope){
  for(const g of list)g.flags[m][scope]=select(g,m,scope);
  const pool=list.filter(g=>eligible(g,scope)&&g.ranks?.[m]);
  const flags=g=>g.flags[m][scope];
  for(const k of ['minimum','strict']){
    const n=count(pool,g=>flags(g)[k]);
    const v=match(pool.map(g=>-g.ranks[m].whole),n);
    for(const [i,g] of pool.entries())flags(g)[k+'Control']=v[i];
  }
}

function assign(rows){
  const blocks=new Map();
  for(const p of rows){
    const key=[p.sample,p.band,p.pool].join('-');
    if(!blocks.has(key))blocks.set(key,[]);
    for(const g of p.games){
      g.flags=each(modes,()=>({}));
      blocks.get(key).push(g);
    }
  }
  for(const list of blocks.values())for(const m of modes)
    for(const scope of kinds)controls(list,m,scope);
}

export function funnel(games,m,scope){
  const a=games.filter(g=>eligible(g,scope));
  const roll=pool=>({n:pool.length,long:count(pool,g=>g.half.stage>0),
    first:count(pool,g=>g.half.stage>1),second:count(pool,g=>g.half.stage>2),
    ranked:count(pool,g=>!!g.ranks?.[m])});
  return {eligible:roll(a),baseline:roll(a.filter(g=>g.flags[m][scope].baseline))};
}

export function evaluate(rows,games,proofs,baseline,inputs,folds,reference){
  let seed=478;
  const pools=predict(rows,inputs,folds,reference);
  assign(rows);
  const players=attach(rows,games,proofs).map((p,i)=>({...p,games:rows[i].games,
    weight:rows[i].weight,stratum:rows[i].stratum}));
  const cells=each(Object.keys(baseline.cells),key=>{
    const ref=baseline.cells[key],{sample,band}=ref;
    const set=players.filter(p=>p.sample===sample&&p.band===band);
    const pool=set.flatMap(p=>p.games),pairs=set.filter(p=>p.pair);
    const cleaner=pairs.map(p=>p.pair[0]),worse=pairs.map(p=>p.pair[1]);
    const subsets={all:pairs,incomplete:pairs.filter(p=>p.pair.some(g=>g.unsupported)),
      exceptional:pairs.filter(p=>p.exceptional),symmetric:pairs.filter(p=>views.symmetric(p.pair))};
    const methods=each(modes,m=>each(kinds,scope=>{
      const pick=k=>g=>g.flags[m][scope][k];
      const support=each(['pool','cleaner','worse'],k=>funnel({pool,cleaner,worse}[k],m,scope));
      const stats=each(names,k=>{
        const f=pick(k),boot=['minimum','strict'].includes(k);
        const scores=each(Object.keys(subsets),j=>contrast(subsets[j],f,j==='all'&&boot?seed++:undefined));
        return {games:audit(pool,f),...scores};
      });
      const old=ref.methods[m].solo[scope];
      assert.deepEqual(stats.baseline.games,old.games);
      for(const k of Object.keys(subsets))for(const field of ['n','cleaner','worse','delta'])
        assert.equal(stats.baseline[k][field],old[k][field]);
      assert.equal(stats.retained.games.n,support.pool.baseline.ranked);
      const shifts=each(['minimum','strict'],k=>{
        const f=pick(k);
        assert(Math.abs(stats[k].games.n-stats[k+'Control'].games.n)<1e-8);
        return each(['baseline','whole',k+'Control'],other=>{
          const before=pick(other),diff=g=>f(g)-before(g);
          const {n,delta,ci}=contrast(pairs,diff,seed++);
          const gained=audit(pool,g=>Math.max(0,diff(g))),lost=audit(pool,g=>Math.max(0,-diff(g)));
          assert(Math.abs(gained.n-lost.n-stats[k].games.n+stats[other].games.n)<1e-8);
          if(n)assert(Math.abs(delta-(stats[k].all.delta-stats[other].all.delta))<1e-9);
          return {n,delta,ci,gained,lost};
        });
      });
      return {support,stats,shifts};
    }));
    return {sample,band,methods};
  });
  const gates=each(modes,m=>each(['minimum','strict'],k=>each(kinds,scope=>{
    const result=Object.values(cells).map(c=>({sample:c.sample,band:c.band,
      ...c.methods[m][scope].stats[k],change:c.methods[m][scope].shifts[k]}));
    const base=screen(result);
    const keep=result.filter(c=>c.sample!=='supplement'&&c.band!=='below');
    assert.equal(keep.length,6);
    const retain=keep.every(c=>c.change.baseline.delta>=-1e-12);
    const volume=keep.every(c=>c.change[k+'Control'].delta>=-1e-12);
    return {...base,retain,volume,pass:base.pass&&retain&&volume};
  })));
  return {pools,cells,gates};
}
