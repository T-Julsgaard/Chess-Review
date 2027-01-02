import assert from 'node:assert/strict';
import {qualities} from '../E330-peer-quality/quality.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {match} from '../E439-peer-transition/transition.mjs';
import {attach,views} from '../E475-king-safety/safety.mjs';
import {audit,contrast,screen} from '../E476-single-game-consensus/consensus.mjs';
import {ranks} from '../E478-sustained-play/halves.mjs';

const modes=['moves','peers'],scopes=['combined','extra'],rules=['chrono','balanced'];
const count=(rows,pick)=>rows.filter(pick).length;
const on=(g,scope)=>g.type==='split'||scope==='combined'&&g.type==='free';

export function cut(input){
  const n=input.length;
  if(n<20)return null;
  const prefix=[0];
  for(const [v] of input)prefix.push(prefix.at(-1)+Number(v>=.1-1e-12&&v<.95));
  let best=null,loss=Infinity;
  for(let i=10;i<=n-10;i++){
    const a=prefix[i],b=prefix[n]-a;
    if(a<5||b<5)continue;
    const cost=Math.abs(a-b)*(n+1)+Math.abs(2*i-n);
    if(cost<loss){loss=cost;best=i;}
  }
  return best;
}

export function divided(input,whole){
  const i=cut(input);
  if(i===null)return null;
  const quality=a=>qualities(a.map(([bestExpected,quality])=>({eligible:true,bestExpected,quality}))).rms;
  const first=quality(input.slice(0,i)),second=quality(input.slice(i));
  return {i,scores:{first,second,minimum:Math.min(first,second),whole}};
}

function predict(rows,inputs,folds,reference){
  const refs=[];
  for(const [j,input] of inputs.entries()){
    const {rating,rms}=reference[j],h=divided(input,rms);
    if(h)refs.push({rating,fold:folds[j],scores:h.scores});
  }
  const queries=Array.from({length:6},()=>[]);
  for(const p of rows)for(const g of p.games){
    if(!on(g,'combined'))continue;
    const h=divided(g.quality,g.squares);
    if(g.half.stage===3)assert(h);
    if(h)queries[p.pool].push({y:g.y,half:h,g});
  }
  const pools=queries.map((a,f)=>ranks(refs.filter(v=>v.fold!==f),a));
  assert(pools.every(o=>o.parity===4));
  for(const a of queries)for(const t of a){
    t.g.balanced=t.ranks;
    t.g.shifted=t.half.i!==Math.floor(t.g.n/2);
  }
  return pools;
}

export function route(g,m,scope){
  if(!on(g,scope))return {baseline:0,group:'outside'};
  const a=g.ranks?.[m]?.minimum,b=g.balanced?.[m]?.minimum;
  const baseline=g.flags[m][scope].baseline;
  const group=a==null?(b==null?'neither':'new'):(b==null?'lost':'both');
  const flag=p=>p==null?baseline:Number(p>=.9-1e-12);
  const c=flag(a),d=flag(b);
  if(a!=null)assert.equal(c,g.flags[m][scope].minimum);
  return {baseline,group,chrono:c,balanced:d,chronoControl:c,balancedControl:d,
    common:group==='both'?baseline:0,chronoCommon:0,balancedCommon:0};
}

export function assignBlock(list,m,scope){
  const get=g=>g.switches[m][scope];
  for(const g of list)g.switches[m][scope]=route(g,m,scope);
  const ranks={chrono:g=>g.ranks?.[m]?.minimum,balanced:g=>g.balanced?.[m]?.minimum};
  for(const k of rules){
    const pool=list.filter(g=>on(g,scope)&&ranks[k](g)!=null);
    assert(pool.every(g=>Number.isFinite(g.signal[m].p)));
    const control=match(pool.map(g=>-g.signal[m].p),count(pool,g=>get(g)[k]));
    for(const [i,g] of pool.entries())get(g)[k+'Control']=control[i];
    const common=pool.filter(g=>get(g).group==='both');
    const order=match(common.map(g=>-ranks[k](g)),count(common,g=>get(g).baseline));
    for(const [i,g] of common.entries())get(g)[k+'Common']=order[i];
  }
}

function assign(rows){
  const groups=new Map();
  for(const p of rows){
    const key=[p.sample,p.band,p.pool].join('-');
    if(!groups.has(key))groups.set(key,[]);
    for(const g of p.games){
      g.switches=each(modes,()=>({}));
      groups.get(key).push(g);
    }
  }
  for(const list of groups.values())for(const m of modes)
    for(const scope of scopes)assignBlock(list,m,scope);
}

