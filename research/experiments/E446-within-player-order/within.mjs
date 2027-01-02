import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {band} from '../E377-broad-tails/metrics.mjs';
import {kept} from '../E440-peer-widths/widths.mjs';

const eps=1e-12,bands=['below','lower','midLow','midHigh'];
const count=(rows,f)=>rows.reduce((s,r)=>s+Number(f(r)),0);
const names=['base','fixed','updated','average','averageFixed'];
const difference=(a,b)=>Math.abs(a-b)<=eps?0:Math.sign(a-b);
const avg=a=>(a[0]+a[1])/2;
const value=(a,n)=>n?a/n:null;

export function blend({base,beginner},y){
  const w=Math.min(1,Math.max(0,(1100-y)/100));
  return base.map((v,i)=>(1-w)*v+w*beginner[i]);
}

export function scores(extra,first,raw){
  const {base,beginner,y}=extra;
  assert.equal(base.length,2);assert.equal(beginner.length,2);
  assert.equal(base.includes(null),raw===null);
  assert.equal(base.includes(null),beginner.includes(null));
  if(raw===null)return null;
  assert([...base,...beginner].every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  assert.equal(Math.max(...base)<=.1+eps,raw===-1);
  const fixed=blend(extra,first),updated=blend(extra,y);
  if(raw===-1)assert.equal(Math.max(...updated)<=.1+eps,kept(extra,y,1000,1100));
  return {base:Math.max(...base),fixed:Math.max(...fixed),updated:Math.max(...updated),
    average:avg(base),averageFixed:avg(fixed),scales:base};
}

export function judge(a,b){
  if(!a||!b)return null;
  const order=each(names,k=>difference(a[k],b[k]));
  const signs=a.scales.map((x,i)=>difference(x,b.scales[i]));
  const disagree=signs[0]*signs[1]===-1;
  return {order,disagree,flat:signs.includes(0)};
}

export function history(games,extras,first){
  const pair=pairIndices(games.map(g=>g.legacy));
  if(!pair.all)return null;
  const [a,b]=pair.all;
  const score=i=>scores(extras[i],first,games[i].legacy.raw);
  const low=i=>games[i].legacy.raw===-1;
  const present=pair.exceptional!==null;
  if(present)assert.deepEqual(pair.exceptional,pair.all);
  return {exceptional:present,same:pair.same!==null,lows:Number(low(a))+Number(low(b)),
    clean:low(a),other:low(b),result:judge(score(a),score(b))};
}

export function movement(rows,from,to){
  const groups=each(['win','loss','tieGain','tieLoss','equal'],()=>0);
  let discordant=0,flat=0;
  for(const {order,disagree,flat:tie} of rows){
    const a=order[from],b=order[to];
    if(a===b)groups.equal++;
    else{
      if(disagree)discordant++;
      if(tie)flat++;
      const key=a*b===-1?(a<b?'win':'loss'):(a<b?'tieGain':'tieLoss');
      groups[key]++;
    }
  }
  const changed=rows.length-groups.equal;
  const sum=groups.win-groups.loss+.5*(groups.tieGain-groups.tieLoss);
  return {...groups,changed,discordant,flat,sum,rate:value(sum,rows.length)};
}

const methods={fixed:['base','fixed'],updated:['base','updated'],drift:['fixed','updated'],
  average:['base','average'],averageFixed:['base','averageFixed']};
export function summary(items,seed){
  const rows=items.map(x=>x.result).filter(Boolean);
  const n=rows.length;
  const credit=each(names,k=>count(rows,r=>(r.order[k]+1)/2));
  const effect=each(Object.keys(methods),k=>{
    const [a,b]=methods[k],v=movement(rows,a,b);
    assert.equal(v.sum,credit[b]-credit[a]);
    return {...v,ci:null};
  });
  assert.equal(effect.updated.sum,effect.fixed.sum+effect.drift.sum);
  if(seed!==null&&n>=40){
    const draws=each(Object.keys(methods),()=>new Float64Array(5000));
    const data=rows.map(({order:r})=>[r.fixed-r.base,r.updated-r.base,r.updated-r.fixed,
      r.average-r.base,r.averageFixed-r.base]);
    const arrays=Object.values(draws);
    for(let i=0;i<5000;i++){
      const totals=[0,0,0,0,0];
      for(let j=0;j<n;j++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const r=data[Math.floor(seed/2**32*n)];
        for(let l=0;l<5;l++)totals[l]+=r[l];
      }
      for(let l=0;l<5;l++)arrays[l][i]=totals[l]/(2*n);
    }
    for(const k of Object.keys(draws)){
      const a=draws[k].sort();
      if(a[124]<a[4874])effect[k].ci=[a[124],a[4874]];
    }
  }
  return {pairs:items.length,n,disagree:count(rows,r=>r.disagree),
    credit,rate:each(names,k=>value(credit[k],n)),effect};
}

function audit({players,details},prior,reference,kind,seed){
  assert.equal(players.length*3,details.length);
  const scope=kind==='supplement'?bands.slice(0,2):bands;
  const input=players.map((p,i)=>({p,i})).filter(({p})=>kind==='cal'||(p.sample!=='general')===(kind==='supplement'));
  return each(scope,b=>{
    const candidates=input.filter(({p})=>band(p.y)===b);
    assert.equal(new Set(candidates.map(({p})=>p.weight)).size,1);
    const pairs=candidates.map(({p,i})=>history(p.games,details.slice(3*i,3*i+3),p.y)).filter(Boolean);
    const exceptional=pairs.filter(r=>r.exceptional);
    for(const [k,part] of [['all',pairs],['exceptional',exceptional]]){
      const old=prior[b][k];
      const m=kind==='cal'?reference[b][k]:reference[b].cases[k];
      assert.equal(part.length,kind==='cal'?m.pairs:m.clean.pairs);
      assert.equal(count(part,r=>r.lows),old.original);
      assert.equal(count(part,r=>r.other),old.originalOther);
      assert.equal(count(part,r=>r.lows===2),old.full.base.same);
    }
    const group={all:pairs,exceptional,low:pairs.filter(r=>r.lows),
      both:pairs.filter(r=>r.lows===2),same:pairs.filter(r=>r.same)};
    return each(Object.keys(group),k=>summary(group[k],['all','low'].includes(k)?seed++:null));
  });
}
export function screen(samples){
  const checks=each(['cal','general'],k=>{
    const s=samples[k],m=s.lower.all,v=m.effect.updated;
    const ok=r=>r.n>0&&r.effect.updated.sum>=0;
    return {support:m.n>=40&&v.changed>=20,positive:v.sum>0,precise:!!v.ci&&v.ci[0]>0,
      low:s.lower.low.effect.updated.sum>0,beginner:ok(s.below.all),
      intermediate:['midLow','midHigh'].every(b=>ok(s[b].all)&&ok(s[b].low))};
  });
  return {checks,advance:Object.values(checks).every(c=>Object.values(c).every(Boolean))};
}
export function within(cal,fit,prior,control,refs){
  const samples={cal:audit(cal,prior.cal,control,'cal',446),
    general:audit(fit,prior.general,refs.general.outcomes,'general',546),
    supplement:audit(fit,prior.supplement,refs.supplement.outcomes,'supplement',646)};
  return {samples,...screen(samples)};
}
