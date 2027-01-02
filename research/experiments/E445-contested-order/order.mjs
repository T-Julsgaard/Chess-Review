import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {band} from '../E377-broad-tails/metrics.mjs';
import {match} from '../E439-peer-transition/transition.mjs';
import {kept} from '../E440-peer-widths/widths.mjs';

const bands=['below','lower','midLow','midHigh'],eps=1e-12;
const names=['base','blend','all','contested'];
const sum=(a,f)=>a.reduce((s,r)=>s+Number(f(r)),0);
const ratio=(x,n)=>n?x/n:null;
const mean=a=>sum(a,x=>x)/a.length;
export function feature({base,beginner,y},{all,contested}){
  assert(Number.isInteger(y)&&y>0&&y<2500);
  assert(base.length===2&&beginner.length===2);
  assert(base.every(x=>Number.isFinite(x)&&x>=0&&x<=.10+eps));
  assert(beginner.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  assert(all.length>=10&&contested.length<=all.length);
  assert([...all,...contested].every(x=>Number.isFinite(x)&&x>=0&&x<=1));
  const w=Math.min(1,Math.max(0,(1100-y)/100));
  const blend=Math.max(...base.map((v,k)=>(1-w)*v+w*beginner[k]));
  const keep=kept({base,beginner},y,1000,1100);
  assert.equal(keep,blend<=.1+eps);
  // Smaller values always rank earlier for a low flag.
  return {base:Math.max(...base),blend,keep,all:-mean(all),
    contested:contested.length>=5?-mean(contested):null};
}

export function order(rows,k){
  assert(rows.every(r=>Number.isFinite(r[k])));
  const sorted=rows.slice().sort((a,b)=>a[k]-b[k]),blocks=[];
  for(const r of sorted){
    if(!blocks.length||r[k]-blocks.at(-1)[0][k]>eps)blocks.push([]);
    blocks.at(-1).push(r);
  }
  return blocks;
}

export function score(blocks,w,n){
  let wins=0,other=0,clean=0,selected=0,swaps=0,left=n;
  for(const block of blocks){
    let a=0,b=0,changed=0;
    for(const r of block){
      const size=w[r.id];
      if(r.side)b+=size;else a+=size;
      if(!r.keep)changed+=size;
    }
    const m=a+b;
    if(!m)continue;
    wins+=a*(other+.5*b);
    other+=b;clean+=a;
    const take=Math.min(m,left);
    selected+=take*b/m;swaps+=take*changed/m;left-=take;
  }
  assert.equal(left,0);
  return {selected,swaps,auc:ratio(wins,other*clean)};
}

export function reversals(rows,k){
  let improved=0,worse=0,tieChange=0,credit=0,den=0,same=0;
  const c=rows.filter(r=>!r.side);
  for(const r of rows)if(r.side)for(const v of c){
    const sign=f=>Math.abs(v[f]-r[f])<=eps?0:Math.sign(v[f]-r[f]);
    const a=sign('base'),b=sign(k);
    if(a*b<0){if(b>0)improved++;else worse++;}
    if(a!==b&&a*b===0)tieChange++;
    if(r.id===v.id)same++;
    credit+=(b+1)/2;den++;
  }
  return {den,same,improved,worse,tieChange,auc:ratio(credit,den)};
}

const delta=(x,y)=>x===null||y===null?null:x-y;
function draw(rows,groups,w){
  let flags=0,locked=0,eligible=0,fixed=0;
  for(const r of rows)if(r.keep){
    const v=w[r.id];
    flags+=v;fixed+=r.side*v;
    if(r.contested===null)locked+=v*r.side;else eligible+=v;
  }
  const metrics=each(names,key=>{
    const v=score(groups[key],w,eligible);
    return {...v,selected:v.selected+locked};
  });
  const a=metrics.contested;
  assert.equal(metrics.blend.selected,fixed);
  const changes={
    gain:ratio(a.selected-metrics.base.selected,flags),
    vsFixed:ratio(a.selected-fixed,flags),
    filter:ratio(a.selected-metrics.all.selected,flags),
    rank:delta(a.auc,metrics.base.auc),
    vsAllRank:delta(a.auc,metrics.all.auc),
    blendRank:delta(metrics.blend.auc,metrics.base.auc)
  };
  return {flags,eligible,fixed,metrics,changes};
}
export function analyze(rows,size,seed,bootstrap=true){
  const valid=rows.filter(r=>r.contested!==null);
  const groups=each(names,k=>order(valid,k));
  const w=new Uint32Array(size).fill(1);
  const point=draw(rows,groups,w);
  const check=each(names,k=>{
    const rev=reversals(valid,k),m=point.metrics[k];
    const weights=match(valid.map(r=>r[k]),point.eligible);
    let useful=sum(rows,r=>r.contested===null&&r.keep&&r.side);
    for(const [i,r] of valid.entries())useful+=weights[i]*r.side;
    assert(Math.abs(useful-m.selected)<1e-8);
    assert(rev.auc===m.auc);
    return rev;
  });
  const players=new Set(valid.map(r=>r.id)).size;
  const keptPlayers=new Set(valid.filter(r=>r.keep).map(r=>r.id)).size;
  const draws=each(Object.keys(point.changes),()=>[]);
  if(bootstrap&&valid.length)for(let i=0;i<5000;i++){
    w.fill(0);
    for(let j=0;j<size;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      w[Math.floor(seed/2**32*size)]++;
    }
    const {changes}=draw(rows,groups,w);
    for(const k of Object.keys(draws))if(changes[k]!==null)draws[k].push(changes[k]);
  }
  const intervals=each(Object.keys(draws),k=>{
    const a=draws[k].sort((a,b)=>a-b);
    return players>=40&&a.length===5000&&a[124]<a[4874]?[a[124],a[4874]]:null;
  });
  const originalOther=sum(rows,r=>r.side),original=rows.length;
  const balance=2*point.metrics.contested.selected-point.flags-(2*originalOther-original);
  const full=each(['base','blend'],k=>reversals(rows,k));
  return {original,originalOther,valid:valid.length,players,keptPlayers,check,full,
    ...point,intervals,balance};
}

function sample({players,details,profiles},prior,kind,seed){
  assert.equal(players.length*3,details.length);assert.equal(details.length,profiles.length);
  const scope=kind==='supplement'?bands.slice(0,2):bands;
  const entries=players.map((p,i)=>({p,i})).filter(({p})=>kind==='cal'||(p.sample!=='general')===(kind==='supplement'));
  return each(scope,b=>{
    const people=entries.filter(({p})=>band(p.y)===b);
    assert.equal(new Set(people.map(({p})=>p.weight)).size,1);
    return each(['all','exceptional'],k=>{
      const rows=[];
      for(const [id,{p,i}] of people.entries()){
        const pair=pairIndices(p.games.map(g=>g.legacy))[k];
        if(!pair)continue;
        for(const [side,j] of pair.entries()){
          if(p.games[j].legacy.raw!==-1)continue;
          const index=3*i+j;
          rows.push({id,side,...feature(details[index],profiles[index])});
        }
      }
      const result=analyze(rows,people.length,seed++,k==='all');
      const control=prior[b][k];
      assert.equal(control.size,people.length);
      assert.equal(result.flags,control.n);assert.equal(result.fixed,control.fixed);
      assert.equal(result.original,control.original);assert.equal(result.originalOther,control.originalOther);
      const full=score(order(rows,'base'),new Uint32Array(people.length).fill(1),result.flags);
      assert(Math.abs(full.selected-control.control)<1e-8);
      return result;
    });
  });
}

export function screen(s){
  const checks=each(['cal','general'],k=>{
    const x=s[k],r=x.lower.all;
    const safe=b=>{
      const m=x[b].all;
      return m.changes.gain!==null&&m.changes.gain>=-eps&&m.changes.rank!==null&&m.changes.rank>=-eps;
    };
    return {support:r.players>=40&&r.keptPlayers>=20,positive:r.changes.gain>eps,
      precise:!!r.intervals.gain&&r.intervals.gain[0]>eps,rank:r.changes.rank>eps,
      contested:r.changes.filter>eps,intermediate:safe('midLow')&&safe('midHigh'),
      balance:bands.every(b=>x[b].all.balance>=-eps)};
  });
  return {checks,advance:Object.values(checks).every(g=>Object.values(g).every(Boolean))};
}

export function experiment(cal,fit,prior){
  const samples={cal:sample(cal,prior.cal,'cal',445),
    general:sample(fit,prior.general,'general',545),
    supplement:sample(fit,prior.supplement,'supplement',645)};
  return {samples,...screen(samples)};
}
