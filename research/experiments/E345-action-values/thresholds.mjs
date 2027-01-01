import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {unsafe} from '../E325-population-histories/guard.mjs';
import {each,objectives,band,gain,shifts} from './actions.mjs';

export const fold=i=>createHash('sha256').update('E345:'+i).digest().readUInt32BE(0)%5;
export const thresholds=[0,5,10,20,30,40,50,75,100,150,200,250,300,null];
const sum=a=>a.reduce((s,v)=>s+v,0);
const valid=(r,key)=>{
  assert(r.role==='cal'&&r.sample==='general'&&r.weight>=1&&Number.isFinite(r.weight));
  assert(Number.isFinite(r.y)&&r.y>0&&r.y<2500&&[r.B,r.H].every(Number.isFinite));
  const {amount,score}=r[key];
  assert(Number.isFinite(score)&&(amount===0?score===0:shifts.includes(amount)&&score>0));
};
const prefer=(a,b)=>!b||a.under>b.under||a.under===b.under&&
  (a.total>b.total||a.total===b.total&&a.count<b.count);

// One proposal per person. Summaries for the two directions therefore
// add without overlap, even for an abstention on a very high-scoring move.
function profiles(rows,key,sign){
  const pool=rows.filter(r=>Math.sign(r[key].amount)===sign);
  return thresholds.map(threshold=>{
    const gains=Array(6).fill(0);
    let count=0,cuts=0;
    for(const r of pool){
      const {amount,score}=r[key];
      if(threshold===null||score<threshold)continue;
      count++;
      cuts+=Number(unsafe(r.B,r.B+amount,r.y));
      gains[band(r.y)]+=r.weight*gain(r.B,r.B+amount,r.y);
    }
    return {threshold:count?threshold:null,gains,count,cuts};
  });
}

export function search(rows,key){
  assert(objectives.includes(key));
  const totals=Array(6).fill(0),benchmark=[0,0];
  for(const r of rows){
    valid(r,key);
    const k=band(r.y);
    totals[k]+=r.weight;
    if(k<2)benchmark[k]+=r.weight*gain(r.B,r.H,r.y);
  }
  assert(totals.slice(0,5).every(n=>n>0));
  const down=profiles(rows,key,-1),up=profiles(rows,key,1);
  const fresh=()=>({feasible:0,maxFraction:0,rule:null});
  const strict=fresh(),groups=fresh();
  let minCuts=null;
  for(const d of down)for(const u of up){
    const g=d.gains.map((v,k)=>v+u.gains[k]);
    const total=sum(g),under=sum(g.slice(0,5));
    if(g[2]<0||g[3]<0||g[4]<0||under<0||total<0)continue;
    const fraction=Math.min(...benchmark.map((v,k)=>g[k]/Math.max(totals[k],v)));
    const keeps=benchmark.every((v,k)=>g[k]>0&&g[k]>=.5*v);
    if(keeps)minCuts=Math.min(minCuts??Infinity,d.cuts);
    for(const gate of d.cuts?[groups]:[groups,strict]){
      gate.maxFraction=Math.max(gate.maxFraction,fraction);
      if(!keeps)continue;
      gate.feasible++;
      const item={down:d.threshold,up:u.threshold,total,under,count:d.count+u.count,cuts:d.cuts};
      if(prefer(item,gate.rule))gate.rule=item;
    }
  }
  return {strict,groups,minCuts};
}

export function apply(b,{amount,score},rule){
  if(rule===null||!amount)return b;
  const min=amount<0?rule.down:rule.up;
  assert(thresholds.includes(min));
  return min!==null&&score>=min?b+amount:b;
}

export const calibrate=rows=>each(objectives,k=>search(rows,k));
export function project({B,H,shipped,plain,protected:costly},rules){
  assert([B,H,shipped].every(Number.isFinite));
  return {B,H,shipped,plain:B+plain.amount,protected:B+costly.amount,
    plainGroups:apply(B,plain,rules.plain.groups.rule),
    plainStrict:apply(B,plain,rules.plain.strict.rule),
    groups:apply(B,costly,rules.protected.groups.rule),
    primary:apply(B,costly,rules.protected.strict.rule)};
}
export function crossfit(rows){
  const indices=rows.map((_,i)=>fold(i)),parts=[];
  for(let f=0;f<5;f++){
    const train=rows.filter((_,i)=>indices[i]!==f);
    assert(train.length<rows.length);
    parts.push({n:rows.length-train.length,rules:calibrate(train)});
  }
  return {parts,values:rows.map((r,i)=>project(r,parts[indices[i]].rules))};
}
