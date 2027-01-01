import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {foldFit,projection} from '../E410-pace-ranges/ranges.mjs';

export const bands=['below','lower','midLow','midHigh','upper','high'];
const cuts=[800,1000,1400,1800,2000];
export const index=y=>cuts.filter(c=>y>=c).length;
export const zeros=()=>bands.map(()=>0);
const center=([a,b])=>[(a+b)/2,Math.max(50,(b-a)/2)];

export function distribution(residuals){
  assert(residuals.length&&residuals.every(Number.isFinite));
  const z=residuals.slice().sort((a,b)=>a-b),prefix=[0];
  for(const v of z)prefix.push(prefix.at(-1)+v);
  return {z,prefix};
}

export function profile({B,candidate},{z,prefix}){
  const [m,s]=center(candidate),p=display(B),n=z.length;
  assert([m,s,p].every(Number.isFinite));
  function rank(t,inclusive=false){
    let lo=0,hi=n;
    while(lo<hi){
      const j=(lo+hi)>>>1,y=m+s*z[j];
      if(y<t||(inclusive&&y===t))lo=j+1;
      else hi=j;
    }
    return lo;
  }
  const split=[0,...cuts.map(c=>rank(c)),n];
  function side(sign){
    const choices=[];
    for(let d=0;d<=800;d+=50){
      const x=p+sign*d;
      if(x<0||x>5000)break;
      const left=sign<0,start=left?0:rank(x,true),end=left?rank(x):n;
      const distance=sign*((m-x)*(end-start)+s*(prefix[end]-prefix[start]));
      assert(distance>=-1e-5);
      const counts=bands.map((_,j)=>Math.max(0,Math.min(end,split[j+1])-Math.max(start,split[j])));
      assert.equal(counts.reduce((a,b)=>a+b,0),end-start);
      choices.push({x,base:d*n+20*Math.max(0,distance),counts});
    }
    return choices;
  }
  return {low:side(-1),high:side(1),n};
}

export function select({low,high,n},prices,width=null){
  assert(prices.length===6&&prices.every(v=>Number.isFinite(v)&&v>=0));
  const value=({base,counts})=>{
    let total=base;
    for(let k=0;k<6;k++)total+=counts[k]*prices[k];
    return total;
  };
  const top=high.map(value);
  let cost=Infinity,l,u;
  for(const a of low){
    const start=value(a);
    for(let j=0;j<high.length;j++){
      const b=high[j],w=b.x-a.x;
      if(w>800)break;
      if(width!==null&&width!==w)continue;
      const v=start+top[j];
      if(v<cost||(v===cost&&(w<u-l||(w===u-l&&a.x<l)))){
        cost=v;l=a.x;u=b.x;
      }
    }
  }
  assert(Number.isFinite(cost));
  return {pair:[l,u],cost:cost/n};
}

export function train(inner){
  const timed=inner.filter(r=>r.supported);
  const model=distribution(timed.map(({candidate,y})=>{
    const [m,s]=center(candidate);
    return (y-m)/s;
  }));
  const counts=zeros(),prices=zeros();
  const data=timed.map(r=>{
    const g=index(r.y);
    counts[g]++;
    return {options:profile(r,model),g,y:r.y};
  });
  assert(counts.every(n=>n>0));
  function rates(){
    const missed=zeros();
    for(const {g,y,options} of data){
      const {pair:[l,u]}=select(options,prices);
      if(y<l||y>u)missed[g]++;
    }
    return missed.map((v,k)=>v/counts[k]);
  }
  const start=rates();
  for(let t=1;t<=24;t++){
    const miss=t===1?start:rates();
    for(let k=0;k<prices.length;k++){
      prices[k]=Math.max(0,Math.min(20000,prices[k]+3000/Math.sqrt(t)*(miss[k]-.1)));
    }
  }
  return {prices,model,summary:{counts,start,finish:rates(),prices,distribution:digest(model.z)}};
}

export function predict({B,supported,candidate,control},policy){
  const clockFree=projection(B,control),timed=projection(B,candidate);
  if(!supported){
    assert.deepEqual(timed,clockFree);
    return {clockFree,timed,neutral:timed,matched:timed,proposed:timed};
  }
  const options=profile({B,candidate},policy.model);
  const proposed=select(options,policy.prices).pair;
  const neutral=select(options,zeros()).pair;
  const matched=select(options,zeros(),proposed[1]-proposed[0]).pair;
  assert.equal(matched[1]-matched[0],proposed[1]-proposed[0]);
  return {clockFree,timed,neutral,matched,proposed};
}

export function outer(rows,k,reference){
  const parent=foldFit(rows,k);
  assert.deepEqual(parent.proof,reference);
  const training=rows.filter(r=>r.fold!==k);
  const inner=[0,1,2,3,4].filter(f=>f!==k).map(f=>foldFit(training,f));
  const examples=inner.flatMap(f=>f.held);
  assert.equal(examples.length,training.length);
  const seen=new Set(examples.map(r=>r.i));
  assert.equal(seen.size,training.length);
  assert(parent.held.every(r=>!seen.has(r.i)));
  const policy=train(examples);
  const predictions=parent.held.map(r=>({i:r.i,...predict(r,policy)}));
  return {predictions,proof:{k,inner:inner.map(f=>f.proof),summary:policy.summary,held:digest(predictions)}};
}

export function checked(rows,k,reference){
  const actual=outer(rows,k,reference);
  const labels=rows.filter(r=>r.fold===k).map(r=>r.y);
  const permuted=rows.map(r=>r.fold===k?{...r,y:labels.pop()}:r);
  assert(!labels.length&&permuted.some((r,i)=>r.y!==rows[i].y));
  const repeat=outer(permuted,k,reference);
  assert.deepEqual(repeat,actual);
  return actual;
}