export function breakdown(pool,pairs,get,pick){
  const parts=each(['both','new','neither','lost'],key=>{
    const group=pool.filter(g=>get(g).group===key);
    const info=each(['baseline',...rules],k=>{
      const f=g=>Number(get(g).group===key)*pick(k)(g);
      return {flags:count(group,pick(k)),cleaner:count(pairs,t=>f(t.pair[0])),worse:count(pairs,t=>f(t.pair[1]))};
    });
    return {n:group.length,shifted:count(group,g=>g.shifted),...info};
  });
  for(const k of ['baseline',...rules]){
    const total=field=>Object.values(parts).reduce((s,t)=>s+t[k][field],0);
    assert.equal(total('flags'),count(pool,pick(k)));
    assert.equal(total('cleaner'),count(pairs,t=>pick(k)(t.pair[0])));
    assert.equal(total('worse'),count(pairs,t=>pick(k)(t.pair[1])));
  }
  return parts;
}

export function difference(pairs,after,before,seed){
  const diff=g=>after(g)-before(g);
  const {n,delta,ci}=contrast(pairs,diff,seed);
  const score=t=>diff(t.pair[0])-diff(t.pair[1]);
  return {n,delta,ci,improved:count(pairs,t=>score(t)>1e-12),worsened:count(pairs,t=>score(t)<-1e-12)};
}

export function evaluate(rows,games,proofs,baseline,inputs,folds,reference){
  const pools=predict(rows,inputs,folds,reference);
  assign(rows);
  let seed=479;
  const players=attach(rows,games,proofs).map((p,i)=>({...p,games:rows[i].games,
    weight:rows[i].weight,stratum:rows[i].stratum}));
  const cells=each(Object.keys(baseline.cells),key=>{
    const ref=baseline.cells[key],{sample,band}=ref;
    const set=players.filter(p=>p.sample===sample&&p.band===band);
    const pool=set.flatMap(p=>p.games),pairs=set.filter(p=>p.pair);
    const subsets={all:pairs,incomplete:pairs.filter(p=>p.pair.some(g=>g.unsupported)),
      exceptional:pairs.filter(p=>p.exceptional),symmetric:pairs.filter(p=>views.symmetric(p.pair))};
    const methods=each(modes,m=>each(scopes,scope=>{
      const get=g=>g.switches[m][scope];
      const pick=k=>g=>get(g)[k]??0;
      const before=pick('baseline'),old=ref.methods[m][scope].stats.baseline;
      assert.deepEqual(audit(pool,before),old.games);
      const parts=breakdown(pool,pairs,get,pick);
      const outcomes=each(rules,k=>{
        const f=pick(k),control=pick(k+'Control'),same=pick(k+'Common');
        const gained=g=>Number(f(g)>before(g)),lost=g=>Number(f(g)<before(g));
        const score=(fn,boot)=>({games:audit(pool,fn),
          ...each(Object.keys(subsets),j=>contrast(subsets[j],fn,boot&&j==='all'?seed++:undefined))});
        const added=score(f,true),matched=score(control,false),common=pick('common');
        assert(Math.abs(added.games.n-matched.games.n)<1e-8);
        const changed={gained:audit(pool,gained),lost:audit(pool,lost),
          onCleaner:count(pairs,t=>gained(t.pair[0])),onWorse:count(pairs,t=>gained(t.pair[1])),
          lostCleaner:count(pairs,t=>lost(t.pair[0])),lostWorse:count(pairs,t=>lost(t.pair[1])),
          wrong:count(subsets.exceptional,t=>gained(t.pair[1]))};
        assert.equal(added.games.n,old.games.n+changed.gained.n-changed.lost.n);
        const shared={before:audit(pool,common),after:audit(pool,same),delta:difference(pairs,same,common,seed++),
          base:contrast(pairs,common),candidate:contrast(pairs,same)};
        assert(Math.abs(shared.before.n-shared.after.n)<1e-8);
        return {added,matched,changed,shared,vsOriginal:difference(pairs,f,before,seed++),
          vsMatched:difference(pairs,f,control,seed++),exceptional:difference(subsets.exceptional,f,before)};
      });
      return {parts,baseline:{games:old.games,all:old.all,exceptional:old.exceptional},...outcomes};
    }));
    return {sample,band,methods};
  });
  const gates=each(modes,m=>each(scopes,s=>each(rules,k=>{
    const group=Object.values(cells).map(c=>({sample:c.sample,band:c.band,...c.methods[m][s][k]}));
    const base=screen(group.map(c=>({sample:c.sample,band:c.band,...c.added})));
    const targets=group.filter(c=>c.sample!=='supplement'&&c.band!=='below');
    assert.equal(targets.length,6);
    const retain=targets.every(c=>c.vsOriginal.delta>=-1e-12);
    const volume=targets.every(c=>c.vsMatched.delta>=-1e-12);
    const exceptional=group.every(c=>c.exceptional.delta>=-1e-12);
    const changes=group.every(({changed:{gained,wrong}})=>!wrong&&!gained.realized&&!gained.offer&&!gained.unknown);
    return {...base,retain,volume,exceptional,changes,pass:base.pass&&retain&&volume&&exceptional&&changes};
  })));
  return {pools,cells,gates};
}
