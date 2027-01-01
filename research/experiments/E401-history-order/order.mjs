import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,each,exchange,groups,near,paired} from '../E386-order-scale/order.mjs';
import {project} from '../E400-rating-drift/drift.mjs';

const band=y=>bands[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const beginners=bands.slice(0,2);
const middle=bands.slice(2,4);
const error=(p,y)=>Math.abs(p-y);
const sum=(values,f)=>values.reduce((s,v,i)=>s+f(v,i),0);
const column=(rows,k)=>rows.map(r=>r[k]);
const credit=(a,b)=>a<b?1:a===b?.5:0;

// Pool tied scores across both groups. Twice the numerator gives
// integer counts even in bootstrap samples with repeated players.
export function aucKernel(rows,key,n){
  const indices=rows.map((_,i)=>i).sort((a,b)=>rows[a][key]-rows[b][key]);
  const start=indices.map((v,i)=>!i||rows[v][key]!==rows[indices[i-1]][key]);
  return weights=>{
    let before=0,left=0,right=0,twice=0;
    for(let i=0;i<indices.length;i++){
      if(start[i]){
        twice+=(2*before+left)*right;
        before+=left;left=right=0;
      }
      const j=indices[i];
      if(j<n)left+=weights[j];else right+=weights[j];
    }
    return (twice+(2*before+left)*right)/(2*n*(rows.length-n));
  };
}
export function contrast(a,b,reps=5000){
  const n=a.length,m=b.length,rows=a.concat(b);
  assert(n>0&&m>0&&Number.isInteger(reps)&&reps>=40);
  const w=new Uint32Array(n+m).fill(1);
  const B=aucKernel(rows,'B',n),H=aucKernel(rows,'H',n);
  const base=B(w),history=H(w);
  const literal=k=>sum(a,x=>sum(b,y=>credit(x[k],y[k])))/(n*m);
  near(literal('B'),base);near(literal('H'),history);
  let seed=401;
  function sample(offset,len){
    for(let i=0;i<len;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      w[offset+Math.floor(seed/4294967296*len)]++;
    }
  }
  const deltas=new Float64Array(reps);
  for(let i=0;i<reps;i++){
    w.fill(0);sample(0,n);sample(n,m);
    deltas[i]=H(w)-B(w);
  }
  deltas.sort();
  const t=Math.floor(reps*.025);
  return {n,m,pairs:n*m,base,history,delta:history-base,lower:deltas[t],upper:deltas[reps-1-t]};
}

// For each unique rank, store gain from each allowed output and
// the number of protected displays that would fall at that output.
export function sequence(rows,cap,objective,steps=101){
  assert(steps>0&&steps<=101);
  const ordered=rows.slice().sort((a,b)=>a.H-b.H);
  const size=steps*rows.length;
  const gains=new Int32Array(size),costs=new Int32Array(size);
  let levels=0;
  for(let i=0;i<ordered.length;i++){
    const {B,H,y}=ordered[i],old=display(B);
    assert(Number.isFinite(H)&&old!==null&&Number.isInteger(y));
    if(!i||ordered[i-1].H!==H)levels++;
    const offset=(levels-1)*steps,include=objective.includes(band(y));
    for(let j=0;j<steps;j++){
      const v=cap?Math.min(old,50*j):50*j;
      if(include)gains[offset+j]+=error(old,y)-error(v,y);
      if(v<old&&old<=y)costs[offset+j]++;
    }
  }
  return {gains,costs,levels,steps};
}
export function optimum({gains,costs,levels,steps},penalty=Infinity){
  assert(penalty===Infinity||Number.isSafeInteger(penalty)&&penalty>=0);
  const prev=new Float64Array(steps);
  for(let k=0;k<levels;k++){
    let best=-Infinity;
    for(let j=0;j<steps;j++){
      // Before overwriting, read the previous level at this grid point.
      if(prev[j]>best)best=prev[j];
      const i=k*steps+j;
      prev[j]=best+gains[i]-(costs[i]?penalty*costs[i]:0);
    }
  }
  return Math.max(...prev);
}
export function certify(rows,cap,objective){
  const table=sequence(rows,cap,objective);
  const target=key=>sum(rows,r=>band(r.y)===key?
    error(display(r.B),r.y)-error(display(r.H),r.y):0);
  const required=sum(objective,k=>Math.max(0,target(k))/2);
  const n=rows.filter(r=>objective.includes(band(r.y))).length;
  const protectedGain=optimum(table),free=optimum(table,0);
  assert(free>=protectedGain&&Number.isSafeInteger(protectedGain));
  if(cap)assert(protectedGain>=0);
  const curve=[];
  let last=free;
  for(let p=1;p<=65536;p*=2){
    const value=optimum(table,p);
    assert(Number.isSafeInteger(value)&&value>=protectedGain&&value<=last);
    last=value;
    curve.push({p,value,minimum:Math.max(0,Math.ceil((required-value)/p))});
  }
  const minimum=Math.max(...curve.map(c=>c.minimum));
  return {n,levels:table.levels,protectedGain,free,required,minimum,curve};
}
const capTest=(rows,cap)=>{
  const objectives={...each(beginners,k=>certify(rows,cap,[k])),joint:certify(rows,cap,beginners)};
  return {objectives,minimum:Math.max(...Object.values(objectives).map(r=>r.minimum))};
};

function decompose(rows,exchanged,grid,prior){
  const z=each(['C','R','O','S'],k=>grid?exchanged[k].map(display):exchanged[k]);
  const stats=paired(z,column(rows,'y'));
  const risks=each(Object.keys(groups),g=>{
    const ids=rows.map((_,i)=>i).filter(i=>groups[g].includes(band(rows[i].y)));
    assert.equal(stats[g].n,ids.length);
    return each(['C','R','O','S'],k=>{
      const mae=sum(ids,i=>error(z[k][i],rows[i].y))/ids.length;
      const cuts=sum(ids,i=>Number(z[k][i]<z.C[i]));
      const further=sum(ids,i=>Number(z[k][i]<z.C[i]&&z.C[i]<=rows[i].y));
      const tie=sum(ids,i=>Number(grid&&z[k][i]<z.C[i]&&z.C[i]===display(rows[i].y)));
      return {mae,cuts,further,tie:grid?tie:null};
    });
  });
  for(const g of bands){
    const old=prior.third[g].all;
    near(risks[g].C.mae,old.B.third);
    near(risks[g].R.mae,old.H.third);
    near(stats[g].total.mean,old.gain.third);
    assert.equal(risks[g].R.further,old.harm.further);
  }
  return {stats,risks};
}
export function report(data,prior){
  const rows=data.filter(r=>r.sample==='general').map(r=>project(r,false));
  assert.equal(rows.length,10000);
  const select=k=>rows.filter(r=>band(r.y)===k);
  const separated=each(beginners,a=>each(middle,b=>contrast(select(a),select(b))));
  const swap=exchange(column(rows,'B'),column(rows,'H'),rows.map(()=>0));
  const scales=each(['raw','grid'],s=>decompose(rows,swap,s==='grid',prior[s]));
  const limits={replacement:capTest(rows,false),cap:capTest(rows,true)};
  return {separated,spread:swap.spread,scales,limits};
}
