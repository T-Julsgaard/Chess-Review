import assert from 'node:assert/strict';
import {hash} from '../E281-paired-accuracy/panel.mjs';

export const each=(keys,f)=>Object.fromEntries(keys.map(k=>[k,f(k)]));
export const bands=['below','lower','midLow','midHigh','upper','high'];
export const groups={...each(bands,k=>[k]),general:bands,under2000:bands.slice(0,5),upperAll:bands.slice(4)};
const band=y=>bands[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
export const near=(a,b)=>assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-8);
const average=a=>a.reduce((s,x)=>s+x,0)/a.length;

export function profile(values){
  const n=values.length,sorted=[...values].sort((a,b)=>a-b);
  const mean=average(sorted);
  assert(n&&values.every(Number.isFinite));
  let tiedPlayers=0,tiedPairs=0;
  for(let i=0;i<n;){
    let j=i+1;
    while(j<n&&sorted[j]===sorted[i])j++;
    if(j-i>1){
      tiedPlayers+=j-i;
      tiedPairs+=(j-i)*(j-i-1)/2;
    }
    i=j;
  }
  return {n,tiedPlayers,tiedPairs,mean,sd:Math.sqrt(average(sorted.map(x=>(x-mean)**2))),
    deciles:Array.from({length:9},(_,i)=>sorted[Math.ceil(n*(i+1)/10)-1])};
}

export function byFold(folds){
  const groups=[];
  for(const [i,f] of folds.entries()){
    assert(Number.isInteger(f)&&f>=0&&f<5);
    (groups[f]??=[]).push(i);
  }
  assert(groups.length&&Array.from(groups).every(g=>g?.length));
  return groups;
}

// Accept only ordinal-aligned numerical forecasts. Neither true labels,
// rating bands nor player identifiers are used to sort or break ties.
export function exchange(C,R,folds){
  assert(C.length===R.length&&C.length===folds.length);
  assert(C.every(Number.isFinite)&&R.every(Number.isFinite));
  const O=Array(C.length),S=Array(C.length);
  const keys=Array.from(C,(_,i)=>hash('E386:'+i));
  const tie=(i,j)=>keys[i]<keys[j]?-1:keys[i]>keys[j]?1:i-j;
  const profiles=byFold(folds).map(ids=>{
    const rank=x=>ids.slice().sort((i,j)=>x[i]-x[j]||tie(i,j));
    const a=rank(C),b=rank(R);
    for(let i=0;i<ids.length;i++){
      O[b[i]]=C[a[i]];
      S[a[i]]=R[b[i]];
    }
    assert.deepEqual(rank(O).map(i=>O[i]),a.map(i=>C[i]));
    assert.deepEqual(rank(S).map(i=>S[i]),b.map(i=>R[i]));
    return {C:profile(a.map(i=>C[i])),R:profile(b.map(i=>R[i]))};
  });
  return {C,R,O,S,spread:{folds:profiles,C:profile(C),R:profile(R)}};
}

export const metrics=['total','order','distribution','dominance','orderFirst','orderSecond',
  'distributionFirst','distributionSecond'];

export function contribution({C,R,O,S},y,i){
  const c=Math.abs(C[i]-y),r=Math.abs(R[i]-y),o=Math.abs(O[i]-y),s=Math.abs(S[i]-y);
  const total=c-r,orderFirst=c-o,orderSecond=s-r,distributionFirst=c-s,distributionSecond=o-r;
  const order=(orderFirst+orderSecond)/2,distribution=(distributionFirst+distributionSecond)/2;
  near(total,order+distribution);
  return {total,order,distribution,dominance:distribution-order,orderFirst,orderSecond,
    distributionFirst,distributionSecond};
}

// Same player draws, band order and percentile endpoints as E322. Three
// independent sums suffice. Derive the remaining terms within each draw.
// Hold the realized swaps fixed when resampling player-level losses.
export function paired(values,targets,reps=5000){
  assert(Number.isSafeInteger(reps)&&reps>=40);
  assert(targets.length&&targets.length===values.C.length);
  const columns=['total','orderFirst','orderSecond'];
  const strata=each(bands,()=>({terms:[],draws:each(columns,()=>new Float64Array(reps))}));
  for(const [i,y] of targets.entries()){
    assert(Number.isInteger(y)&&y>0&&y<2500);
    strata[band(y)].terms.push(contribution(values,y,i));
  }
  let state=322;
  for(const {terms,draws} of Object.values(strata)){
    const n=terms.length;
    if(n<2)continue;
    for(let i=0;i<reps;i++){
      let total=0,o1=0,o2=0;
      for(let j=0;j<n;j++){
        state=(Math.imul(state,1664525)+1013904223)>>>0;
        const x=terms[Math.floor(state/4294967296*n)];
        total+=x.total;o1+=x.orderFirst;o2+=x.orderSecond;
      }
      draws.total[i]=total;draws.orderFirst[i]=o1;draws.orderSecond[i]=o2;
    }
  }
  return each(Object.keys(groups),group=>{
    const cells=groups[group].map(k=>strata[k]).filter(c=>c.terms.length);
    const n=cells.reduce((s,c)=>s+c.terms.length,0);
    if(!n)return {n,supported:false};
    const estimable=cells.every(c=>c.terms.length>=2);
    const sum=(k,i)=>cells.reduce((s,c)=>s+c.draws[k][i],0);
    const draws=each(metrics,()=>new Float64Array(reps));
    for(let i=0;i<reps;i++){
      const total=draws.total[i]=sum('total',i);
      const a=draws.orderFirst[i]=sum('orderFirst',i),b=draws.orderSecond[i]=sum('orderSecond',i);
      draws.distributionFirst[i]=total-b;
      draws.distributionSecond[i]=total-a;
      const order=draws.order[i]=(a+b)/2;
      const distribution=draws.distribution[i]=total-order;
      draws.dominance[i]=distribution-order;
    }
    const tail=Math.floor(reps*.025);
    const scores=each(metrics,k=>{
      const mean=cells.reduce((s,c)=>s+c.terms.reduce((t,v)=>t+v[k],0),0)/n;
      const sorted=draws[k].sort();
      return {mean,lower:estimable?sorted[tail]/n:null,upper:estimable?sorted[reps-1-tail]/n:null};
    });
    near(scores.order.mean+scores.distribution.mean,scores.total.mean);
    const signChange=['order','distribution'].filter(k=>scores[k+'First'].mean*scores[k+'Second'].mean<0);
    return {n,supported:n>=50&&estimable,signChange,...scores};
  });
}

export function attribution({supported,total,distribution,order,dominance}){
  if(!supported||!(total.lower>0))return 'unresolved';
  if(distribution.lower>0&&dominance.lower>0)return 'distribution';
  if(order.lower>0&&dominance.upper<0)return 'order';
  return 'unresolved';
}
